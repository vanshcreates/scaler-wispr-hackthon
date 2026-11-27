const mongoose = require("mongoose");

function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 600
      ? error.status
      : 500;
  let message = status >= 500 ? "Internal server error" : error.message;

  if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = error.message;
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${error.path}`;
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with that unique value already exists";
  }

  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({ error: message });
}

module.exports = errorHandler;
