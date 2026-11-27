# Backend

Express API with optional MongoDB connectivity.

## Project structure

```text
src/
  config/       Environment and database configuration
  middleware/   Error and not-found handlers
  routes/       API route modules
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
the connection. Use `npm.cmd start` for a non-watch run and `npm.cmd test` to
run the tests.
