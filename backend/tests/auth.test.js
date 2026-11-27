process.env.JWT_SECRET = "test-only-jwt-secret-that-is-at-least-32-characters";

const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const test = require("node:test");
const {
  createSessionToken,
  sessionCookieOptions,
  verifySessionToken,
} = require("../src/services/auth.service");

test("bcrypt hashes passwords and verifies them without storing plaintext", async () => {
  const password = "correct horse battery staple";
  const hash = await bcrypt.hash(password, 4);

  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare("wrong password", hash), false);
});

test("JWT session is bound to the user and shop", () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    shopId: new mongoose.Types.ObjectId(),
    role: "owner",
  };
  const claims = verifySessionToken(createSessionToken(user));

  assert.equal(claims.sub, String(user._id));
  assert.equal(claims.shopId, String(user.shopId));
  assert.equal(claims.role, "owner");
});

test("session cookie is HttpOnly and SameSite", () => {
  const options = sessionCookieOptions();

  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, "lax");
  assert.equal(options.path, "/");
});
