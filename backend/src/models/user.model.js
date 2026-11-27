const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    role: { type: String, enum: ["owner", "staff"], default: "owner" },
  },
  { collection: "users", timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true, name: "user_email_unique" });
userSchema.set("toJSON", {
  transform(_doc, result) {
    delete result.passwordHash;
    delete result.__v;
    return result;
  },
});

module.exports = mongoose.models.User || mongoose.model("User", userSchema, "users");
