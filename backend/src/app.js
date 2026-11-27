const express = require("express");
const cookieParser = require("cookie-parser");
const apiRoutes = require("./routes");
const errorHandler = require("./middleware/error-handler");
const notFound = require("./middleware/not-found");
const requireTrustedOrigin = require("./middleware/require-trusted-origin");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(requireTrustedOrigin);
app.use((req, _res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  next();
});
app.use("/api", apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
