# Backend

Express API with optional MongoDB connectivity.

## Project structure

```text
src/
  config/       Environment and database connection
  middleware/   Error and not-found handlers
  routes/       API route modules
  models/       Mongoose models and indexes
  app.js        Express app configuration
  server.js     Server startup and shutdown
tests/          Automated API tests
```

## Run locally

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

The API listens on `http://localhost:4000`. `GET /api/health` reports service
and database status. MongoDB is optional; set `MONGODB_URI` in `.env` to enable
the connection.

Backend DNS lookups use Cloudflare (`1.1.1.1`) and Google (`8.8.8.8`) by
default, including MongoDB SRV lookups. Override the resolver list with
`DNS_SERVERS` in `.env` if needed. This affects the backend process only; it
does not change Windows network settings.

Set `JWT_SECRET` in `.env` to a private random value of at least 32 characters.
Do not commit `.env`; `.env.example` contains only a placeholder.

## Authentication

- `POST /api/auth/signup` creates an owner and shop.
- `POST /api/auth/login` verifies credentials.
- `POST /api/auth/logout` clears the session cookie.
- `GET /api/auth/me` returns the current account.

Passwords are hashed with bcrypt. JWTs are sent in an HttpOnly, SameSite=Lax
cookie; the frontend uses Vite's `/api` proxy during development. Protected
business routes resolve `req.shopId` from the authenticated user, not request
parameters.

## Data models

Mongoose models are exported from `src/models/index.js`: `Shop`, `Customer`,
`Product`, `Transaction`, `LedgerEntry`, `InventoryMovement`, `VoiceCommand`,
and `WhatsAppOutbox`. Documents are scoped by `shopId`; MongoDB ObjectIds are
used for references. The frontend's payment and transaction status values are
retained.

Transactions keep product name, unit, and price snapshots so later catalog
changes do not alter old receipts. Ledger entries are the audit trail for
credit/payment changes; `customers.outstandingBalance` is a cached total and
must be updated in the same database transaction. `products.stock` is the
current quantity, with each change recorded in `inventoryMovements`. Sales
with a customer also enqueue a receipt in `whatsappOutbox`; a WhatsApp provider
worker is not included yet.

Controllers are mounted under `/api/shop`, `/api/customers`, `/api/products`,
`/api/transactions`, and `/api/voice-commands`. Business routes require trusted
`req.shopId` context from authentication middleware. Authentication is not
implemented yet, so those routes return `401` until that middleware is added;
do not accept a client-supplied shop ID as a substitute.

Use `npm.cmd start` for a non-watch run and `npm.cmd test` to run the tests.
