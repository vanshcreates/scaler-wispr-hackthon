const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, index: true },
    aliases: { type: [String], default: [] },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: "" },
    outstandingBalance: { type: Number, min: 0, default: 0 },
    creditLimit: { type: Number, min: 0, default: 0 },
    lastTransactionAt: { type: Date, default: null },
    totalLifetimeSpend: { type: Number, min: 0, default: 0 },
    notes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { collection: "customers", timestamps: true },
);

customerSchema.pre("validate", function normalizeCustomerName() {
  if (this.name) {
    this.normalizedName = this.name.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  }
});

customerSchema.index(
  { shopId: 1, phone: 1 },
  { unique: true, name: "customer_phone_per_shop" },
);
customerSchema.index(
  { shopId: 1, normalizedName: 1 },
  { name: "customer_name_per_shop" },
);

module.exports =
  mongoose.models.Customer || mongoose.model("Customer", customerSchema, "customers");
