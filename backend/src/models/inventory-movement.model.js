const mongoose = require("mongoose");

const inventoryMovementSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    type: { type: String, enum: ["sale", "restock", "adjustment"], required: true },
    direction: { type: String, enum: ["in", "out"], required: true },
    quantity: { type: Number, required: true, min: 0.000001 },
    unit: { type: String, required: true, trim: true },
    stockBefore: { type: Number, required: true, min: 0 },
    stockAfter: { type: Number, required: true, min: 0 },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
    source: { type: String, enum: ["Manual", "Voice"], default: "Manual" },
    reason: { type: String, default: "" },
    transcript: { type: String, default: "" },
  },
  { collection: "inventoryMovements", timestamps: true },
);

inventoryMovementSchema.index(
  { shopId: 1, productId: 1, createdAt: -1 },
  { name: "product_stock_history" },
);

module.exports =
  mongoose.models.InventoryMovement ||
  mongoose.model("InventoryMovement", inventoryMovementSchema, "inventoryMovements");
