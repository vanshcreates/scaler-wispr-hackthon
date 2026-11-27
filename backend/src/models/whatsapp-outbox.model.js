const mongoose = require("mongoose");

const whatsappOutboxSchema = new mongoose.Schema(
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
    },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
    recipientPhone: { type: String, required: true, trim: true },
    messageType: {
      type: String,
      enum: ["receipt", "payment_reminder"],
      required: true,
    },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["pending", "sent", "failed"],
      default: "pending",
    },
    attemptCount: { type: Number, min: 0, default: 0 },
    providerMessageId: { type: String, default: "" },
    lastError: { type: String, default: "" },
    sentAt: { type: Date, default: null },
    nextAttemptAt: { type: Date, default: null },
  },
  { collection: "whatsappOutbox", timestamps: true },
);

whatsappOutboxSchema.index(
  { shopId: 1, status: 1, nextAttemptAt: 1 },
  { name: "whatsapp_delivery_queue" },
);

module.exports =
  mongoose.models.WhatsAppOutbox ||
  mongoose.model("WhatsAppOutbox", whatsappOutboxSchema, "whatsappOutbox");
