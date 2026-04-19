const crypto = require("node:crypto");

const AppError = require("./AppError");

const verifyGitHubSignature = (rawBody, signatureHeader, secret) => {
  if (!secret) {
    throw new AppError("GITHUB_WEBHOOK_SECRET is not configured", 500);
  }

  if (!rawBody || !rawBody.length) {
    throw new AppError("Missing webhook payload", 400);
  }

  if (!signatureHeader) {
    throw new AppError("Missing X-Hub-Signature-256 header", 401);
  }

  const expectedSignature = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex")}`;

  const expectedBuffer = Buffer.from(expectedSignature);
  const receivedBuffer = Buffer.from(signatureHeader);

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw new AppError("Invalid GitHub webhook signature", 401);
  }
};

module.exports = verifyGitHubSignature;
