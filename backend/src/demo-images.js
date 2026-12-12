import { runtime } from "./config/runtime.js";
import { render, codes } from "./demo-art.js";
import dotenv from "dotenv";

dotenv.config({ quiet: true });
let pool;
try {
  const config = runtime(process.env);
  pool = config.pool;
  const { bucket } = config;
  const { rows } = await pool.query(
    `select p.sku, i.storage_path from products p join product_images i on i.product_id=p.id
     where p.sku=any($1::text[]) and i.storage_path=p.id::text||'/'||p.sku||'.webp'
       and p.specifications->>'catalogue'='Shopsted demonstration catalogue'`,
    [codes.map((code) => "SHP-DEMO-" + code)],
  );
  if (rows.length !== codes.length) throw Error("Incomplete catalogue");
  let uploaded = 0,
    existing = 0;
  async function worker() {
    while (rows.length) {
      const row = rows.pop();
      const bytes = await render(row.sku.slice(-4));
      const { error } = await bucket.upload(row.storage_path, bytes, {
        contentType: "image/webp",
        upsert: false,
      });
      if (!error) uploaded++;
      else {
        const { data } = await bucket.download(row.storage_path);
        if (!data || !bytes.equals(Buffer.from(await data.arrayBuffer())))
          throw Error("Upload failed or object differs");
        existing++;
      }
    }
  }
  const results = await Promise.allSettled(Array.from({ length: 5 }, worker));
  console.log({ uploaded, existing });
  if (results.some((x) => x.status === "rejected"))
    throw Error("Image sync incomplete");
} catch {
  console.error("Check catalogue seed, image bucket and Storage permissions.");
  process.exitCode = 1;
} finally {
  await pool?.end();
}
