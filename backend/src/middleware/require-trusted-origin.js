const config = require("../config/env");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function requireTrustedOrigin(req, res, next) {
  const origin = req.get("Origin");
  if (!SAFE_METHODS.has(req.method) && origin && origin !== config.frontendOrigin) {
    return res.status(403).json({ error: "Request origin is not allowed" });
  }
  return next();
}

module.exports = requireTrustedOrigin;
