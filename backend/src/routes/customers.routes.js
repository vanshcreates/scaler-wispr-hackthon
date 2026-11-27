const express = require("express");
const controller = require("../controllers/customers.controller");

const router = express.Router();

router.get("/", controller.listCustomers);
router.post("/", controller.createCustomer);
router.get("/:id", controller.getCustomer);
router.patch("/:id", controller.updateCustomer);
router.post("/:id/payments", controller.recordPayment);

module.exports = router;
