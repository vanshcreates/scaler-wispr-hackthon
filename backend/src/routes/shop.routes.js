const express = require("express");
const controller = require("../controllers/shop.controller");

const router = express.Router();

router.post("/", controller.createShop);
router.get("/", controller.getShop);
router.patch("/", controller.updateShop);

module.exports = router;
