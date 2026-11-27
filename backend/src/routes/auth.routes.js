const express = require("express");
const controller = require("../controllers/auth.controller");
const authenticate = require("../middleware/authenticate");
const requireTrustedOrigin = require("../middleware/require-trusted-origin");

const router = express.Router();

router.post("/signup", requireTrustedOrigin, controller.signUp);
router.post("/login", requireTrustedOrigin, controller.logIn);
router.post("/logout", requireTrustedOrigin, controller.logOut);
router.get("/me", authenticate, controller.getCurrentUser);

module.exports = router;
