const { MongoClient } = require("mongodb");

let client = null;
let status = "not_configured";

async function connectDatabase(uri) {
  if (!uri) {
    return;
  }

  const nextClient = new MongoClient(uri);
  try {
    await nextClient.connect();
    client = nextClient;
    status = "connected";
    console.log("Connected to MongoDB");
  } catch (error) {
    await nextClient.close();
    throw error;
  }
}

async function closeDatabase() {
  if (!client) {
    return;
  }

  await client.close();
  client = null;
  status = "disconnected";
}

function getDatabaseStatus() {
  return status;
}

module.exports = { closeDatabase, connectDatabase, getDatabaseStatus };
