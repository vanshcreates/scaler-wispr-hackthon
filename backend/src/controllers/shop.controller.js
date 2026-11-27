const { Shop } = require("../models");
const httpError = require("../utils/http-error");

const editableFields = [
  "shopName",
  "ownerName",
  "phone",
  "address",
  "gstin",
  "defaultLanguage",
  "voiceFeedback",
  "autoConfirmBelow",
  "reminderTemplate",
];

async function createShop(req, res) {
  const existing = await Shop.exists({ _id: req.shopId });
  if (existing) {
    throw httpError(409, "Shop is already set up");
  }

  const shop = new Shop({ ...req.body, _id: req.shopId });
  await shop.save();
  return res.status(201).json(shop);
}

async function getShop(req, res) {
  const shop = await Shop.findById(req.shopId);
  if (!shop) {
    throw httpError(404, "Shop not found");
  }
  return res.json(shop);
}

async function updateShop(req, res) {
  const keys = Object.keys(req.body);
  const unsupported = keys.filter((key) => !editableFields.includes(key));
  if (unsupported.length > 0) {
    throw httpError(400, `Unsupported shop fields: ${unsupported.join(", ")}`);
  }
  if (keys.length === 0) {
    throw httpError(400, "Provide at least one shop setting to update");
  }

  const shop = await Shop.findById(req.shopId);
  if (!shop) {
    throw httpError(404, "Shop not found");
  }
  for (const key of keys) {
    shop.set(key, req.body[key]);
  }
  await shop.save();
  return res.json(shop);
}

module.exports = { createShop, getShop, updateShop };
