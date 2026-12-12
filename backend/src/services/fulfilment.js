import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { check } from "../utils/errors.js";
import { nextStates } from "../constants/states.js";
import * as r from "../repositories/fulfilment.js";
import {
  insert,
  patch,
  lockCart,
  items,
  address,
  clear,
} from "../repositories/shop.js";

export async function move(
  tx,
  row,
  actorId,
  kind,
  physicalDelta,
  reservedDelta,
  reason,
  orderItemId = null,
) {
  const physicalQuantity = row.physicalQuantity + physicalDelta,
    reservedQuantity = row.reservedQuantity + reservedDelta;
  check(
    physicalQuantity >= reservedQuantity && reservedQuantity >= 0,
    409,
    "OUT_OF_STOCK",
  );
  const result = await patch(tx, "inventory", row.id, {
    physicalQuantity,
    reservedQuantity,
  });
  await insert(tx, "inventory_movements", {
    inventoryId: row.id,
    actorId,
    kind,
    physicalDelta,
    reservedDelta,
    reason,
    orderItemId,
  });
  return { ...result, availableQuantity: physicalQuantity - reservedQuantity };
}
async function calculate(tx, cart, user, b, lock) {
  const shippingAddress = check(await address(tx, user, b.addressId));
  const lines = await items(tx, cart, lock);
  check(lines.length, 409, "EMPTY_CART");
  const rows = await r.stock(
    tx,
    lines.map((i) => i.productId),
    lock,
  );
  const warehouses = new Map();
  for (const row of rows) {
    if (!warehouses.has(row.warehouseId))
      warehouses.set(row.warehouseId, new Map());
    warehouses.get(row.warehouseId).set(row.productId, row);
  }
  const selected = check(
    [...warehouses].find(([, stock]) =>
      lines.every((i) => {
        const row = stock.get(i.productId);
        return (
          i.active &&
          row &&
          row.physicalQuantity - row.reservedQuantity >= i.quantity
        );
      }),
    ),
    409,
    "OUT_OF_STOCK",
  );
  const express = b.deliveryType === "express";
  const subtotalPaise = lines.reduce(
    (n, i) => n + i.quantity * i.pricePaise,
    0,
  );
  const shippingPaise = express ? 9900 : 4900,
    totalPaise = subtotalPaise + shippingPaise;
  check(Number.isSafeInteger(totalPaise), 422, "TOTAL_RANGE");
  check(
    b.expectedTotalPaise === undefined || b.expectedTotalPaise === totalPaise,
    409,
    "PRICE_CHANGED",
  );
  const estimatedDelivery = new Date(
    Date.now() + 19800000 + (express ? 2 : 5) * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  return {
    shippingAddress,
    lines,
    selected,
    estimatedDelivery,
    totals: { subtotalPaise, shippingPaise, totalPaise },
  };
}
export async function checkout(db, { user, body, key }, place) {
  if (place)
    check(z.uuid().safeParse(key).success, 400, "INVALID_IDEMPOTENCY_KEY");
  const hash = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  return db.transaction(async (tx) => {
    async function existing() {
      const found = await r.previous(tx, user.id, key);
      if (!found) return;
      const { requestHash, status, ...rest } = found;
      check(requestHash === hash, 409, "KEY_REUSED");
      return { ...rest, orderStatus: status };
    }
    let previous = place && (await existing());
    if (previous) return { replay: true, order: previous };
    const cart = await lockCart(tx, user.id);
    previous = place && (await existing());
    if (previous) return { replay: true, order: previous };
    const {
      lines,
      selected: [warehouseId, stock],
      shippingAddress,
      estimatedDelivery,
      totals,
    } = await calculate(tx, cart, user.id, body, place);
    if (!place)
      return { ...totals, estimatedDelivery, items: lines, available: true };
    const order = await insert(tx, "orders", {
      userId: user.id,
      warehouseId,
      orderNumber: "SHP-ORD-" + randomBytes(16).toString("hex"),
      shippingAddress,
      status: "placed",
      ...totals,
      deliveryType: body.deliveryType,
      idempotencyKey: key,
      requestHash: hash,
    });
    const orderId = order.id;
    for (const i of lines) {
      const line = await insert(tx, "order_items", {
        orderId,
        productId: i.productId,
        productName: i.name,
        sku: i.sku,
        quantity: i.quantity,
        unitPricePaise: i.pricePaise,
      });
      await move(
        tx,
        stock.get(i.productId),
        user.id,
        "reserve",
        0,
        i.quantity,
        "Order placed",
        line.id,
      );
    }
    await insert(tx, "payments", {
      orderId,
      method: "cod",
      status: "pending",
      amountPaise: totals.totalPaise,
    });
    const s = await insert(tx, "shipments", {
      orderId,
      trackingId: "SHP-TRK-" + randomBytes(16).toString("hex") + "-IN",
      currentStatus: "order_placed",
      estimatedDelivery,
    });
    await insert(tx, "tracking_events", {
      shipmentId: s.id,
      status: s.currentStatus,
      publicMessage: "Order placed",
      updatedBy: user.id,
    });
    await clear(tx, cart);
    return existing();
  });
}

export async function tracking(db, key) {
  const { id, ...publicFields } = check(await r.track(db, key));
  return { ...publicFields, timeline: await r.events(db, id, false) };
}
export async function shipmentDetail(db, s, admin = true) {
  check(s);
  return {
    ...s,
    events: await r.events(db, s.id, admin),
    ...(admin ? { allowedNextStatuses: nextStates[s.currentStatus] } : {}),
  };
}
export async function orderDetail(db, id, user) {
  const order = check(await r.order(db, id, user));
  const shipment = await shipmentDetail(db, await r.byOrder(db, id), !user);
  return {
    ...order,
    items: await r.orderItems(db, id),
    payment: await r.payment(db, id),
    shipment,
    shipmentStatus: shipment.currentStatus,
    trackingId: shipment.trackingId,
  };
}
export function transition(db, { params, user, body }, cancel = false) {
  return db.transaction(async (tx) => {
    const id = cancel
      ? params.id
      : check(await r.shipment(tx, params.id)).orderId;
    const owner = user.role === "customer" ? user.id : null;
    const order = check(await r.order(tx, id, owner, true));
    const s = check(await r.byOrder(tx, id, true));
    const status = cancel ? "cancelled" : body.status;
    check(
      (cancel || body.expectedStatus === s.currentStatus) &&
        nextStates[s.currentStatus].includes(status),
      409,
      "INVALID_TRANSITION",
    );
    const paid = status === "delivered";
    check(!paid || body.cashReceived === true, 422, "CASH_REQUIRED");
    if (status === "cancelled" || status === "shipped") {
      const dispatch = status === "shipped";
      for (const line of await r.orderItems(tx, id)) {
        const row = check(
          await r.lockStock(tx, order.warehouseId, line.productId),
        );
        await move(
          tx,
          row,
          user.id,
          dispatch ? "dispatch" : "release",
          dispatch ? -line.quantity : 0,
          -line.quantity,
          body.reason ?? status,
          line.id,
        );
      }
    }
    if (paid || status === "cancelled" || status === "returned_to_sender")
      check(await r.settle(tx, id, paid), 409, "PAYMENT_CONFLICT");
    const synced =
      {
        delivered: "fulfilled",
        confirmed: "confirmed",
        returned_to_sender: "returned",
        cancelled: "cancelled",
      }[status] ?? "processing";
    await patch(tx, "orders", id, { status: synced });
    const updated = await patch(tx, "shipments", s.id, {
      currentStatus: status,
      currentLocation: body.location ?? s.currentLocation,
      deliveredAt: paid ? new Date() : null,
    });
    await insert(tx, "tracking_events", {
      shipmentId: s.id,
      status,
      location: body.location ?? null,
      publicMessage: body.publicMessage ?? status.replaceAll("_", " "),
      internalRemarks: body.reason ?? body.internalRemarks ?? null,
      updatedBy: user.id,
    });
    return cancel ? orderDetail(tx, id, owner) : shipmentDetail(tx, updated);
  });
}
