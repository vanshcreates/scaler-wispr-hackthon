const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const test = require("node:test");
const models = require("../src/models");

test("exports Mongoose models for the ledger and voice workflows", () => {
  assert.deepEqual(Object.keys(models), [
    "Shop",
    "Customer",
    "Product",
    "Transaction",
    "LedgerEntry",
    "InventoryMovement",
    "VoiceCommand",
    "WhatsAppOutbox",
  ]);

  for (const [name, model] of Object.entries(models)) {
    assert.equal(typeof model.find, "function", `${name} is a Mongoose model`);
    assert.equal(model.schema.options.timestamps, true, `${name} has timestamps`);
  }
});

test("customer model normalizes names for voice matching", async () => {
  const { Customer } = models;
  const customer = new Customer({
    shopId: new mongoose.Types.ObjectId(),
    name: "  Sharma   Ji ",
    phone: "+91 98765 11204",
  });

  await customer.validate();

  assert.equal(customer.normalizedName, "sharma ji");
});

test("transaction model retains frontend payment and status values", () => {
  const { Transaction } = models;

  assert.deepEqual(
    Transaction.schema.path("paymentMethod").enumValues,
    ["Cash", "UPI", "Udhaar"],
  );
  assert.deepEqual(
    Transaction.schema.path("status").enumValues,
    ["Completed", "Pending Udhaar", "Settled"],
  );
});
