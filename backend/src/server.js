const dns = require("node:dns");
const app = require("./app");
const { closeDatabase, connectDatabase } = require("./config/database");
const config = require("./config/env");
require("./models");

async function startServer() {
  dns.setServers(config.dnsServers);
  await connectDatabase(config.mongoUri);

  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(config.port);
    listener.once("error", reject);
    listener.once("listening", () => resolve(listener));
  });
  console.log(`Backend listening on http://localhost:${config.port}`);

  let isShuttingDown = false;
  const shutdown = () => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    server.close(async (error) => {
      try {
        await closeDatabase();
      } catch (closeError) {
        console.error("Failed to close MongoDB connection:", closeError);
        process.exitCode = 1;
      }

      if (error) {
        console.error("Failed to stop backend:", error);
        process.exitCode = 1;
      }
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  return server;
}

if (require.main === module) {
  startServer().catch(async (error) => {
    console.error("Failed to start backend:", error);
    try {
      await closeDatabase();
    } catch (closeError) {
      console.error("Failed to close MongoDB connection:", closeError);
    }
    process.exitCode = 1;
  });
}

module.exports = { startServer };
