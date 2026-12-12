import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { check } from "../utils/errors.js";
import * as r from "../repositories/admin.js";
import { insert, images } from "../repositories/shop.js";
import { lockStock } from "../repositories/fulfilment.js";
import { move } from "./fulfilment.js";
export function createProduct(db, body) {
  return db.transaction(async (tx) => {
    const product = await insert(tx, "products", body);
    await r.initialize(tx, product.id);
    return product;
  });
}
export function adjust(db, { body, user }) {
  return db.transaction(async (tx) => {
    const row = check(await lockStock(tx, body.warehouseId, body.productId));
    return move(tx, row, user.id, "adjust", body.delta, 0, body.reason);
  });
}
export async function encode(file) {
  check(file, 422, "IMAGE_REQUIRED");
  const decoder = sharp(file.buffer, {
    limitInputPixels: 16000000,
    failOn: "warning",
  });
  const info = await decoder.metadata().catch(() => null);
  check(
    info &&
      ["png", "jpeg", "webp"].includes(info.format) &&
      file.mimetype === "image/" + info.format,
    422,
    "INVALID_IMAGE",
  );
  const bytes = await decoder
    .rotate()
    .webp()
    .toBuffer()
    .catch(() => null);
  check(bytes && bytes.length <= 5 * 1024 * 1024, 422, "INVALID_IMAGE");
  return bytes;
}
export async function upload(db, bucket, { file, body, params: { id } }) {
  const bytes = await encode(file);
  const storagePath = id + "/" + randomUUID() + ".webp";
  check(await r.lockProduct(db, id));
  const { error } = await bucket.upload(storagePath, bytes, {
    contentType: "image/webp",
    upsert: false,
  });
  check(!error, 503, "STORAGE_ERROR");
  try {
    const image = await db.transaction(async (tx) => {
      check(await r.lockProduct(tx, id));
      const last = (await images(tx, id)).at(-1);
      return insert(tx, "product_images", {
        productId: id,
        storagePath,
        altText: body.altText,
        sortOrder: (last?.sortOrder ?? -1) + 1,
      });
    });
    return { ...image, url: bucket.getPublicUrl(storagePath).data.publicUrl };
  } catch (e) {
    await bucket.remove([storagePath]).catch(() => null);
    throw e;
  }
}
export function removeImage(db, bucket, { id, imageId }) {
  return db.transaction(async (tx) => {
    check(await r.lockProduct(tx, id));
    const { storagePath } = check(await r.remove(tx, id, imageId));
    check(
      storagePath.startsWith(id + "/") && !storagePath.includes(".."),
      409,
      "INVALID_PATH",
    );
    const { error } = await bucket.remove([storagePath]);
    check(!error, 503, "STORAGE_ERROR");
  });
}
