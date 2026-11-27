const express = require("express");
const apiRoutes = require("./routes");
const errorHandler = require("./middleware/error-handler");
const notFound = require("./middleware/not-found");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
