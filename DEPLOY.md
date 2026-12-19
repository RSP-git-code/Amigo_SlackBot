# Deploying Amigo so anyone can try it

Goal: a public page with an **Add to Slack** button. Anyone with a Slack workspace clicks it, approves Amigo, and gets it in their own workspace, with a feedback link on the page, in the welcome DM and on Amigo's Home tab. This works like an app install page, not like a store listing: Slack does not allow Socket Mode apps in the Slack Marketplace ([Slack docs](https://docs.slack.dev/app-management/distribution/)), but they can be distributed to other workspaces through OAuth.

Amigo connects out to Slack (Socket Mode), so Slack needs no public URL for events. The only public part is a small web page (install button, privacy, health check) served over HTTPS, which Slack's OAuth redirect requires.

## What you need

- An always-on machine with a public IP: a small cloud VM or a home server. About **4 GB RAM** if it also runs the local model.
- A domain or sub-domain (for example `amigo.example.com`) with its DNS pointed at that machine.
- Docker with Docker Compose.
- Your Google Form link for feedback.

## 1. Configure the Slack app (one time)

In [api.slack.com/apps](https://api.slack.com/apps), open your Amigo app:

1. **Basic Information**: copy the **Client ID** and **Client Secret** (and keep your **App-Level Token**, `connections:write`, as `SLACK_APP_TOKEN`).
2. **OAuth & Permissions, Redirect URLs**: add `https://YOUR_DOMAIN/slack/oauth_redirect`.
3. **Event Subscriptions**: make sure the bot events include `message.im`, `app_home_opened`, `app_uninstalled` and `tokens_revoked` (the repo's `manifest.json` has them). Socket Mode stays on.
4. **Manage Distribution**: tick the checklist, then **Activate Public Distribution**.

Scopes: the public install asks only for `chat:write`, `im:history`, `commands` and `reactions:write` (voice is off on a server, so the two file scopes are not requested).

## 2. Run it

```bash
git clone https://github.com/RSP-git-code/Amigo_SlackBot.git
cd Amigo_SlackBot
cp .env.example .env        # then fill in the values below
```

In `.env` (never commit this file):

```
SLACK_APP_TOKEN=xapp-...            # from step 1
SLACK_CLIENT_ID=...
SLACK_CLIENT_SECRET=...
SLACK_STATE_SECRET=<a long random string>      # for example: openssl rand -hex 32
AMIGO_DOMAIN=amigo.example.com
AMIGO_FEEDBACK_URL=https://forms.gle/your-form
```

Start the bot, the local model and HTTPS (Caddy gets the certificate automatically):

```bash
docker compose --profile public up -d --build
docker compose logs -f amigo      # look for "Amigo is running (Socket Mode, public install ..."
```

The first start downloads the `llama3.2:3b` model (about 2 GB). Check progress with `docker compose logs ollama-init`.

## 3. Check and share

1. Open `https://YOUR_DOMAIN` in a private window. You should see the Amigo page with **Add to Slack** and **Give feedback**.
2. Install it into a second, throwaway workspace to test the whole flow. You should get a welcome DM from Amigo.
3. Share the page link. Put it in the README (section 6.5).

Updating later: `git pull && docker compose --profile public up -d --build`. Stop: `docker compose --profile public down` (data volumes are kept).

## Other ways to run

- **One workspace only** (no OAuth): leave the `SLACK_CLIENT_*` values out and set `SLACK_BOT_TOKEN`. `docker compose up -d --build` runs the bot and the model with no public page.
- **Bot only, no model** (a very small machine): `docker build -t amigo .` then `docker run -d --restart unless-stopped --env-file .env -e AMIGO_VOICE=false -e AMIGO_BREATHER_PAGE=false -e AMIGO_BREATHER_AUTOOPEN=false -e AMIGO_DAILY_CAP=10 -v amigo-data:/app/data amigo`. English chat falls back to short template replies.
- **No Docker**: `npm install --omit=dev`, then `pm2 start src/app.js --name amigo` with the same environment variables.

## Settings for a shared deployment

These environment variables override `config.json`: `AMIGO_VOICE=false` (heavy and experimental, keep it off), `AMIGO_BREATHER_PAGE=false` and `AMIGO_BREATHER_AUTOOPEN=false` (the full-screen page lives on the machine running Amigo; users still get the Slack pop-up and the GIF), `AMIGO_DAILY_CAP=10` (reminders per person per day), `AMIGO_DATA_DIR` (where data is kept, a Docker volume here). Compose sets the first four for you.

## Before you share it publicly, read this

- **You become the operator.** Strangers will DM an AI friend about their work stress. Keep the privacy page truthful (it is served at `/privacy`) and do not log or read message text. Amigo logs only message lengths.
- **Not a therapist.** Distress detection is phrase based and will miss things. The care message points to India's Tele-MANAS (14416); people elsewhere need a local helpline, so add one before inviting people outside India.
- **Tokens are stored on your server.** Each workspace's bot token is kept in `installations.json` inside the data volume (file mode 600). Protect the machine, back up carefully, and keep `.env` out of git. If a workspace removes the app, its token is deleted automatically.
- **Capacity.** One process, one small CPU model and one JSON file suit a handful of testers. Several people chatting at once will queue behind the model (each English reply can take several seconds on CPU), so expect slowness and treat the daily cap as protection.
- **Rotate secrets** (client secret, app token) if they are ever exposed, and use new ones on the server rather than your laptop's.

## Hosted model instead of Ollama (small servers)

If the host has under 4 GB of RAM (for example a 512 MB Render Starter service), skip Ollama and point Amigo at a hosted chat model. Set all three in the host's environment (never in the repo):

```
AMIGO_LLM_URL=https://router.huggingface.co/v1/chat/completions
AMIGO_LLM_MODEL=<a chat model your Hugging Face account can use>
AMIGO_LLM_KEY=<your Hugging Face access token>
```

- Only normal chat goes to the model. Distress messages, commands, reminders and the other safety rules run inside the bot first and never reach it.
- If the provider is down, over its free limit or slow, Amigo falls back to its built-in replies.
- Messages that do reach the model leave your server. Say so on the privacy page. Free usage is limited, so check your provider's current limits.

## Free Hugging Face Space (single workspace, no card)

[hf-space/](hf-space/) is a Gradio Space that runs everything: it downloads Ollama and `llama3.2:3b`, builds the `amigo` model, downloads this repo's `main` branch and runs the bot in Socket Mode. Untested on a real Space, so watch the first build.

1. Push this repo to GitHub first (the Space downloads `main`). Fork it and set `AMIGO_REPO_TAR` if you use another repo.
2. On huggingface.co create a Space: SDK **Gradio**, **Blank**, free **CPU basic**, visibility as you like.
3. Upload the four files in `hf-space/` (`app.py`, `requirements.txt`, `packages.txt`, `README.md`) and `Modelfile` is not needed there (the app uses the repo's copy).
4. In the Space's **Settings → Variables and secrets** add the secrets `SLACK_BOT_TOKEN` and `SLACK_APP_TOKEN` (optional: `AMIGO_FEEDBACK_URL`).
5. Open the Space; the status box moves through downloading, model download and "bot running". The first start takes several minutes.

Limits: CPU-only replies take a few seconds; the disk is wiped on restart, so the model re-downloads and reminders and nicknames reset; the Space sleeps after a long quiet spell and a visit to its page wakes it. This installs into one workspace only (no public Add to Slack). Messages stay inside your Space and Slack.

**Cost guard:** hosted-model calls are limited per user (`AMIGO_LLM_USER_CAP`, default 30/day) and overall (`AMIGO_LLM_DAILY_CAP`, default 200/day); past a limit Amigo uses its built-in replies. Counters live in memory, so a restart resets them. Don't add a payment method to the provider account unless you also set a hard spending limit there.
