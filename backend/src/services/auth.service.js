const jwt = require("jsonwebtoken");
const config = require("../config/env");
const httpError = require("../utils/http-error");

const COOKIE_NAME = "vanikhata_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24;

function getJwtSecret() {
  if (!config.jwtSecret || Buffer.byteLength(config.jwtSecret) < 32) {
    throw httpError(503, "Set JWT_SECRET to at least 32 characters in backend/.env");
  }
  return config.jwtSecret;
}

function assertAuthReady() {
  getJwtSecret();
}

function createSessionToken(user) {
  return jwt.sign(
    { shopId: String(user.shopId), role: user.role },
    getJwtSecret(),
    {
      subject: String(user._id),
      issuer: "vanikhata-api",
      audience: "vanikhata-web",
      expiresIn: SESSION_TTL_SECONDS,
    },
  );
}

function verifySessionToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    issuer: "vanikhata-api",
    audience: "vanikhata-web",
  });
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS * 1000,
  };
}

module.exports = {
  COOKIE_NAME,
  assertAuthReady,
  createSessionToken,
  sessionCookieOptions,
  verifySessionToken,
};
