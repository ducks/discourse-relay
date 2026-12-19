# discourse-relay

Relay is an experimental SvelteKit frontend for the Discourse headless branch. It requires the versioned session, discussion and event endpoints from that branch. The app uses a copy of `public/headless/client.js` from that branch. No admin token or separate database is needed.

## Demo

1. Open [Relay](http://localhost:5173/) and pick the illustrated Outdoors thread. Use a regular local account with a password to log in.
2. Leave a comment. A second browser on that topic receives the comment through MessageBus.
3. Click **Behind the feed** in the left menu and **Open this thread in Ember**. The topic ID and comments match. On mobile open the menu first.

The demo uses the isolated headless dv database. The local Ember-enabled Rails process listens on the container's network address at port 3000, published to localhost port 3063. The separate headless-only Rails process keeps its loopback listener inside dv. Relay uses the published process for JSON and MessageBus. Both processes use the same Rails application and database.

## Run

Use Node 22.20 or later, run `npm ci`, then `npm run dev`. Vite proxies `/forum/` to `FORUM` (default `http://127.0.0.1:3063`). Set `VITE_ORIGINAL` to the public Ember root for the reveal (default `http://localhost:3063`). Both roots should omit the trailing slash. To use a headless-only API, point `FORUM` there and keep the Ember URL separate.

`npm run build` writes a static app to `build/`. A standalone static host needs the same reverse proxy. Serve the index at the root. Thread links use hash navigation.

## Scope

- Relay uses the versioned JSON:API routes from `feature/json-api-auth-events` for all forum requests. **Show more** pages through the feed. **More comments** loads the next page of regular posts.
- `GET /api/sessions/current` provides the viewer, visible categories and live channel positions. Guests on private forums see a login prompt. Relay uses `POST /api/sessions` and `DELETE /api/sessions/current` for cookie sessions. It polls `POST /api/event-polls` every three seconds for retained MessageBus events.
- Categories supply communities. Search, Hot, New and Top operate on loaded pages. Hot weighs likes and activity against age. Replies to comments are indented one level.
- Up arrows toggle Discourse likes. Saves use local storage. The mountain illustration is local artwork for matching Outdoors titles. Discussion text and counts come from Rails.
- Password login supports authenticator and backup codes. Use the forum for registration, SSO and security keys.
- The sample accounts and topics were created only in the disposable local database. No fixtures run on startup.

## Browser test

Run only on a disposable instance with the demo communities, a public thread with replies that the test account can like, and the dev server running. Install Chromium with `npx playwright install chromium` or set `CHROMIUM` to an existing executable. Run `node smoke.cjs < /path/to/private-test-account.json` using a private JSON object containing `login` and `password`. This writes a topic and a reply, toggles a like, checks delivery in a second session, verifies the reply in Ember and signs out.
