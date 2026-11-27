const { VoiceCommand } = require("../models");
const runInMongoTransaction = require("../services/mongo-transaction");
const { applyStockChange, validObjectId } = require("../services/inventory.service");
const { createSaleInSession, recordPaymentInSession } = require("../services/ledger.service");
const httpError = require("../utils/http-error");

async function createVoiceCommand(req, res) {
  if (typeof req.body.transcript !== "string" || !req.body.transcript.trim()) {
    throw httpError(400, "A voice transcript is required");
  }
  if (!["Hinglish", "Hindi", "Punjabi", "English"].includes(req.body.language)) {
    throw httpError(400, "Unsupported voice language");
  }

  const hasIntent = Boolean(req.body.parsedIntent);
  const command = await VoiceCommand.create({
    shopId: req.shopId,
    transcript: req.body.transcript.trim(),
    language: req.body.language,
    parsedIntent: req.body.parsedIntent,
    status: hasIntent ? "awaiting_confirmation" : "received",
  });
  return res.status(201).json(command);
}

async function listVoiceCommands(req, res) {
  const filter = { shopId: req.shopId };
  if (req.query.status) {
    filter.status = String(req.query.status);
  }
  const commands = await VoiceCommand.find(filter)
    .sort({ receivedAt: -1 })
    .limit(100)
    .lean();
  return res.json(commands);
}

async function confirmVoiceCommand(req, res) {
  if (!validObjectId(req.params.id)) {
    throw httpError(400, "Invalid voice command ID");
  }

  const result = await runInMongoTransaction(async (session) => {
    const command = await VoiceCommand.findOne({
      _id: req.params.id,
      shopId: req.shopId,
    }).session(session);
    if (!command) {
      throw httpError(404, "Voice command not found");
    }
    if (command.status !== "awaiting_confirmation" || !command.parsedIntent) {
      throw httpError(409, "Voice command is not awaiting confirmation");
    }

    const intent = command.parsedIntent;
    let outcome;
    if (intent.kind === "sale") {
      outcome = await createSaleInSession(
        {
          shopId: req.shopId,
          customerId: intent.customerId,
          items: intent.items,
          paymentMethod: intent.paymentMethod,
          source: "Voice",
          transcript: command.transcript,
        },
        session,
      );
      command.transactionId = outcome._id;
    } else if (intent.kind === "payment") {
      outcome = await recordPaymentInSession(
        {
          shopId: req.shopId,
          customerId: intent.customerId,
          amount: intent.amount,
          paymentMode: intent.paymentMode || intent.paymentMethod,
          note: command.transcript,
        },
        session,
      );
    } else if (intent.kind === "restock") {
      outcome = await applyStockChange(
        {
          shopId: req.shopId,
          productId: intent.productId,
          type: "restock",
          direction: "in",
          quantity: intent.quantity,
          source: "Voice",
          transcript: command.transcript,
        },
        session,
      );
    } else {
      throw httpError(400, "Unsupported voice command intent");
    }

    command.status = "processed";
    command.confirmedAt = new Date();
    await command.save({ session });
    return { command, outcome };
  });

  return res.json(result);
}

async function rejectVoiceCommand(req, res) {
  if (!validObjectId(req.params.id)) {
    throw httpError(400, "Invalid voice command ID");
  }
  const command = await VoiceCommand.findOneAndUpdate(
    {
      _id: req.params.id,
      shopId: req.shopId,
      status: "awaiting_confirmation",
    },
    { $set: { status: "rejected" } },
    { new: true, runValidators: true },
  );
  if (!command) {
    throw httpError(404, "Pending voice command not found");
  }
  return res.json(command);
}

module.exports = {
  confirmVoiceCommand,
  createVoiceCommand,
  listVoiceCommands,
  rejectVoiceCommand,
};
