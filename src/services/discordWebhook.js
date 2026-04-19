const AppError = require("../utils/AppError");

const sendDiscordWebhook = async (payload) => {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    throw new AppError("DISCORD_WEBHOOK_URL is not configured", 500);
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const responseText = await response.text();

    throw new AppError("Discord webhook request failed", 502, {
      status: response.status,
      response: responseText
    });
  }
};

module.exports = sendDiscordWebhook;
