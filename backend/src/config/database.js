const mongoose = require("mongoose");

async function connectDatabase(uri) {
  if (!uri) {
    return;
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");
}

async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDatabaseStatus() {
  if (mongoose.connection.readyState === 1) {
    return "connected";
  }
  if (mongoose.connection.readyState === 2) {
    return "connecting";
  }
  return process.env.MONGODB_URI ? "not_connected" : "not_configured";
}

module.exports = {
  closeDatabase,
  connectDatabase,
  getDatabaseStatus,
};
