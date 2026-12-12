# Entity relationship diagram (MVP)
```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : extends
  PROFILES ||--o{ ADDRESSES : saves
  PROFILES ||--o| CARTS : owns
  CARTS ||--o{ CART_ITEMS : contains
  PRODUCTS ||--o{ CART_ITEMS : selected
  CATEGORIES ||--o{ PRODUCTS : groups
  PRODUCTS ||--o{ PRODUCT_IMAGES : displays
  PRODUCTS ||--o{ INVENTORY : stocked
  WAREHOUSES ||--o{ INVENTORY : holds
  PROFILES ||--o{ ORDERS : places
  WAREHOUSES ||--o{ ORDERS : fulfils
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : purchased
  ORDERS ||--|| PAYMENTS : has
  ORDERS ||--|| SHIPMENTS : has
  SHIPMENTS ||--|{ TRACKING_EVENTS : records
  PROFILES o|--o{ TRACKING_EVENTS : updates
  INVENTORY ||--o{ INVENTORY_MOVEMENTS : logs
  ORDER_ITEMS o|--o{ INVENTORY_MOVEMENTS : causes
  PROFILES o|--o{ INVENTORY_MOVEMENTS : performs
```
P1 extensions: profiles/products -> wishlist_items; profiles/orders -> notifications; profiles -> audit_logs. Shipping address and purchase price/name are immutable snapshots. Single shipment per order and single warehouse per order are deliberate deadline constraints.
