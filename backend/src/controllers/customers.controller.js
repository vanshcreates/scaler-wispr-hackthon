const { Customer, LedgerEntry } = require("../models");
const runInMongoTransaction = require("../services/mongo-transaction");
const { recordPaymentInSession } = require("../services/ledger.service");
const httpError = require("../utils/http-error");
const { validObjectId } = require("../services/inventory.service");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getCustomerId(value) {
  if (!validObjectId(value)) {
    throw httpError(400, "Invalid customer ID");
  }
  return value;
}

async function listCustomers(req, res) {
  const filter = { shopId: req.shopId };
  if (req.query.search) {
    const search = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
    filter.$or = [
      { name: search },
      { normalizedName: search },
      { phone: search },
    ];
  }
  if (req.query.activeOnly === "true") {
    filter.isActive = true;
  }

  const customers = await Customer.find(filter)
    .sort({ normalizedName: 1 })
    .limit(100)
    .lean();
  return res.json(customers);
}

async function createCustomer(req, res) {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
  if (!name || !phone) {
    throw httpError(400, "Customer name and phone are required");
  }

  const openingBalance = Number(
    req.body.openingBalance ?? req.body.openingUdhaar ?? req.body.outstandingBalance ?? 0,
  );
  if (!Number.isFinite(openingBalance) || openingBalance < 0) {
    throw httpError(400, "Opening balance must be zero or greater");
  }

  const customer = await runInMongoTransaction(async (session) => {
    const created = new Customer({
      shopId: req.shopId,
      name,
      phone,
      address: req.body.address || "",
      creditLimit: req.body.creditLimit ?? 0,
      outstandingBalance: openingBalance,
      notes: req.body.notes || "",
    });
    await created.save({ session });

    if (openingBalance > 0) {
      await LedgerEntry.create(
        [
          {
            shopId: req.shopId,
            customerId: created._id,
            type: "udhaar",
            amount: openingBalance,
            description: "Opening balance",
            balanceAfter: openingBalance,
          },
        ],
        { session },
      );
    }

    return created;
  });

  return res.status(201).json(customer);
}

async function getCustomer(req, res) {
  const customerId = getCustomerId(req.params.id);
  const customer = await Customer.findOne({ _id: customerId, shopId: req.shopId });
  if (!customer) {
    throw httpError(404, "Customer not found");
  }
  const ledgerEntries = await LedgerEntry.find({
    customerId,
    shopId: req.shopId,
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.json({ customer, ledgerEntries });
}

async function updateCustomer(req, res) {
  const customerId = getCustomerId(req.params.id);
  const editableFields = ["name", "phone", "address", "creditLimit", "notes", "aliases", "isActive"];
  const keys = Object.keys(req.body);
  const unsupported = keys.filter((key) => !editableFields.includes(key));
  if (unsupported.length > 0) {
    throw httpError(400, `Unsupported customer fields: ${unsupported.join(", ")}`);
  }
  if (keys.length === 0) {
    throw httpError(400, "Provide at least one customer field to update");
  }

  const customer = await Customer.findOne({ _id: customerId, shopId: req.shopId });
  if (!customer) {
    throw httpError(404, "Customer not found");
  }
  for (const key of keys) {
    customer.set(key, req.body[key]);
  }
  await customer.save();
  return res.json(customer);
}

async function recordPayment(req, res) {
  const entry = await runInMongoTransaction((session) =>
    recordPaymentInSession(
      {
        shopId: req.shopId,
        customerId: getCustomerId(req.params.id),
        amount: req.body.amount,
        paymentMode: req.body.paymentMode,
        note: req.body.note,
      },
      session,
    ),
  );
  return res.status(201).json(entry);
}

module.exports = {
  createCustomer,
  getCustomer,
  listCustomers,
  recordPayment,
  updateCustomer,
};
