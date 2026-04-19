# GitHub to Discord Webhook Relay

A small Express service that receives GitHub webhook events, verifies the GitHub signature, reformats the payload, and forwards it to a Discord webhook.

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Create your environment file:

```bash
cp .env.example .env
```

3. Start the server:

```bash
npm start
```

## Project Structure

```text
src/
  app.js
  server.js
  middleware/
    errorHandler.js
    logger.js
    notFound.js
    rateLimiter.js
  routes/
    index.js
  services/
    discordWebhook.js
  utils/
    AppError.js
    asyncHandler.js
    githubSignature.js
    githubToDiscord.js
```

## Notes

- The provided rate limiter is intentionally simple and uses memory. For multi-instance production deployments, move this to Redis or another shared store.

## GitHub to Discord Relay

This project now includes a GitHub webhook endpoint at `POST /webhooks/github`.

To use it:

1. Set `GITHUB_WEBHOOK_SECRET` and `DISCORD_WEBHOOK_URL` in `.env`.
2. In GitHub, create a webhook pointing to:

```text
https://your-domain.com/webhooks/github
```

3. Use `application/json` as the content type.
4. Use the same secret value from your `.env`.

Supported event formatting currently includes:

- `ping`
- `push`
- `pull_request`
- `issues`
- `release`

Other GitHub events are still forwarded as a generic Discord embed so you can see activity even before adding a custom formatter.
