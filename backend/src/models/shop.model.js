const mongoose = require("mongoose");

const shopSchema = new mongoose.Schema(
  {
    shopName: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, default: "" },
    gstin: { type: String, default: "" },
    defaultLanguage: {
      type: String,
      enum: ["Hinglish", "Hindi", "Punjabi", "English"],
      default: "Hinglish",
    },
    voiceFeedback: { type: Boolean, default: true },
    autoConfirmBelow: { type: Number, min: 0, default: 0 },
    reminderTemplate: { type: String, default: "" },
  },
  { collection: "shops", timestamps: true },
);

shopSchema.index({ phone: 1 }, { name: "shop_phone" });

module.exports =
  mongoose.models.Shop || mongoose.model("Shop", shopSchema, "shops");
