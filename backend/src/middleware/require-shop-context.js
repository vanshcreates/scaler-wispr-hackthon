const mongoose = require("mongoose");

function requireShopContext(req, res, next) {
  if (!mongoose.isValidObjectId(req.shopId)) {
    return res.status(401).json({ error: "Authenticated shop context required" });
  }

  req.shopId = new mongoose.Types.ObjectId(req.shopId);
  return next();
}

module.exports = requireShopContext;
