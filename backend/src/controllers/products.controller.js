const { Product } = require("../models");
const runInMongoTransaction = require("../services/mongo-transaction");
const { applyStockChange, validObjectId } = require("../services/inventory.service");
const httpError = require("../utils/http-error");

function getProductId(value) {
  if (!validObjectId(value)) {
    throw httpError(400, "Invalid product ID");
  }
  return value;
}

async function listProducts(req, res) {
  const filter = { shopId: req.shopId };
  if (req.query.activeOnly !== "false") {
    filter.isActive = true;
  }
  if (req.query.category) {
    filter.category = String(req.query.category);
  }
  if (req.query.barcode) {
    filter.barcode = String(req.query.barcode);
  }
  if (req.query.search) {
    filter.name = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
  }

  const products = await Product.find(filter).sort({ name: 1 }).limit(200).lean();
  return res.json(products);
}

async function createProduct(req, res) {
  const initialStock = Number(req.body.stock ?? 0);
  if (!Number.isFinite(initialStock) || initialStock < 0) {
    throw httpError(400, "Initial stock must be zero or greater");
  }

  const product = await runInMongoTransaction(async (session) => {
    const created = new Product({
      shopId: req.shopId,
      name: req.body.name,
      barcode: req.body.barcode || null,
      localAliases: req.body.localAliases || [],
      category: req.body.category,
      price: req.body.price,
      unit: req.body.unit,
      minStock: req.body.minStock ?? 0,
      stock: 0,
      totalSold: 0,
    });
    await created.save({ session });

    if (initialStock > 0) {
      await applyStockChange(
        {
          shopId: req.shopId,
          productId: created._id,
          type: "restock",
          direction: "in",
          quantity: initialStock,
          unit: created.unit,
          reason: "Initial stock",
        },
        session,
      );
      created.stock = initialStock;
    }

    return created;
  });

  return res.status(201).json(product);
}

async function updateProduct(req, res) {
  const productId = getProductId(req.params.id);
  if (Object.prototype.hasOwnProperty.call(req.body, "stock")) {
    throw httpError(400, "Use the stock-adjustments endpoint to change inventory");
  }
  const editableFields = [
    "name",
    "barcode",
    "localAliases",
    "category",
    "price",
    "unit",
    "minStock",
    "isActive",
  ];
  const keys = Object.keys(req.body);
  const unsupported = keys.filter((key) => !editableFields.includes(key));
  if (unsupported.length > 0) {
    throw httpError(400, `Unsupported product fields: ${unsupported.join(", ")}`);
  }
  if (keys.length === 0) {
    throw httpError(400, "Provide at least one product field to update");
  }

  const product = await Product.findOne({ _id: productId, shopId: req.shopId });
  if (!product) {
    throw httpError(404, "Product not found");
  }
  for (const key of keys) {
    product.set(key, req.body[key]);
  }
  await product.save();
  return res.json(product);
}

async function adjustStock(req, res) {
  const productId = getProductId(req.params.id);
  const delta = Number(req.body.delta);
  if (!Number.isFinite(delta) || delta === 0) {
    throw httpError(400, "Stock delta must be a non-zero number");
  }

  const result = await runInMongoTransaction((session) =>
    applyStockChange(
      {
        shopId: req.shopId,
        productId,
        type: delta > 0 ? "restock" : "adjustment",
        direction: delta > 0 ? "in" : "out",
        quantity: Math.abs(delta),
        reason: typeof req.body.reason === "string" ? req.body.reason.trim() : "",
        source: req.body.source === "Voice" ? "Voice" : "Manual",
        transcript: typeof req.body.transcript === "string" ? req.body.transcript : "",
      },
      session,
    ),
  );

  return res.status(201).json(result);
}

module.exports = { adjustStock, createProduct, listProducts, updateProduct };
