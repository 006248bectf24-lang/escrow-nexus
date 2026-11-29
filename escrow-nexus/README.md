# EscrowNexus — Multi-Vendor Marketplace with Escrow Payments

A full-stack multi-vendor eCommerce marketplace featuring **escrow payment holding**, **split vendor payouts**, **strict order & dispute state machine**, **faceted full-text search**, **background job queues**, and **role-based dashboards** for Buyers, Vendors, and Admins.

---

## Quick Start (Local Development)

1. **Install dependencies** (from the root folder):
   ```bash
   npm install
   npm run install:all
   ```
2. **Configure environment** (optional — works out-of-the-box in Sandbox Escrow Mode!):
   - Copy `server/.env.example` to `server/.env` and add your `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `REDIS_URL`, or SMTP credentials if connecting external services.
3. **Run both Server & Client**:
   ```bash
   npm run dev
   ```
   - **Frontend**: http://localhost:5173
   - **Backend API**: http://localhost:5000/api/health

### Demo Accounts (Pre-Seeded)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Buyer** | `buyer@escrownexus.dev` | `Password123!` |
| **Vendor (Verified)** | `vendor1@escrownexus.dev` | `Password123!` |
| **Vendor (Hardware)** | `vendor2@escrownexus.dev` | `Password123!` |
| **Admin** | `admin@escrownexus.dev` | `Password123!` |

---

## Running Tests & Docker

- **Run Unit & Integration Tests** (money math, order state machine, webhook idempotency):
  ```bash
  npm test
  ```
- **Run with Docker Compose** (PostgreSQL + Redis + Server + Client):
  ```bash
  docker-compose up --build
  ```

---

## Core Architecture & Features

- **Integer Minor-Unit Accounting (`paisa`/`cents`)**: All prices, platform fees (`5%`), escrow holds, and vendor payouts are stored and computed in integer minor units to prevent floating-point drift.
- **Order & Dispute State Machine**: Enforces valid transitions (`PENDING` → `PAID` → `SHIPPED` → `DELIVERED` → `REFUNDED` / `DISPUTED` / `CANCELLED`) with timestamped audit logs and race-condition guards.
- **Multi-Vendor Cart & Split Checkout**: Automatically groups cart items by vendor, calculates per-vendor subtotals and platform fees, and creates PaymentIntents + Escrow Ledger entries.
- **Webhook Idempotency & Background Queue**: Uses `BullMQ` (when `REDIS_URL` is provided, with automatic in-memory worker fallback) for email notifications, webhook processing, payout scheduling, and search index synchronization.

## API Endpoints Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register Buyer, Vendor, or Admin |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `POST` | `/api/auth/forgot-password` | Public | Trigger password reset job |
| `PUT` | `/api/auth/profile` | Auth | Update name & avatar |
| `GET` | `/api/products` | Public | Faceted search, filters, sort & pagination |
| `GET` | `/api/products/:id` | Public | Product details + vendor info |
| `POST` | `/api/orders/checkout` | Buyer | Create multi-vendor order & payment intent |
| `POST` | `/api/orders/:id/confirm-delivery` | Buyer | Confirm delivery & release escrow payout |
| `POST` | `/api/orders/:id/dispute` | Buyer | Request refund / open dispute |
| `POST` | `/api/webhooks/stripe` | Webhook | Idempotent Stripe webhook handler |
| `POST` | `/api/vendor/kyc` | Vendor | Submit KYC verification details |
| `POST` | `/api/vendor/products` | Vendor | Create product (server-enforced ownership) |
| `GET` | `/api/admin/overview` | Admin | Revenue, ledger, analytics & moderation |
