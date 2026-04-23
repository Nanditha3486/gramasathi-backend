const express = require("express");
const multer = require("multer");
const router = express.Router();
const { handleAI, handleVoice } = require("../controllers/aiController");

const upload = multer({ storage: multer.memoryStorage() });

router.post("/chat", handleAI);
router.post("/voice", upload.single("audio"), handleVoice);

module.exports = router;