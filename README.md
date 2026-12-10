# SL ENTERPRISES — Shauq Libaas / SL Clothing

Full-stack clothing e-commerce platform built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Express.js**, and **PostgreSQL (Drizzle ORM)**, configured for both Node.js server hosting and **Vercel** deployment.

Repository: `https://github.com/AtharvBulkunde/shauq_libaas`

## Features
- **Customer Portal (`/`)**:
  - Product catalog with category, size, color, price, and stock filters
  - Front & back hover preview and multi-image gallery view
  - Customer registration, login, saved addresses, and wishlist
  - Real Email OTP (Resend) and Mobile SMS OTP (Twilio / Fast2SMS) verification
  - Verified UPI QR (`bulkundeatharv@oksbi`) and live Razorpay online checkout
  - Order tracking, printable GST invoices, product reviews, and Live Customer Support Chat
- **Private Owner Admin Portal (`/?portal=owner`)**:
  - Strictly isolated owner authentication (customer accounts blocked with HTTP 403)
  - Individual product & SKU variant CRUD synced live to the storefront
  - Order fulfillment, UPI bank reconciliation, customer & enquiry management, banners/CMS editor, analytics, activity logs, and owner password rotation

## Quick Start (Local)
```bash
npm install
cp .env.example .env
# Add PostgreSQL connection variables (SQL_HOST, SQL_DB_NAME, SQL_USER, SQL_PASSWORD)
npx drizzle-kit push --config=src/db/drizzle.config.ts
npm run dev
```

## Build & Test
```bash
npm run lint
npm run build
npm test
```

## Documentation
- API Reference: [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- Database Schema & Migration: [`drizzle/0001_athens_schema.sql`](./drizzle/0001_athens_schema.sql)
- Vercel Deployment & Testing Guide: [`DEPLOYMENT_AND_TESTING.md`](./DEPLOYMENT_AND_TESTING.md)
