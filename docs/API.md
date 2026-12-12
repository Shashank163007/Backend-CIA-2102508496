# REST API v1 contract
Base /api/v1, JSON UTF-8. Public (P), customer (C), admin (A), any authenticated active verified account (U). All nonpublic routes require Authorization: Bearer <Supabase access token>. Auth SDK calls go directly to Supabase Auth; no duplicate Express login/password endpoints. `GET /me` returns authoritative role. Customer IDs derived from token, never request body. IDs UUID except public orderNumber/trackingId/slug. CamelCase JSON; integer paise; ISO dates. List endpoints use page=1, limit=20 (max 100), return pagination. Validate unknown fields and allowlist sorts.

Success: `{ "data": {...}, "meta": {...} }` (meta optional). Error: `{ "error": { "code": "OUT_OF_STOCK", "message": "Insufficient stock", "details": [] }, "requestId": "..." }`. 200 read/update, 201 create, 204 delete with no body, 400 malformed, 401 invalid/unverified token, 403 wrong role/suspended, 404 missing or other customer's resource, 409 conflict/invalid transition, 422 invalid fields, 429 limited, 500 generic. Never expose SQL errors.

| Method/path | Access | Request / result |
|---|---|---|
| GET /health | P | readiness; 200 or 503, no secrets |
| GET /me | U | id, email, fullName, role, accountStatus |
| PATCH /me | U | fullName, phone; no role/email/status |
| GET /categories | P | active category list |
| GET /products | P | q, category, minPrice, maxPrice, sort, inStock, page, limit; active list with image/available stock |
| GET /products/:slug | P | product detail, images, specifications, availableQuantity |
| GET /cart | C | items, current prices, availability, subtotal |
| POST /cart/items | C | productId, quantity (add); updated cart |
| PATCH /cart/items/:id | C | quantity (replace); updated cart |
| DELETE /cart/items/:id | C | remove; 204 |
| GET /addresses | C | own addresses |
| POST /addresses | C | recipientName, phone, line1, line2?, city, state, postalCode; 201 |
| PATCH /addresses/:id | C | allowed address fields |
| DELETE /addresses/:id | C | 204 |
| POST /checkout/quote | C | addressId, deliveryType; current totals, availability, estimatedDelivery |
| POST /orders | C | addressId, deliveryType, paymentMethod=cod; required Idempotency-Key header; 201 or replay 200 |
| GET /orders | C | status, page, limit; own orders only |
| GET /orders/:id | C | own order, items, payment, shipment, full tracking |
| POST /orders/:id/cancel | C | reason; pre-dispatch only |
| GET /track/:trackingId | P | trackingId, currentStatus, estimatedDelivery, coarse city, lastUpdated, public timeline only |
| GET /admin/overview | A | real order counts, paid revenue, low stock, recent orders, shipment breakdown |
| GET /admin/products | A | all products incl inactive, search/filter/pagination |
| POST /admin/products | A | categoryId, sku, slug, name, brand?, description, specifications?, pricePaise, originalPricePaise?, isActive; 201 |
| PATCH /admin/products/:id | A | allowed product fields; deactivate instead of destructive delete |
| POST /admin/products/:id/images | A | multipart image + altText; validate actual type, max 5MB, generated storage path |
| DELETE /admin/products/:id/images/:imageId | A | remove image association and managed object safely |
| POST /admin/categories | A | name, slug; 201 |
| PATCH /admin/categories/:id | A | name, slug, isActive |
| GET /admin/inventory | A | warehouseId, lowStock, q, page, limit |
| POST /admin/inventory/adjust | A | productId, warehouseId, delta, reason; lock and log movement; 409 if below reserved |
| GET /admin/orders | A | q, status, page, limit |
| GET /admin/orders/:id | A | full order details |
| POST /admin/orders/:id/cancel | A | reason; same cancellation service |
| GET /admin/shipments | A | status, q, page, limit |
| GET /admin/shipments/:id | A | details, tracking history, allowedNextStatuses |
| PATCH /admin/shipments/:id/status | A | status, expectedStatus, location?, publicMessage?, internalRemarks?, cashReceived? |

