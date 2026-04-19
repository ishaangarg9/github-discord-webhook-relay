const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
process.env.GITHUB_WEBHOOK_SECRET =
  process.env.GITHUB_WEBHOOK_SECRET || "github-secret";
process.env.DISCORD_WEBHOOK_URL =
  process.env.DISCORD_WEBHOOK_URL || "https://discord.test/webhook";

const app = require("../src/app");
const rateLimiter = require("../src/middleware/rateLimiter");

let server;
let baseUrl;
let forwardedWebhookPayloads = [];
const originalFetch = global.fetch;

test.before(async () => {
  global.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();

    if (url === process.env.DISCORD_WEBHOOK_URL) {
      forwardedWebhookPayloads.push(JSON.parse(init.body));

      return {
        ok: true,
        status: 204,
        text: async () => ""
      };
    }

    return originalFetch(input, init);
  };

  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  global.fetch = originalFetch;

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test.beforeEach(() => {
  rateLimiter.reset();
  forwardedWebhookPayloads = [];
});

test("GET / returns health payload", async () => {
  const response = await fetch(`${baseUrl}/`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body, {
    success: true,
    message: "GitHub to Discord relay is running"
  });
});

test("rate limiter blocks after the request limit is exceeded", async () => {
  const responses = [];

  for (let index = 0; index < 21; index += 1) {
    responses.push(await fetch(`${baseUrl}/`));
  }

  const finalResponse = responses.at(-1);
  const body = await finalResponse.json();

  assert.equal(finalResponse.status, 429);
  assert.equal(body.success, false);
  assert.equal(body.message, "Too many requests, please try again later");
});

test("POST /webhooks/github verifies the signature and forwards a Discord payload", async () => {
  const payload = {
    ref: "refs/heads/main",
    compare: "https://github.com/acme/repo/compare/old...new",
    repository: {
      full_name: "acme/repo"
    },
    pusher: {
      name: "octocat"
    },
    commits: [
      {
        message: "Ship the webhook relay"
      }
    ]
  };
  const body = JSON.stringify(payload);
  const signature = `sha256=${crypto
    .createHmac("sha256", process.env.GITHUB_WEBHOOK_SECRET)
    .update(body)
    .digest("hex")}`;

  const response = await fetch(`${baseUrl}/webhooks/github`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-github-event": "push",
      "x-github-delivery": "delivery-123",
      "x-hub-signature-256": signature
    },
    body
  });
  const responseBody = await response.json();

  assert.equal(response.status, 202);
  assert.equal(responseBody.success, true);
  assert.equal(responseBody.forwarded, true);
  assert.equal(forwardedWebhookPayloads.length, 1);
  assert.equal(forwardedWebhookPayloads[0].username, "GitHub");
  assert.equal(
    forwardedWebhookPayloads[0].embeds[0].title,
    "acme/repo: push to main"
  );
});

test("POST /webhooks/github rejects an invalid signature", async () => {
  const response = await fetch(`${baseUrl}/webhooks/github`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-github-event": "push",
      "x-hub-signature-256": "sha256=invalid"
    },
    body: JSON.stringify({
      repository: {
        full_name: "acme/repo"
      }
    })
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.message, "Invalid GitHub webhook signature");
  assert.equal(forwardedWebhookPayloads.length, 0);
});
