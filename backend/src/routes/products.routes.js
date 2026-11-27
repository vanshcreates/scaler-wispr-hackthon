const express = require("express");
const controller = require("../controllers/products.controller");

const router = express.Router();

router.get("/", controller.listProducts);
router.post("/", controller.createProduct);
router.post("/:id/stock-adjustments", controller.adjustStock);
router.patch("/:id", controller.updateProduct);

module.exports = router;
