# SL ENTERPRISES (ATHENS) – REST API Documentation

Base URL: `http://localhost:3000/api` (or your production domain `/api`)  
Authentication: Bearer JWT (`Authorization: Bearer <token>`) or Firebase ID Token accepted on customer endpoints.

---

## 1. Customer & Storefront APIs (`/api/*`)

### Catalog & Storefront Bootstrap
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check returning store name and timestamp. |
| `GET` | `/api/bootstrap` | Public | Returns published products (with variants, images, ratings), categories, active coupons, store settings, CMS sections (`aboutContent`, `contactContent`, `footerContent`, `banners`), and provider readiness flags. |
| `GET` | `/api/products/:slug` | Public | Returns full product details, variants, images, and approved reviews by slug. |

### Customer Authentication & Real OTP Verification
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/auth/otp-providers` | Public | Reports real provider configuration state (`emailConfigured`, `smsConfigured`, `razorpayConfigured`). |
| `POST` | `/api/auth/register` | Public | Registers a customer (`name`, `email`, `phone`, `password`). Returns signed JWT (`role: "customer"`) and user profile. |
| `POST` | `/api/auth/login` | Public | Authenticates customer email + password (`email`, `password`) and returns JWT + profile + addresses + wishlist. |
| `GET` | `/api/auth/me` | Required | Returns authenticated user profile, saved addresses, and wishlist product IDs. |
| `POST` | `/api/auth/send-otp` | Public | Generates hashed 6-digit OTP (`otp_records`), enforces per-target rate limits, and dispatches via **Resend** (`email_verify`, `login`, `password_reset`) or **Twilio / Fast2SMS** (`phone_verify`). Returns `503` with `providerConfigured: false` if provider credentials are missing. |
| `POST` | `/api/auth/verify-otp` | Optional | Independently verifies OTP hash and expiry for email or mobile phone. Updates `email_verified` or `phone_verified` in PostgreSQL, or resets password for `password_reset`. |
| `POST` | `/api/auth/addresses` | Required | Saves a shipping address to `addresses`. |
| `POST` | `/api/auth/wishlist` | Required | Toggles a product ID in `wishlists`. |

### Cart, Checkout & Payments
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/coupons/validate` | Public | Validates coupon code and returns computed `discountPaise`. |
| `POST` | `/api/cart/sync` | Public | Syncs session cart items for abandoned-cart recovery tracking. |
| `POST` | `/api/checkout/create-order` | Optional | Recomputes server-side INR totals (GST + shipping + coupon), atomically reserves variant stock, creates `orders` + `order_items` + `payments`, and generates UPI QR (`upi://pay?pa=bulkundeatharv@oksbi...`). |
| `POST` | `/api/payments/submit-upi` | Public | Records customer 12-digit UTR reference (`utrReference`) and optional payment screenshot for owner bank reconciliation. |
| `POST` | `/api/payments/razorpay/order` | Public | Creates a live Razorpay gateway order when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured; returns `503` if unconfigured. |
| `POST` | `/api/payments/razorpay/verify` | Public | Verifies Razorpay HMAC-SHA256 payment signature (`razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`) and marks order payment `verified` atomically. |

