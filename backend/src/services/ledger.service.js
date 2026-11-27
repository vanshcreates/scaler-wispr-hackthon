const mongoose = require("mongoose");
const {
  Customer,
  LedgerEntry,
  Product,
  Transaction,
  WhatsAppOutbox,
} = require("../models");
const { applyStockChange, validObjectId } = require("./inventory.service");
const httpError = require("../utils/http-error");

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(400, "At least one product is required");
  }

  const quantities = new Map();
  for (const item of items) {
    const productId = item && item.productId;
    const quantity = Number(item && item.quantity);
    if (!validObjectId(productId) || !Number.isFinite(quantity) || quantity <= 0) {
      throw httpError(400, "Each item needs a valid productId and positive quantity");
    }
    const key = String(productId);
    quantities.set(key, (quantities.get(key) || 0) + quantity);
  }

  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
}

async function createSaleInSession(
  { shopId, customerId = null, items, paymentMethod, source = "Manual", transcript = "" },
  session,
) {
  if (!["Cash", "UPI", "Udhaar"].includes(paymentMethod)) {
    throw httpError(400, "paymentMethod must be Cash, UPI, or Udhaar");
  }
  if (paymentMethod === "Udhaar" && !customerId) {
    throw httpError(400, "A customer is required for Udhaar");
  }
  if (customerId && !validObjectId(customerId)) {
    throw httpError(400, "Invalid customerId");
  }

  const normalizedItems = normalizeItems(items);
  let customer = null;
  if (customerId) {
    customer = await Customer.findOne({ _id: customerId, shopId }).session(session);
    if (!customer) {
      throw httpError(404, "Customer not found");
    }
  }

  const lineItems = [];
  for (const requestedItem of normalizedItems) {
    const product = await Product.findOne({
      _id: requestedItem.productId,
      shopId,
      isActive: true,
    }).session(session);
    if (!product) {
      throw httpError(404, "Product not found");
    }

    const total = Math.round(requestedItem.quantity * product.price);
    lineItems.push({
      productId: product._id,
      name: product.name,
      quantity: requestedItem.quantity,
      unit: product.unit,
      unitPrice: product.price,
      total,
    });
  }

  const totalAmount = lineItems.reduce((sum, item) => sum + item.total, 0);
  const receiptNumber = `VK-${new mongoose.Types.ObjectId().toHexString().toUpperCase()}`;
  const [transaction] = await Transaction.create(
    [
      {
        shopId,
        receiptNumber,
        customerId: customer ? customer._id : null,
        customerName: customer ? customer.name : "Walk-in Customer",
        items: lineItems,
        totalAmount,
        paymentMethod,
        status: paymentMethod === "Udhaar" ? "Pending Udhaar" : "Completed",
        source,
        transcript,
      },
    ],
    { session },
  );

  for (const item of lineItems) {
    await applyStockChange(
      {
        shopId,
        productId: item.productId,
        type: "sale",
        direction: "out",
        quantity: item.quantity,
        unit: item.unit,
        source,
        transcript,
        transactionId: transaction._id,
      },
      session,
    );
  }

  if (customer) {
    const balanceChange = paymentMethod === "Udhaar" ? totalAmount : 0;
    const updatedCustomer = await Customer.findOneAndUpdate(
      { _id: customer._id, shopId },
      {
        $inc: {
          outstandingBalance: balanceChange,
          totalLifetimeSpend: totalAmount,
        },
        $set: { lastTransactionAt: new Date() },
      },
      { new: true, runValidators: true, session },
    );

    if (paymentMethod === "Udhaar") {
      await LedgerEntry.create(
        [
          {
            shopId,
            customerId: customer._id,
            type: "udhaar",
            amount: totalAmount,
            description: lineItems.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(", "),
            transactionId: transaction._id,
            receiptNumber,
            balanceAfter: updatedCustomer.outstandingBalance,
          },
        ],
        { session },
      );
    }

    await WhatsAppOutbox.create(
      [
        {
          shopId,
          customerId: customer._id,
          transactionId: transaction._id,
          recipientPhone: customer.phone,
          messageType: "receipt",
          payload: {
            receiptNumber,
            customerName: customer.name,
            items: lineItems.map(({ name, quantity, unit, unitPrice, total }) => ({
              name,
              quantity,
              unit,
              unitPrice,
              total,
            })),
            totalAmount,
            paymentMethod,
          },
        },
      ],
      { session },
    );
  }

  return transaction;
}

async function recordPaymentInSession(
  { shopId, customerId, amount, paymentMode, note = "" },
  session,
) {
  const paymentAmount = Number(amount);
  if (!validObjectId(customerId)) {
    throw httpError(400, "Invalid customerId");
  }
  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw httpError(400, "Payment amount must be greater than zero");
  }
  if (!["Cash", "UPI"].includes(paymentMode)) {
    throw httpError(400, "paymentMode must be Cash or UPI");
  }

  const customer = await Customer.findOneAndUpdate(
    { _id: customerId, shopId, outstandingBalance: { $gte: paymentAmount } },
    {
      $inc: { outstandingBalance: -paymentAmount },
      $set: { lastTransactionAt: new Date() },
    },
    { new: true, runValidators: true, session },
  );

  if (!customer) {
    const exists = await Customer.exists({ _id: customerId, shopId }).session(session);
    if (!exists) {
      throw httpError(404, "Customer not found");
    }
    throw httpError(409, "Payment exceeds the customer's outstanding balance");
  }

  const [entry] = await LedgerEntry.create(
    [
      {
        shopId,
        customerId,
        type: "payment",
        amount: paymentAmount,
        paymentMode,
        description: note.trim() || `Payment received via ${paymentMode}`,
        balanceAfter: customer.outstandingBalance,
      },
    ],
    { session },
  );

  if (customer.outstandingBalance === 0) {
    await Transaction.updateMany(
      { shopId, customerId, status: "Pending Udhaar" },
      { $set: { status: "Settled" } },
      { session },
    );
  }

  return entry;
}

module.exports = { createSaleInSession, recordPaymentInSession };
