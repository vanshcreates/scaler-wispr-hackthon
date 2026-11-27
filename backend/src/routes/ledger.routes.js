const express = require("express");
const controller = require("../controllers/ledger.controller");

const router = express.Router();

router.get("/", controller.listLedgerEntries);

module.exports = router;
