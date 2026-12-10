# SL ENTERPRISES (ATHENS) – Deployment & Testing Guide

## 1. Architecture Overview
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide icons (`src/`), served via Vite in dev and static bundle (`dist/`) in production.
- **Backend**: Node.js + Express (`server.ts`, `server/routes/*`, `server/services/*`).
- **Database**: PostgreSQL (Google Cloud SQL `asia-south1`) managed through Drizzle ORM (`src/db/schema.ts`).
- **Two Isolated Portals**:
  - **Customer Portal** (`/`): Storefront, filters, real Email & SMS OTP verification, cart, UPI QR (`bulkundeatharv@oksbi`) + Razorpay online checkout, order tracking, GST invoice, reviews, About/Contact, and two-way Live Support Chat.
  - **Owner Admin Portal** (`/?portal=owner` or `/?page=admin`): Strictly gated behind `requireSLAdmin`. Customer tokens receive HTTP `403`. Full individual product & variant CRUD, banners & CMS editor, payment reconciliation, order fulfillment, customer/enquiry management, support chat inbox, sales analytics, activity logs, and security controls.

---

## 2. Environment Variables & Secrets
Configure the following in AI Studio Secrets or `.env` (never commit secrets to Git):

| Variable | Required | Purpose |
|---|---|---|
| `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER` / `SQL_ADMIN_USER`, `SQL_PASSWORD` / `SQL_ADMIN_PASSWORD` | Yes | PostgreSQL / Cloud SQL connection details. |
| `AUTH_SECRET` | Recommended | Signing key for JWT customer & owner sessions. |
| `OWNER_EMAIL` | Optional | Designated owner account (`bulkundeatharv407@gmail.com`). |
| `ADMIN_PASSCODE` | Optional | Overrides DB owner passcode for `/api/admin/login`. If unset, claim an initial password directly in the Owner Portal UI. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | For Live Email OTP | Sends real 6-digit email OTP codes via Resend API. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (or `FAST2SMS_API_KEY`) | For Live SMS OTP | Dispatches real mobile SMS OTPs via Twilio or Fast2SMS. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | For Live Card/Netbanking Gateway | Enables live Razorpay online checkout alongside direct UPI QR. |

---

## 3. Database Migrations & Seeding
SQL migration file: `drizzle/0001_athens_schema.sql`  
Drizzle ORM schema: `src/db/schema.ts`

To push schema changes directly to PostgreSQL:
```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```
Or apply the SQL migration manually via `psql`:
```bash
psql "$POSTGRES_CONNECTION_STRING" -f drizzle/0001_athens_schema.sql
```
Seed data (categories, 8 starter products, store settings, default About/Contact/Footer CMS) initializes idempotently on first API request via `ensureDatabaseSeeded()`.

---

## 4. Build, Start & Deployment
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Type-check & build production bundle**:
   ```bash
   npm run lint
   npm run build
   ```
3. **Start production server (port 3000)**:
   ```bash
   NODE_ENV=production npm start
   ```
   `server.ts` serves `/api/*` and the compiled SPA from `dist/` on `0.0.0.0:3000`.

6. **Vercel Deployment (`vercel.json` + `/api/index.ts`)**:
   - The repository includes `vercel.json` and the serverless Express handler `api/index.ts` so both the React frontend (`dist/`) and Express backend (`/api/*`) deploy together on Vercel.
   - Push this project to a GitHub repository, import it in **Vercel → Add New Project**, keep the default `npm run build` / `dist` settings from `vercel.json`, and configure the required Environment Variables in Vercel Project Settings:
     - `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD` (and `SQL_SSL=true` when connecting to managed PostgreSQL over TLS, plus `SQL_PORT` if non-5432)
     - `JWT_SECRET` (or `AUTH_SECRET`) — required so user and owner JWT sessions persist across serverless cold starts
     - `OWNER_EMAIL`, `ADMIN_PASSCODE` (optional)
     - Optional live providers: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (or `FAST2SMS_API_KEY`), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
     - `APP_URL` set to your `https://<your-project>.vercel.app` domain.
   - Click **Deploy** (or run `npx vercel --prod` from the Vercel CLI).

---

## 5. Automated & Manual Testing
Run the automated end-to-end API smoke suite against the running server:
```bash
npm test
```
What `tests/api-smoke.ts` validates:
1. Public catalog bootstrap (`GET /api/bootstrap`) returns seeded products and configured UPI merchant (`bulkundeatharv@oksbi`).
2. Real OTP provider honesty check (`GET /api/auth/otp-providers` + `POST /api/auth/send-otp` confirms HTTP `503` with `providerConfigured: false` when Resend secrets are unset—zero fake OTP codes).
3. Customer registration + **Role Isolation Check**: Customer token is accepted on `/api/auth/me` and strictly rejected (`403 Forbidden`) on `/api/admin/snapshot`.
4. Unauthenticated access to `/api/admin/snapshot` is rejected (`401 Unauthorized`).
5. Customer Support Chat persistence roundtrip (`POST /api/support-chat/messages` -> `GET /api/support-chat/thread`).
6. Owner login + individual product `PUT /api/admin/products/:id` check (when `ADMIN_PASSCODE` is present in environment) with automatic rollback and synthetic test record cleanup.