P1 only: GET/POST/DELETE /wishlist(/:productId), GET /notifications, PATCH /notifications/:id/read, GET /admin/customers, GET /admin/warehouses, POST /admin/warehouses, PATCH /admin/warehouses/:id, GET /admin/activity. Do not expose unimplemented controls. Saved address CRUD P0 for checkout; dedicated settings screen can wait.

## Checkout example
Request POST /orders, Idempotency-Key: client-generated UUID
```
{"addressId":"<uuid>","deliveryType":"standard","paymentMethod":"cod"}
```
Response 201 (illustrative):
```
{"data":{"id":"<uuid>","orderNumber":"SHP-ORD-<random>","trackingId":"SHP-TRK-<random>-IN","orderStatus":"placed","shipmentStatus":"order_placed","paymentStatus":"pending","subtotalPaise":129900,"shippingPaise":4900,"totalPaise":134800,"estimatedDelivery":"2026-12-18"}}
```
Server computes prices and shipping (fixed demo rates standard 4900, express 9900 paise; 5/2 calendar days estimated, not guaranteed). Reject unavailable stock, stale price if client provides expected total (optional `expectedTotalPaise`); require quote review if price changed. Quote does not reserve stock. Idempotency key stable across retry; new key for intentional new checkout.

## State machine
Shipment: order_placed -> confirmed -> packed -> shipped -> in_transit -> reached_hub -> out_for_delivery -> delivered. Pre-dispatch -> cancelled. in_transit -> delayed -> in_transit. out_for_delivery -> failed_attempt -> out_for_delivery or returned_to_sender. delivered/cancelled/returned terminal. All updates compare expectedStatus under lock; invalid transitions 409. On dispatch reduce physical/reserved; on cancel release reserved; on delivered require cashReceived=true and mark payment paid. Returned parcels not automatically restocked. Order status placed/confirmed/processing/fulfilled/cancelled/returned synchronized in same transaction. Payment pending/paid/cancelled (returned unpaid -> cancelled). No payment gateway. Tracking events append-only, actor server derived. Public response excludes addresses, customer identities, internal remarks, payment, order items and user IDs. Use random tracking ID with at least 128 bits entropy and rate limits.
## Shopsted v1 integration
Discover. Shop. Receive.

Collections return data arrays and meta {page,limit,total}. Cart returns {items,subtotalPaise}, including item id, productId, name, pricePaise, quantity and availableQuantity. Cart writes return the cart except DELETE. Address writes return the address except DELETE. Product lists include imageUrl and availableQuantity (largest single warehouse), detail adds images with url. Use category slug, minPrice/maxPrice in paise, sort newest, price_asc, price_desc or name. Admin products also accept isActive. Admin categories use GET /admin/categories including inactive rows. Images use image and altText multipart fields. JPEG, PNG or WebP up to 5 MiB.

Quote returns items, available, subtotalPaise, shippingPaise, totalPaise and estimatedDelivery (IST date). Empty cart or unavailable stock returns 409. Orders accept optional expectedTotalPaise. Order lists include status, trackingId and shipmentStatus. Detail adds items, payment and shipment with events. Cancel returns updated order. Shipment writes return shipment detail. Public tracking returns city and timeline entries with status, eventTime, location and publicMessage. Only enter coarse city names and privacy-safe messages. Internal remarks are admin-only. Confirmed maps to confirmed, packed through failed_attempt to processing, delivered to fulfilled and returned_to_sender to returned. Cancellation allowed through packed. Inventory adjustment returns inventory row. Overview returns orderCount, paidRevenuePaise, lowStockCount, recentOrders and shipmentBreakdown.

