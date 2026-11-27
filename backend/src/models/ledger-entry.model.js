const mongoose = require("mongoose");

const ledgerEntrySchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    type: { type: String, enum: ["udhaar", "payment"], required: true },
    amount: { type: Number, required: true, min: 0.000001 },
    paymentMode: { type: String, enum: ["Cash", "UPI"] },
    description: { type: String, required: true, trim: true },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
    receiptNumber: { type: String, default: "" },
    balanceAfter: { type: Number, required: true, min: 0 },
  },
  { collection: "ledgerEntries", timestamps: true },
);

ledgerEntrySchema.path("paymentMode").required(function paymentModeRequired() {
  return this.type === "payment";
});
ledgerEntrySchema.index(
  { shopId: 1, customerId: 1, createdAt: -1 },
  { name: "customer_ledger_by_date" },
);

module.exports =
  mongoose.models.LedgerEntry ||
  mongoose.model("LedgerEntry", ledgerEntrySchema, "ledgerEntries");
