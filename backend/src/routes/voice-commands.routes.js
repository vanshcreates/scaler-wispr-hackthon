const express = require("express");
const controller = require("../controllers/voice-commands.controller");

const router = express.Router();

router.get("/", controller.listVoiceCommands);
router.post("/", controller.createVoiceCommand);
router.post("/:id/confirm", controller.confirmVoiceCommand);
router.post("/:id/reject", controller.rejectVoiceCommand);

module.exports = router;
