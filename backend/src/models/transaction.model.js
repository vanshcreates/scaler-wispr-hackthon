const mongoose = require("mongoose");

const lineItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.000001 },
    unit: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const transactionSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    receiptNumber: { type: String, required: true, trim: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },
    customerName: { type: String, required: true, trim: true },
    items: { type: [lineItemSchema], required: true, validate: [(items) => items.length > 0, "Transaction requires at least one item"] },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Udhaar"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Completed", "Pending Udhaar", "Settled"],
      required: true,
    },
    source: { type: String, enum: ["Manual", "Voice"], default: "Manual" },
    transcript: { type: String, default: "" },
  },
  { collection: "transactions", timestamps: true },
);

transactionSchema.index(
  { shopId: 1, receiptNumber: 1 },
  { unique: true, name: "receipt_number_per_shop" },
);
transactionSchema.index(
  { shopId: 1, customerId: 1, createdAt: -1 },
  { name: "customer_transactions_by_date" },
);
transactionSchema.index({ shopId: 1, createdAt: -1 }, { name: "transactions_by_date" });

module.exports =
  mongoose.models.Transaction ||
  mongoose.model("Transaction", transactionSchema, "transactions");
