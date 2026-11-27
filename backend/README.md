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
Copy-Item .env.example .env
npm.cmd run dev
```

The API listens on `http://localhost:4000`. `GET /api/health` reports service
and database status. MongoDB is optional; set `MONGODB_URI` in `.env` to enable
the connection.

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
current quantity, with each change recorded in `inventoryMovements`.

Use `npm.cmd start` for a non-watch run and `npm.cmd test` to run the tests.
