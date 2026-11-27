const { Transaction } = require("../models");
const runInMongoTransaction = require("../services/mongo-transaction");
const { createSaleInSession } = require("../services/ledger.service");

async function listTransactions(req, res) {
  const filter = { shopId: req.shopId };
  if (req.query.customerId) {
    filter.customerId = req.query.customerId;
  }
  if (req.query.paymentMethod) {
    filter.paymentMethod = req.query.paymentMethod;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const transactions = await Transaction.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.json(transactions);
}

async function createTransaction(req, res) {
  const transaction = await runInMongoTransaction((session) =>
    createSaleInSession(
      {
        shopId: req.shopId,
        customerId: req.body.customerId || null,
        items: req.body.items,
        paymentMethod: req.body.paymentMethod,
        source: req.body.source === "Voice" ? "Voice" : "Manual",
        transcript: typeof req.body.transcript === "string" ? req.body.transcript : "",
      },
      session,
    ),
  );
  return res.status(201).json(transaction);
}

module.exports = { createTransaction, listTransactions };
