const port = Number(process.env.PORT || 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

module.exports = Object.freeze({
  mongoUri: process.env.MONGODB_URI?.trim() || null,
  port,
});
