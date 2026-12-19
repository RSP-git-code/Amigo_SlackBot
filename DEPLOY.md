# Deploying Amigo so other people can test it

Amigo is a Slack bot that connects out to Slack (Socket Mode), so it needs **no public URL and no open ports**. "Deploying" just means running it on a machine that stays on.

## How testers will use it

The simplest way is to let testers into the workspace where Amigo is already installed:

1. Slack workspace menu, then **Invite people**, then **Copy invite link**. Share the link (and the feedback form) with testers.
2. Testers open **Apps, Amigo** in the sidebar, send a DM (`help` lists the commands), and open the **Home** tab.

Each Slack workspace needs its own install of the app. A tester who wants it in a *different* workspace must install it there from `manifest.json` with their own tokens (see the README), and that workspace's admin may need to approve it.

## What you need

- A machine that is always on: a small cloud VM, a spare PC or a Raspberry Pi class device. About **4 GB RAM** if you also run the local model, much less without it.
- Docker (with Docker Compose), or Node.js 18+.
- The two Slack tokens (`SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`) in a `.env` file on that machine only.

## Option A: Docker Compose (bot + local model), recommended

```bash
git clone https://github.com/RSP-git-code/Amigo_SlackBot.git
cd Amigo_SlackBot
cp .env.example .env        # then edit .env and paste your two Slack tokens
docker compose up -d --build
```

The first start downloads the `llama3.2:3b` model (about 2 GB) and creates the `amigo` model. Watch it with:

```bash
docker compose logs -f amigo          # look for "Amigo is running" and "[ollama] warmed up"
docker compose logs ollama-init       # model download progress
```

The compose file sets the shared-deployment defaults for you: voice off, full-screen page off (it only opens on the machine running Amigo), and a daily reminder cap of 10. English replies take a few seconds on a CPU-only machine.

Update after a change: `git pull && docker compose up -d --build`. Stop: `docker compose down` (your data volume is kept).

## Option B: bot only (a very small machine)

Without the model, English chat falls back to short friendly template replies, and all other features work normally.

```bash
docker build -t amigo .
docker run -d --name amigo --restart unless-stopped --env-file .env \
  -e AMIGO_VOICE=false -e AMIGO_BREATHER_PAGE=false -e AMIGO_BREATHER_AUTOOPEN=false -e AMIGO_DAILY_CAP=10 \
  -v amigo-data:/app/data amigo
```

## Option C: no Docker (Node and pm2)

```bash
npm install --omit=dev
npm install -g pm2
AMIGO_VOICE=false AMIGO_BREATHER_PAGE=false AMIGO_BREATHER_AUTOOPEN=false AMIGO_DAILY_CAP=10 pm2 start src/app.js --name amigo
pm2 save && pm2 startup       # restart after reboots
```

Install Ollama separately if you want model chat (`ollama pull llama3.2:3b`, then `ollama create amigo -f Modelfile`).

## Settings that matter for a shared deployment

These environment variables override `config.json`:

| Variable | Use |
| --- | --- |
| `AMIGO_VOICE=false` | Voice is heavy and experimental; keep it off on a server. |
| `AMIGO_BREATHER_PAGE=false` | The full-screen page lives on the machine running Amigo, remote testers cannot open it. They still get the Slack pop-up and the GIF. |
| `AMIGO_BREATHER_AUTOOPEN=false` | Never try to open a browser on the server. |
| `AMIGO_DAILY_CAP=10` | Reminders per person per day. |
| `AMIGO_DATA_DIR=/app/data` | Where the small per-user settings file is kept (a Docker volume). |

## Safety and privacy checklist

- Never commit `.env`. Use a **new** token for the hosted bot, and rotate it if it is ever exposed.
- Tell testers what Amigo is: an experimental AI friend, **not a therapist**. Distress detection is phrase-based and can miss wording. The care message points to Tele-MANAS (14416) in India.
- Amigo reads only DMs sent to it, and it keeps a small JSON file (nickname, language, reminder counts). Workspace owners and admins may still be able to see DMs under Slack's own rules. Testers can send `forget` to clear what Amigo keeps.
- This is a prototype: one process, one JSON file, a server clock for reminders. It suits a small group of testers, not a company-wide rollout.
- Listing the app publicly in the Slack Marketplace is a different process (Slack review, HTTP events instead of Socket Mode) and is not covered here.
