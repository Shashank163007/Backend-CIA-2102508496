import test from "node:test";
import assert from "node:assert/strict";
import { renderEmail } from "../../src/services/email-template.js";
import { createMailer } from "../../src/services/email.js";
import { guardWorkerLogs } from "../../src/utils/worker-logging.js";
import { Writable } from "node:stream";
import { Console } from "node:console";

test("worker survives asynchronous EPIPE when its launching console closes", async () => {
  const pipe = () => new Writable({
    write(_chunk, _encoding, done) {
      setImmediate(() => done(Object.assign(new Error("closed"), { code: "EPIPE" })));
    },
  });
  const stdout = pipe(), stderr = pipe();
  guardWorkerLogs(stdout, stderr);
  const closed = [stdout, stderr].map(stream => new Promise(resolve => stream.once("close", resolve)));
  const logger = new Console({ stdout, stderr });
  logger.info("sent");
  logger.error("retry");
  await Promise.all(closed);
  assert.equal(stdout.errored.code, "EPIPE");
  assert.equal(stderr.errored.code, "EPIPE");
  assert.throws(() => stdout.emit("error", new Error("unrelated")), /unrelated/);
});

const origin = "https://shop.example.test";
const order = {
  orderNumber: "SHP-ORD-123",
  trackingId: "SHP-TRK-A&B",
  estimatedDelivery: "2026-12-20",
  totalPaise: 134800,
  shippingPaise: 4900,
  items: [{ name: 'A <script>"&', quantity: 2, unitPricePaise: 64950 }],
};

test("checkout renders escaped HTML and complete plain text", () => {
  const { html, text } = renderEmail({ kind: "order_placed", order }, origin);
  assert.match(html, /A &lt;script&gt;&quot;&amp;/);
  assert.doesNotMatch(html, /<script>/);
  for (const value of [
    "SHP-ORD-123",
    "SHP-TRK-A&B",
    "× 2",
    "₹1,299.00",
    "₹1,348.00",
    "20 December 2026",
    origin + "/track?id=SHP-TRK-A%26B",
  ])
    assert.ok(text.includes(value));
});

test("each shipment template provides a distinct subject and tracking link", () => {
  const kinds = [
    "order_placed",
    "confirmed",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "delayed",
    "failed_attempt",
    "returned_to_sender",
  ];
  const subjects = new Set();
  for (const kind of kinds) {
    const message = renderEmail({ kind, order }, origin);
    subjects.add(message.subject);
    assert.ok(message.html.includes(origin + "/track?id=SHP-TRK-A%26B"));
    assert.match(message.text, /Discover\. Shop\. Receive\./);
  }
  assert.equal(subjects.size, kinds.length);
});

test("Gmail requires STARTTLS, sends to one verified mailbox and reuses message IDs", async () => {
  const sent = [];
  const send = createMailer(
    {
      SMTP_HOST: "smtp.gmail.com",
      SMTP_PORT: "587",
      SMTP_USER: "sender@example.test",
      SMTP_PASS: "unused",
      SMTP_FROM_NAME: "Shopsted",
      SMTP_FROM_EMAIL: "sender@example.test",
    },
    origin,
    (options) => {
      assert.equal(options.port, 587);
      assert.equal(options.secure, false);
      assert.equal(options.requireTLS, true);
      assert.equal(options.tls.rejectUnauthorized, true);
      return {
        sendMail: async (message) => {
          sent.push(message);
          return { accepted: [message.to.address] };
        },
      };
    },
  );
  const job = { id: "42", kind: "welcome", recipient: "reader@example.test" };
  for (const recipient of [
    null,
    "a@example.test,b@example.test",
    "a@example.test\r\nBcc: b@example.test",
  ])
    assert.equal(await send({ ...job, recipient }), "skipped");
  assert.equal(sent.length, 0);
  assert.equal(await send(job), "sent");
  await send(job);
  assert.equal(sent[0].messageId, sent[1].messageId);
  assert.equal(sent[0].to.address, job.recipient);
  assert.match(sent[0].text, /Welcome to Shopsted/);
  assert.ok(sent[0].html.includes(origin + "/account"));
});
