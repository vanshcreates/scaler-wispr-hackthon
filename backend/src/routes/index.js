const express = require("express");
const healthRoutes = require("./health.routes");

const router = express.Router();

router.get("/", (_req, res) => {
  res.json({ name: "Wispr API", health: "/api/health" });
});
router.use("/health", healthRoutes);

module.exports = router;
