const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    barcode: {
      type: String,
      trim: true,
      default: null,
      set: (value) => (value === "" ? null : value),
    },
    localAliases: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0.000001 },
    unit: { type: String, required: true, trim: true },
    stock: { type: Number, min: 0, default: 0 },
    minStock: { type: Number, min: 0, default: 0 },
    totalSold: { type: Number, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { collection: "products", timestamps: true },
);

productSchema.index(
  { shopId: 1, barcode: 1 },
  {
    unique: true,
    name: "product_barcode_per_shop",
    partialFilterExpression: { barcode: { $type: "string" } },
  },
);
productSchema.index({ shopId: 1, name: 1 }, { name: "product_name_per_shop" });

module.exports =
  mongoose.models.Product || mongoose.model("Product", productSchema, "products");
