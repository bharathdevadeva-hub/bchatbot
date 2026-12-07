# Base44 Project

Use this repository to run and edit the app locally, then publish changes back through Base44.

Any change pushed to the repo will also be reflected in the Base44 Builder.

## Prerequisites

1. Clone the repository using the project's Git URL.
2. Navigate to the project directory.
3. Install dependencies: `npm install`.
4. Install the Base44 CLI: `npm install -g base44@latest`.
5. Install [Deno](https://docs.deno.com/runtime/getting_started/installation/) — the local Base44 backend runs on it.

Run `base44 --help` (or see the [CLI reference](https://docs.base44.com/developers/references/cli/commands/introduction)) for the full command surface.

## Run Locally

Three commands, from the project root:

```bash
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # local backend + frontend together
```

Open the frontend URL that `base44 dev` prints (typically `http://localhost:5173`).

Notes:

- **Every fresh clone needs `base44 link`.** It writes `base44/.app.jsonc` (the app-id pointer), which is deliberately gitignored. Your app id is in the Builder URL (`app.base44.com/apps/<id>/...`); `base44 link --help` shows the non-interactive flags.
- **`base44 dev` runs the frontend for you** (via `site.serveCommand` in this repo's `base44/config.jsonc`) — never run `npm run dev` yourself: alone it serves a UI with no backend behind it (`[base44] Proxy not enabled`, every `/api` call fails), and alongside `base44 dev` the second Vite silently takes the next port and you end up looking at the wrong one.
- **The app must be published at least once for the UI to load under `base44 dev`.** The frontend boots by fetching app settings from the hosted app; before the first publish that fails and every page redirects to login. The local API works regardless.
- Entities, functions, and auth run locally — entity data is **in-memory only**, wiped when `base44 dev` restarts. Everything else (Core integrations, OAuth login) is forwarded to your deployed app. Full breakdown: [Local development overview](https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview).
- The Base44 SDK uses `VITE_BASE44_BACKEND_URL` when set; otherwise it uses the SDK's default Base44 API endpoint. Do not point this at the Express document server on port `5000`.

When the Base44 `TimetableClass` entity has no records, the timetable page displays clearly labeled demo entries from `client/src/data/timetable.json`. Add real class records in Base44 Builder to replace the demo schedule.

## Local Express Document Search

The Express-backed `/api/documents` endpoints support semantic search for uploaded PDF, DOCX, and TXT files up to 12 MB. They extract text, OCR text in raster images embedded in DOCX files, store per-user document metadata and passage embeddings in MongoDB, and store original files under `server/uploads/documents/`. Scanned PDFs without a text layer are not searchable because OCR is not included. Older uploads can be updated with the **Re-index** action on the Documents page.

Uploaded-document sources in chat open in the browser: PDFs use the browser's PDF viewer, TXT files display as text, and DOCX files display formatted text and embedded images with a link to download the original. File access is authenticated and limited to the document owner.

Set a valid `NVIDIA_API_KEY` in the project-root `.env` file to use NVIDIA NIM for chat. `NVIDIA_MODEL` is optional and defaults to `nvidia/nemotron-3.5-lightning-30b-a3b`. When both NVIDIA and OpenRouter chat keys are configured, NVIDIA takes priority.

NVIDIA chat requests disable Nemotron's internal thinking mode and allow up to 2,048 output tokens so the reasoning trace does not consume the answer budget. If NIM still returns no answer, check the server log for the request ID, finish reason, and token usage; these diagnostics do not include the API key or prompt.

Document indexing and semantic search use NVIDIA NIM embeddings whenever `NVIDIA_API_KEY` is configured (`NVIDIA_EMBEDDING_MODEL` defaults to `nvidia/nemotron-3.5-embed-1b`). OpenRouter embeddings remain the fallback when no NVIDIA key is configured (`OPENROUTER_EMBEDDING_MODEL` defaults to `openai/text-embedding-3-small`). Documents record their embedding provider and model so searches use compatible vectors. Documents indexed before this metadata was added continue to use OpenRouter and require `OPENROUTER_API_KEY`. Never commit `.env` or paste API keys into chat. Restart the Express server after changing credentials. Files and vectors belong to the local Express/MongoDB path; they are separate from Base44's in-memory local entities.

## Deploy With Public Login

GitHub Pages only hosts the static frontend; it cannot run the Express API required by login, chat, and documents. This is why logging in at the GitHub Pages URL returns an invalid response.

To deploy the frontend and API together on Render:

1. Create a Render Blueprint from this repository and use the root `render.yaml`.
2. Provide `MONGODB_URI` and the Base44 `VITE_BASE44_*` values when prompted. `NVIDIA_API_KEY` is needed for AI chat but not for login. Keep credentials in Render's environment settings, not in the repository.
3. Ensure the MongoDB deployment allows connections from the Render service.
4. Open the Render service URL. The GitHub Pages URL remains static and will not provide login.

The Render service serves the built frontend and API from the same origin, so the existing session cookie works without cross-site cookie settings. Uploaded files are stored on the service filesystem; configure persistent storage before relying on uploaded documents across redeploys.

## Frontend Only, Hosted Backend

To work on just the frontend against your app's live hosted backend:

```bash
base44 dev --remote
```

⚠️ In this mode writes go to your app's **production data** — plain `base44 dev` keeps everything local.

## Publish Your Changes

After pushing your changes to git, open the Base44 dashboard and publish the app:

```bash
base44 dashboard open
```

This repo syncs to Base44 through git, so publish from the dashboard rather than `base44 deploy` — a CLI deploy ships your local tree directly, bypassing the sync, and the deployed state silently diverges from the repo.

## Docs & Support

GitHub integration: [https://docs.base44.com/developers/app-code/local-development/github](https://docs.base44.com/developers/app-code/local-development/github)

Local development: [https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview](https://docs.base44.com/developers/backend/overview/local-dev/local-development-overview)

Support: [https://app.base44.com/support](https://app.base44.com/support)
