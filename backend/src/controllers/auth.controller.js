const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { Shop, User } = require("../models");
const {
  COOKIE_NAME,
  assertAuthReady,
  createSessionToken,
  sessionCookieOptions,
} = require("../services/auth.service");
const httpError = require("../utils/http-error");

const BCRYPT_ROUNDS = 12;
const MAX_BCRYPT_PASSWORD_BYTES = 72;

function serializeUser(user, shop) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    shopId: String(user.shopId),
    shopName: shop.shopName,
  };
}

function setSessionCookie(res, user) {
  res.cookie(COOKIE_NAME, createSessionToken(user), sessionCookieOptions());
}

function validateCredentials(email, password) {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw httpError(400, "Enter a valid email address");
  }
  if (typeof password !== "string") {
    throw httpError(400, "Password is required");
  }
  const passwordBytes = Buffer.byteLength(password, "utf8");
  if (passwordBytes < 8 || passwordBytes > MAX_BCRYPT_PASSWORD_BYTES) {
    throw httpError(400, "Password must be 8–72 bytes long");
  }
}

async function signUp(req, res) {
  assertAuthReady();
  const { name, email, phone, password, shopName } = req.body;
  validateCredentials(email, password);

  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedShopName = typeof shopName === "string" ? shopName.trim() : "";
  const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
  if (!normalizedName || !normalizedShopName || !normalizedPhone) {
    throw httpError(400, "Name, shop name, and phone are required");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const session = await mongoose.startSession();
  let user;
  let shop;
  try {
    await session.withTransaction(async () => {
      [shop] = await Shop.create(
        [
          {
            shopName: normalizedShopName,
            ownerName: normalizedName,
            phone: normalizedPhone,
          },
        ],
        { session },
      );
      [user] = await User.create(
        [
          {
            name: normalizedName,
            email: email.trim().toLowerCase(),
            phone: normalizedPhone,
            passwordHash,
            shopId: shop._id,
            role: "owner",
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  setSessionCookie(res, user);
  return res.status(201).json({ user: serializeUser(user, shop) });
}

async function logIn(req, res) {
  assertAuthReady();
  const { email, password } = req.body;
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > MAX_BCRYPT_PASSWORD_BYTES
  ) {
    throw httpError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+passwordHash",
  );
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw httpError(401, "Email or password is incorrect");
  }

  const shop = await Shop.findById(user.shopId).select("shopName");
  if (!shop) {
    throw httpError(401, "Account shop is no longer available");
  }

  setSessionCookie(res, user);
  return res.json({ user: serializeUser(user, shop) });
}

function logOut(_req, res) {
  res.clearCookie(COOKIE_NAME, sessionCookieOptions());
  return res.json({ message: "Logged out" });
}

async function getCurrentUser(req, res) {
  const shop = await Shop.findById(req.user.shopId).select("shopName");
  if (!shop) {
    throw httpError(401, "Account shop is no longer available");
  }
  return res.json({ user: serializeUser(req.user, shop) });
}

module.exports = { getCurrentUser, logIn, logOut, signUp };
