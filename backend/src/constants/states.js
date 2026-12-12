export const nextStates = {
  order_placed: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["in_transit"],
  in_transit: ["reached_hub", "delayed"],
  delayed: ["in_transit"],
  reached_hub: ["out_for_delivery"],
  out_for_delivery: ["delivered", "failed_attempt"],
  failed_attempt: ["out_for_delivery", "returned_to_sender"],
  delivered: [],
  cancelled: [],
  returned_to_sender: [],
};
export const orderStates = [
  "placed",
  "confirmed",
  "processing",
  "fulfilled",
  "cancelled",
  "returned",
];
