const messages = {
  welcome: [
    "Welcome to Shopsted",
    "Your email is verified. You can now shop, place cash-on-delivery orders and track your deliveries from your account.",
  ],
  order_placed: [
    "We received your order",
    "Thank you for shopping with Shopsted. Please pay the total below in cash when your parcel arrives.",
  ],
  confirmed: [
    "Your order is confirmed",
    "We’ve confirmed your order and will start preparing your items for dispatch.",
  ],
  packed: [
    "Your order is packed",
    "Your parcel is packed and ready for dispatch. We’ll let you know when it ships.",
  ],
  shipped: [
    "Your order has shipped",
    "Your parcel has left our warehouse. Follow its progress using the tracking link below.",
  ],
  out_for_delivery: [
    "Your order is out for delivery",
    "Please have the cash payment ready and make sure someone can receive your parcel.",
  ],
  delivered: [
    "Your order was delivered",
    "Delivery is complete and your cash payment has been recorded. Thank you for shopping with Shopsted.",
  ],
  cancelled: [
    "Your order was cancelled",
    "Your order was cancelled before dispatch. No payment is due.",
  ],
  delayed: [
    "Your delivery is delayed",
    "We’re sorry for the delay. The original delivery estimate may change. Check tracking for updates.",
  ],
  failed_attempt: [
    "Delivery attempt unsuccessful",
    "We couldn’t complete your delivery. Check the tracking page for the next update.",
  ],
  returned_to_sender: [
    "Your parcel was returned to sender",
    "Your parcel has been returned and this delivery is closed. No cash payment is due.",
  ],
};

function escape(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const money = (paise) => currency.format(paise / 100);
const date = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});

export function renderEmail({ kind, order }, origin) {
  const [title, intro] = messages[kind];
  const link = new URL(kind === "welcome" ? "/account" : "/track", origin);
  const rows = [];
  let subject = title;
  if (kind !== "welcome") {
    link.searchParams.set("id", order.trackingId);
    subject += " · " + order.orderNumber;
    rows.push(
      ["Order ID", order.orderNumber],
      ["Tracking ID", order.trackingId],
    );
    if (["order_placed", "confirmed", "packed", "shipped"].includes(kind))
      rows.push([
        "Estimated delivery",
        date.format(new Date(order.estimatedDelivery)),
      ]);
    if (kind === "order_placed") {
      for (const item of order.items)
        rows.push([
          item.name + " × " + item.quantity,
          money(item.quantity * item.unitPricePaise),
        ]);
      rows.push(["Shipping", money(order.shippingPaise)]);
    }
    const amount = {
      order_placed: "Order total",
      out_for_delivery: "Cash due",
      delivered: "Cash received",
    }[kind];
    if (amount) rows.push([amount, money(order.totalPaise)]);
  }
  const action = kind === "welcome" ? "View your account" : "Track your order";
  const tagline = "Discover. Shop. Receive.";
  const text = [
    "Shopsted",
    tagline,
    "",
    title,
    intro,
    "",
    ...rows.map(([a, b]) => a + ": " + b),
    "",
    action + ": " + link.href,
  ].join("\n");
  const cell =
    "padding:12px 0;border-bottom:1px solid #E4E4E7;vertical-align:top;font-size:14px;overflow-wrap:anywhere";
  const details = rows
    .map(
      ([a, b]) =>
        `<tr><td style="${cell};padding-right:12px">${escape(a)}</td><td align="right" style="${cell};font-weight:bold;word-break:break-word">${escape(b)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#F7F7F5;color:#18181B;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F7F7F5"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:560px;border:1px solid #E4E4E7;border-radius:8px">
<tr><td style="padding:24px;border-bottom:3px solid #C2410C"><strong style="font-size:24px;color:#18181B">Shopsted</strong><br><span style="font-size:13px;color:#52525B">${tagline}</span></td></tr>
<tr><td style="padding:24px"><h1 style="margin:0 0 12px;font-size:23px;line-height:1.3">${escape(title)}</h1>
<p style="margin:0 0 14px;font-size:16px;line-height:1.55">${escape(intro)}</p>
${details ? `<table width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed">${details}</table>` : ""}
<p style="margin:24px 0 16px"><a href="${escape(link.href)}" style="display:inline-block;background:#C2410C;color:#FFFFFF;padding:14px 20px;border-radius:6px;text-decoration:none;font-size:15px;font-weight:bold">${action}</a></p>
<a style="color:#52525B;font-size:12px;word-break:break-all" href="${escape(link.href)}">${escape(link.href)}</a>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: subject.replace(/[\r\n]/g, " "), html, text };
}
