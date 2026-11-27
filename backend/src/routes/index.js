const express = require("express");
const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const authenticate = require("../middleware/authenticate");
const requireShopContext = require("../middleware/require-shop-context");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({ name: "Wispr API", health: "/api/health" });
});
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);

router.use("/shop", authenticate, requireShopContext, require("./shop.routes"));
router.use("/customers", authenticate, requireShopContext, require("./customers.routes"));
router.use("/products", authenticate, requireShopContext, require("./products.routes"));
router.use("/ledger", authenticate, requireShopContext, require("./ledger.routes"));
router.use(
  "/transactions",
  authenticate,
  requireShopContext,
  require("./transactions.routes"),
);
router.use(
  "/voice-commands",
  authenticate,
  requireShopContext,
  require("./voice-commands.routes"),
);

module.exports = router;
