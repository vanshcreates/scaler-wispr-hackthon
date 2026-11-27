const mongoose = require("mongoose");
const { LedgerEntry } = require("../models");
const httpError = require("../utils/http-error");

async function listLedgerEntries(req, res) {
  const filter = { shopId: req.shopId };
  if (req.query.customerId) {
    if (!mongoose.isValidObjectId(req.query.customerId)) {
      throw httpError(400, "Invalid customer ID");
    }
    filter.customerId = req.query.customerId;
  }

  const entries = await LedgerEntry.find(filter)
    .sort({ createdAt: 1 })
    .limit(1000)
    .lean();
  return res.json(entries);
}

module.exports = { listLedgerEntries };
