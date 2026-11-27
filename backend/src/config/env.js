const port = Number(process.env.PORT || 4000);
const dnsServers = (process.env.DNS_SERVERS || "1.1.1.1,8.8.8.8")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

module.exports = Object.freeze({
  dnsServers,
  frontendOrigin: process.env.FRONTEND_ORIGIN?.trim() || "http://localhost:3000",
  jwtSecret: process.env.JWT_SECRET?.trim() || null,
  mongoUri: process.env.MONGODB_URI?.trim() || null,
  port,
});
