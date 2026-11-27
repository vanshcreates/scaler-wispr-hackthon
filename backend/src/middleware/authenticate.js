const mongoose = require("mongoose");
const { User } = require("../models");
const { COOKIE_NAME, verifySessionToken } = require("../services/auth.service");

async function authenticate(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  let claims;
  try {
    claims = verifySessionToken(token);
  } catch (error) {
    if (error.status === 503) {
      return next(error);
    }
    return res.status(401).json({ error: "Session is invalid or expired" });
  }

  if (
    typeof claims.sub !== "string" ||
    !mongoose.isValidObjectId(claims.sub) ||
    typeof claims.shopId !== "string" ||
    !mongoose.isValidObjectId(claims.shopId)
  ) {
    return res.status(401).json({ error: "Session is invalid or expired" });
  }

  const user = await User.findOne({
    _id: claims.sub,
    shopId: claims.shopId,
  }).select("_id name email shopId role");

  if (!user) {
    return res.status(401).json({ error: "Session is invalid or expired" });
  }

  req.user = user;
  req.userId = user._id;
  req.shopId = user.shopId;
  return next();
}

module.exports = authenticate;
