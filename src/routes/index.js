const express = require("express");
const crypto = require("node:crypto");

const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const verifyGitHubSignature = require("../utils/githubSignature");
const formatGitHubEventForDiscord = require("../utils/githubToDiscord");
const sendDiscordWebhook = require("../services/discordWebhook");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "GitHub to Discord relay is running"
  });
});

router.post(
  "/webhooks/github",
  asyncHandler(async (req, res) => {
    const eventName = req.headers["x-github-event"];
    const signature = req.headers["x-hub-signature-256"];

    if (!eventName) {
      throw new AppError("Missing X-GitHub-Event header", 400);
    }

    verifyGitHubSignature(req.rawBody, signature, process.env.GITHUB_WEBHOOK_SECRET);

    const payload = req.body;
    const discordPayload = formatGitHubEventForDiscord(eventName, payload);

    await sendDiscordWebhook(discordPayload);

    res.status(202).json({
      success: true,
      forwarded: true,
      event: eventName,
      deliveryId:
        req.headers["x-github-delivery"] || crypto.randomUUID()
    });
  })
);

module.exports = router;