### Orders, Reviews, Enquiries & Customer Support Chat
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/orders` | Required | Lists authenticated customer orders with line items and payments. |
| `GET` | `/api/orders/track?orderNumber=...` | Public | Tracks an order by order number (`SL-YYYY-XXXX`), returning status timeline, carrier, and line items. |
| `POST` | `/api/orders/:orderNumber/return` | Required | Submits a return/exchange request (`reason`) for an order. |
| `POST` | `/api/products/:id/reviews` | Required | Publishes a rating (`1–5`), title, and comment; marks `verifiedPurchase` if customer bought the item. |
| `POST` | `/api/support` | Public | Creates a support ticket (`support_tickets`). |
| `POST` | `/api/enquiries` | Public | Saves a Contact Us enquiry (`contact_enquiries`) with `New` status history. |
| `GET` | `/api/support-chat/thread?threadKey=...` | Optional | Fetches a persistent customer support chat thread and all messages. |
| `POST` | `/api/support-chat/messages` | Optional | Creates/appends a customer message to a support chat thread (`threadKey`, `customerName`, `customerEmail`, `orderNumber`, `message`). |

---

## 2. Private Owner Admin APIs (`/api/admin/*`)

All endpoints below `/api/admin/login`, `/api/admin/claim`, and `/api/admin/auth-status` enforce `requireSLAdmin`, accepting only tokens whose role is `owner` or `admin`. Customer accounts receive **HTTP 403 Forbidden**.

### Owner Authentication & Security
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/auth-status` | Checks whether initial owner passcode setup (`claim`) is needed or managed via `ADMIN_PASSCODE` env var. |
| `POST` | `/api/admin/claim` | One-time initialization of primary owner password when `ADMIN_PASSCODE` is unset. Returns JWT (`role: "owner"`). |
| `POST` | `/api/admin/login` | Authenticates owner credentials and returns JWT (`role: "owner"`). |
| `POST` | `/api/admin/security/change-password` | Rotates the database-stored owner passcode after verifying `currentPassword`. |

### Dashboard Snapshot & Catalog CRUD
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/snapshot` | Returns KPIs, daily revenue series, full product catalog (with images & variants), orders, payments, customers, coupons, reviews, returns, support tickets, support chat threads, audit logs, enquiries, CMS sections, and provider status. |
| `POST` | `/api/admin/products` | Creates a new product with initial variant (size, color, hex, stock) and image URLs. |
| `PUT` / `PATCH` | `/api/admin/products/:id` | Full individual product update: edits name, SKU, category, description, MRP, selling price, discount %, sizes, colors, fabric, fit, status (`published`/`archived`), flags (`featured`, `isNewArrival`, `isBestSeller`), replaces gallery images, and updates/adds variants. |
| `DELETE` | `/api/admin/products/:id` | Permanently deletes product (with `?permanent=true`) or archives it (`status: "archived"`). |
| `POST` | `/api/admin/products/:id/variants` | Adds a new size/color/stock SKU variant to an existing product. |
| `DELETE` | `/api/admin/variants/:id` | Deletes a single variant SKU. |
| `POST` | `/api/admin/variants/:id/stock` | Adjusts stock (`delta` or `exactQuantity`) and writes an audit log entry. |
| `POST` | `/api/admin/categories` | Creates a product category. |

### Orders, Payments, CMS, Enquiries & Live Support Chat
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/admin/payments/:id/verify` | Approves (`approve`) or rejects (`reject`) a customer UPI payment, confirming order & decrementing reserved stock or restoring inventory. |
| `PATCH` | `/api/admin/orders/:id/status` | Updates order fulfillment status (`processing`, `packed`, `shipped`, `delivered`, `cancelled`, `refunded`), tracking number, and carrier. |
| `PATCH` | `/api/admin/settings` | Updates store settings (UPI ID, merchant name, GST %, shipping rules, hero copy, announcement). |
| `PUT` | `/api/admin/site-content` | Publishes updates to `aboutContent`, `contactContent`, `footerContent`, and `bannersContent`. |
| `POST` | `/api/admin/coupons` | Creates a discount coupon. |
| `PATCH` | `/api/admin/coupons/:id/toggle` | Enables/disables a coupon. |
| `PATCH` | `/api/admin/returns/:id` | Approves/marks refunded a return request. |
| `PATCH` | `/api/admin/reviews/:id/toggle` | Approves/hides a product review. |
| `PATCH` | `/api/admin/support/:id` | Updates a support ticket status. |
| `PATCH` | `/api/admin/enquiries/:id` | Updates enquiry status (`New`, `In Progress`, `Replied`, `Resolved`) or logs an owner reply. |
| `DELETE` | `/api/admin/enquiries/:id` | Deletes a spam enquiry. |
| `POST` | `/api/admin/support-chats/:threadId/reply` | Sends an owner reply to a live customer support chat thread. |
| `PATCH` | `/api/admin/support-chats/:threadId` | Updates support chat thread status (`open` / `resolved`). |
| `GET` | `/api/admin/export/orders.csv` | Exports orders CSV report. |
| `GET` | `/api/admin/export/enquiries.csv` | Exports enquiries CSV report. |
