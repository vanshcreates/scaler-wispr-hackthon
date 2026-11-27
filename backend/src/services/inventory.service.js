const mongoose = require("mongoose");
const { InventoryMovement, Product } = require("../models");
const httpError = require("../utils/http-error");

async function applyStockChange(
  {
    shopId,
    productId,
    type,
    direction,
    quantity,
    unit,
    source = "Manual",
    reason = "",
    transcript = "",
    transactionId = null,
  },
  session,
) {
  const delta = direction === "in" ? quantity : -quantity;
  const filter = {
    _id: productId,
    shopId,
    isActive: true,
    ...(direction === "out" ? { stock: { $gte: quantity } } : {}),
  };
  const increment = { stock: delta };
  if (type === "sale") {
    increment.totalSold = quantity;
  }

  const productBefore = await Product.findOneAndUpdate(
    filter,
    { $inc: increment },
    { new: false, runValidators: true, session },
  );

  if (!productBefore) {
    const productExists = await Product.exists({ _id: productId, shopId }).session(session);
    if (!productExists) {
      throw httpError(404, "Product not found");
    }
    throw httpError(409, "Insufficient stock for this adjustment");
  }

  const stockAfter = Number((productBefore.stock + delta).toFixed(6));
  const [movement] = await InventoryMovement.create(
    [
      {
        shopId,
        productId,
        type,
        direction,
        quantity,
        unit: unit || productBefore.unit,
        stockBefore: productBefore.stock,
        stockAfter,
        transactionId,
        source,
        reason,
        transcript,
      },
    ],
    { session },
  );

  return { movement, stockAfter };
}

function validObjectId(value) {
  return mongoose.isValidObjectId(value);
}

module.exports = { applyStockChange, validObjectId };
