import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { encode } from "../../src/services/admin.js";

test("only decoded images with matching MIME reach Storage", async () => {
  const buffer = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const result = await encode({ buffer, mimetype: "image/png" });
  assert.equal((await sharp(result).metadata()).format, "webp");
  for (const file of [
    { buffer, mimetype: "image/jpeg" },
    { buffer: Buffer.from("<svg/>"), mimetype: "image/png" },
    { buffer: Buffer.from("bad"), mimetype: "image/webp" },
  ]) {
    await assert.rejects(encode(file), { http: 422 });
  }
});
