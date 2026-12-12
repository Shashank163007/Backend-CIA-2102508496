import nodemailer from "nodemailer";
import { z } from "zod";
import { renderEmail } from "./email-template.js";
import { claimEmail, finishEmail } from "../repositories/email.js";

const settings = z.object({
  SMTP_HOST: z.literal("smtp.gmail.com"),
  SMTP_PORT: z.literal("587"),
  SMTP_USER: z.email(),
  SMTP_PASS: z.string().trim().min(1),
  SMTP_FROM_NAME: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n]+$/),
  SMTP_FROM_EMAIL: z.email(),
});

export function createMailer(
  env,
  origin,
  createTransport = nodemailer.createTransport,
) {
  const c = settings.parse(env);
  const transport = createTransport({
    host: c.SMTP_HOST,
    port: Number(c.SMTP_PORT),
    secure: false,
    requireTLS: true,
    tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
    auth: { user: c.SMTP_USER, pass: c.SMTP_PASS },
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 45000,
  });
  return async (job) => {
    if (!z.email().safeParse(job.recipient).success) return "skipped";
    const message = renderEmail(job, origin);
    const domain = c.SMTP_FROM_EMAIL.split("@")[1];
    const result = await transport.sendMail({
      from: { name: c.SMTP_FROM_NAME, address: c.SMTP_FROM_EMAIL },
      to: { address: job.recipient, name: "" },
      messageId: "<shopsted-" + job.id + "@" + domain + ">",
      ...message,
    });
    return result.accepted?.length === 1 ? "sent" : "failed";
  };
}

export async function deliverNext(pool, send) {
  const job = await claimEmail(pool);
  if (!job) return "idle";
  let outcome;
  try {
    outcome = await send(job);
  } catch (error) {
    outcome =
      job.lastAttempt || (error.responseCode >= 500 && error.code !== "EAUTH")
        ? "failed"
        : "retry";
  }
  // Keep database acknowledgement failures distinct from SMTP failures.
  await finishEmail(pool, job, outcome);
  return outcome;
}
