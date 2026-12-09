# Contact relay (Cloudflare Worker)

Website form → this Worker → Discord webhook. The webhook URL is a Worker secret and never reaches the browser.

- One message per visitor every 2 hours (`RATE_LIMIT_SECONDS`), keyed by a salted SHA-256 of the IP, stored in Workers KV with auto-expiry.
- Only origins in `ALLOWED_ORIGINS` (wrangler.jsonc) can call it from a browser.
- Discord mentions are disabled; a filled honeypot field is silently dropped.

## Commands (run inside `relay/`)
| | |
|---|---|
| `npm install` | install Wrangler |
| `npx wrangler login` | connect your Cloudflare account |
| `npx wrangler kv namespace create RATE_LIMIT` | create the KV store; paste the id into wrangler.jsonc |
| `npx wrangler secret put DISCORD_WEBHOOK_URL` | paste the Discord webhook URL |
| `npx wrangler secret put IP_HASH_SALT` | paste any long random string |
| `npm run deploy` | publish; prints the Worker URL |
| `npx wrangler tail` | live logs |

To revoke access instantly: delete the webhook in Discord (Server Settings → Integrations → Webhooks).
