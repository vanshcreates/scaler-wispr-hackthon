const mongoose = require("mongoose");

const parsedItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 0.000001 },
  },
  { _id: false },
);

const parsedIntentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["sale", "payment", "restock"] },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
    amount: { type: Number, min: 0 },
    quantity: { type: Number, min: 0.000001 },
    paymentMethod: { type: String, enum: ["Cash", "UPI", "Udhaar"] },
    paymentMode: { type: String, enum: ["Cash", "UPI"] },
    items: { type: [parsedItemSchema], default: undefined },
  },
  { _id: false },
);

const voiceCommandSchema = new mongoose.Schema(
  {
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    transcript: { type: String, required: true, trim: true },
    language: {
      type: String,
      enum: ["Hinglish", "Hindi", "Punjabi", "English"],
      required: true,
    },
    status: {
      type: String,
      enum: [
        "received",
        "parsed",
        "awaiting_confirmation",
        "confirmed",
        "rejected",
        "processed",
        "failed",
      ],
      default: "received",
    },
    receivedAt: { type: Date, required: true, default: Date.now },
    parsedIntent: { type: parsedIntentSchema, default: undefined },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
    failureReason: { type: String, default: "" },
    confirmedAt: { type: Date, default: null },
  },
  { collection: "voiceCommands", timestamps: true },
);

voiceCommandSchema.index(
  { shopId: 1, status: 1, receivedAt: -1 },
  { name: "voice_commands_by_status" },
);

module.exports =
  mongoose.models.VoiceCommand ||
  mongoose.model("VoiceCommand", voiceCommandSchema, "voiceCommands");
