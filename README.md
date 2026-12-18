# growthapex.ai

The GrowthApex website. Everything in `public/` is served as-is by the `growthapex` Cloudflare Worker.
Every push to `main` is deployed automatically by Cloudflare.

## GrowthApex OS (growthapex.ai/os)

The sales team's app. Static files in `public/os/`, API in `src/os/` (routed from `src/worker.js`).

- Login: Cloudflare Access (Zero Trust, email one-time code) on `growthapex.ai/os*`. The Worker also checks the Access token itself and fails closed if `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` are empty.
- People and roles: `OS_USERS` in `wrangler.jsonc` (`email:Name:role`).
- Data: Notion is the source of truth (Prospect CRM, Do Not Contact register, Daily Calling Scoreboard, "Para Martin" inbox). Secret `NOTION_TOKEN` (an internal integration shared with the 💰 Sales page).
- Activity log (calls, outcomes, hours, objections, commission payouts): a SQLite Durable Object (`OsStore`).
- Cron 19:25 Madrid: writes each rep's day to the Notion scoreboard and asks Martin to take down demos older than 7 days.
- Local test: `wrangler dev --var OS_DEV_USER:<email> --var NOTION_TOKEN:x --var NOTION_API_BASE:<mock>`; `OS_DEV_USER` only works on localhost.
