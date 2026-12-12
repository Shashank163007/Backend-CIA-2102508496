import * as r from "../repositories/shop.js";
import { check } from "../utils/errors.js";
export function shop(db, bucket) {
  function decorate(p) {
    const { imagePath, ...product } = p;
    return {
      ...product,
      imageUrl: imagePath
        ? bucket.getPublicUrl(imagePath).data.publicUrl
        : null,
    };
  }
  return {
    async catalogue(q, admin = false) {
      const page = await r.products(db, q, admin);
      page.data = page.data.map(decorate);
      return page;
    },
    async detail(slug) {
      const p = check(await r.detail(db, slug));
      return {
        ...decorate(p),
        images: (await r.images(db, p.id)).map(({ storagePath, ...i }) => ({
          ...i,
          url: bucket.getPublicUrl(storagePath).data.publicUrl,
        })),
      };
    },
    cart({ user, params, body }, operation) {
      return db.transaction(async (tx) => {
        const id = await r.lockCart(tx, user.id);
        const changed =
          operation === "add"
            ? check(await r.add(tx, id, body))
            : operation
              ? check(await r.change(tx, id, params.id, body.quantity))
              : null;
        const items = await r.items(tx, id);
        for (const item of items) {
          if (!item.active) item.availableQuantity = 0;
          if (item.id === changed?.id)
            check(item.quantity <= item.availableQuantity, 409, "OUT_OF_STOCK");
        }
        return {
          items,
          subtotalPaise: items.reduce(
            (n, i) => n + i.pricePaise * i.quantity,
            0,
          ),
        };
      });
    },
  };
}
