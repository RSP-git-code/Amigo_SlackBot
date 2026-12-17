# Amigo: a "Work Friend" Slack Bot (Wysa Problem 2 Plan)

> "Amigo means friend, and that's the bar I set for it."

We'll build this **one phase at a time**. Each phase ends with something that works and can be tested.
Don't move on until that phase's "Done when" checklist passes.

---

## ⚡ FAST TRACK (≈ 3–4 days): what we're actually building

The JD values "clear thinking and something that actually runs" over polish. So:

| # | Build | Phase | Slack surface |
|---|---|---|---|
| 1 | Slack workspace and Amigo app | 0 | |
| 2 | Amigo replies to DMs | 1 | DMs |
| 3 | Ollama brain with Amigo's personality, safety check and template fallback | 2b | DMs |
| 4 | `/amigo help`, plus the Home tab explaining Amigo and your settings | 3 | Slash command, App Home |
| 5 | `/amigo meeting 60` → break nudge after the meeting | 5 | Scheduled messages |
| 6 | **"Take a break" shortcut → modal** ("How long was your meeting?") → scheduled nudge | 5 | Shortcut, Modal |
| 7 | Demo video and one-page write-up | 8 | |

**Scopes:** `chat:write`, `im:history`, `commands`. Shortcuts and modals are covered by `commands`, so they need **no new permission**.

**Languages:** tested in English, Hindi and Hinglish (plus Marathi if I can check it). Every other language is *universal by design, best effort*. If a reply breaks, Amigo says: "Sorry, I'm still learning <language>! 😅 Can we chat in English for now?"

**Must work without Ollama:** if Ollama isn't running (as on a reviewer's machine), Amigo replies from templates. Mention this in the README.

**Moved to "what I'd do next" in the write-up:** voice clips, the "dost" nickname and memory, Monday check-ins, native-speaker review of more languages, fine-tuning.

---

## How Slack works (the 2-minute version)

- **Workspace:** a company's Slack, like a WhatsApp for the whole office. Ours: *workfrienddemo*.
- **Channels:** group chats by team or topic (#general, #random).
- **DMs:** private 1-to-1 chats. Amigo lives mainly here.
- **Apps / bots:** programs inside Slack. They can send messages, reply, show forms (modals), post on a schedule, and have their own **Home tab** (like a profile or settings page).
- **Slash commands:** typing `/amigo ...` sends a command to our bot.
- **Scopes (permissions):** every ability the bot has needs a permission. Wysa wants as few as possible, so each feature below lists the scopes it costs.
- **Socket Mode:** lets the bot run from your laptop with no server needed.

### What Slack bots *can't* do (affects our design)
- **They can't join huddles or voice calls.** Slack doesn't allow bots in live audio. So "voice" means **voice clips** sent in DMs (see Phase 6).
- **They can't see your calendar.** Slack doesn't know when your meetings are unless we connect Google Calendar, which is a big extra permission. So for breaks after meetings, the user tells Amigo (see Phase 5).
- **Each user can't see a different bot name.** The app name is the same for everyone. Personalization happens **inside messages** (see Phase 4).

---

## The idea (keep this in mind every phase)

A work friend **notices you, listens, speaks your language, respects boundaries, and nudges you to take care of yourself**. It's not a productivity tool.

**Core principles**
1. **Opt-in.** Amigo never messages first unless you asked it to.
2. **Low noise.** Few, well-timed messages.
3. **Minimal permissions.** The core uses only 3 scopes; extras are optional and explained.
4. **Mirror the tone, not the words.** Friendly, but always workplace-appropriate.
5. **No external AI APIs.** No Gemini, GPT or Claude. Everything runs locally, so there are no 503 errors, no rate limits, no cost, and messages never leave the workspace.

---

## How Amigo "thinks" (no LLM API)

Amigo uses a small **local pipeline** instead of a chatbot API:

```
User message
   → 1. Language detection   (lingua: offline library)
   → 2. Safety check          (keyword list for distress → care response)
   → 3. Mood / intent         (my own small classifier: scikit-learn)
   → 4. Pick a reply          (hand-written templates per mood × language)
   → 5. Personalize           (insert nickname, user's name, remembered things)
   → Reply
```

- **Intents/moods:** greeting, stressed, tired, happy/win, bored, venting, thanks, bye, other
- **Classifier:** TF-IDF + Logistic Regression trained on ~300–500 example messages I write (English + Hinglish). Fast, explainable, and it runs on a laptop.
- **Templates:** 3–5 replies per intent per language, picked at random so Amigo doesn't repeat itself
- **Languages (v1):** English, Hindi, Hinglish. More are easy to add by writing templates.
- **Why not an LLM:** reliability, privacy and predictable, safe replies. For a wellbeing bot, controlled replies are a feature, not a limitation.

---

## Permissions (scopes) by feature

| Scope | Needed for | Phase | Required? |
|---|---|---|---|
| `chat:write` | Sending replies, check-ins and break reminders (incl. scheduled ones) | 1 | ✅ Core |
| `im:history` | Reading messages users send **to Amigo in DMs** (not channels) | 1 | ✅ Core |
| `commands` | The `/amigo` slash command | 3 | ✅ Core |
| `files:read` | Downloading voice clips users send Amigo | 6 | ⚪ Optional (voice) |
| `files:write` | Sending a spoken reply back as audio | 6 | ⚪ Optional (voice reply) |

**Deliberately NOT requested:** `channels:history` (reading channels), `users:read` (profiles, time zones, admin status), `users.profile:read` (status like "In a meeting"), and calendar access.
Instead, **the user tells Amigo** what it needs to know. That choice goes in the write-up.

---

## Phase 0: Setup (≈ 1–2 hours) ← **YOU ARE HERE**
**Goal:** a Slack workspace and an empty app.

- [ ] Sign up at slack.com/get-started and create the workspace **workfrienddemo**
- [ ] Invite your spare email as a second test user
- [ ] api.slack.com/apps: Create New App, From scratch, name it **Amigo**
- [ ] Turn on **Socket Mode** and create an app-level token (`connections:write`)
- [ ] Install Python 3.10+ and run `pip install slack_bolt`
- [ ] Create a GitHub repo **amigo-bot**

**Done when:** Amigo shows up in your workspace and you have both tokens saved.

---

## Phase 1: Hello Amigo (≈ half a day)
**Goal:** DM the bot and it replies.

- [ ] Add scopes `chat:write` and `im:history`
- [ ] Subscribe to the bot event `message.im`
- [ ] App Home: enable the **Messages tab** and allow users to message the app
- [ ] Reinstall the app and copy `SLACK_BOT_TOKEN` and `SLACK_APP_TOKEN`
- [ ] Minimal `app.py` replies "Hey! 👋" to any DM
- [ ] Ignore the bot's own messages (no loops)

**Done when:** you DM Amigo, it replies once, and it never replies to itself.

---

## Phase 2: Personality and language (≈ 1 day)
**Goal:** Amigo feels like a friend and talks in *your* language.

**Personality (no API)**
- [ ] `pip install scikit-learn lingua-language-detector`
- [ ] Write a training set `intents.csv` with ~300–500 example messages labelled by intent (English + Hinglish)
- [ ] Train a TF-IDF + Logistic Regression classifier and save it with `joblib`
- [ ] Check accuracy on a held-out test set (aim for 80%+) and look at the mistakes
- [ ] If confidence is low, use a safe "other" reply: "Tell me more? I'm listening 🙂"
- [ ] Write `replies.json`: 3–5 short, warm replies per intent per language (at most one question, no lecturing)

**Language**
- [ ] **Mirror the user's language:** detect it with `lingua` (offline) and reply from that language's templates
- [ ] Hinglish isn't a "real" language to detectors, so use a simple rule: Latin script + common Hindi words ("yaar," "kya," "hai," "bohot") counts as Hinglish
- [ ] **Workspace language policy:** a setting in `config.json`, chosen by whoever installs Amigo:
  - `"language_policy": "any"`: reply in the user's language (default)
  - `"language_policy": "english_only"`: always reply in English, for workplaces with a language rule
- [ ] **Appropriate-slang rules,** built into the templates themselves (every reply is hand-written, so nothing inappropriate can slip out):
  - Light, common slang is okay ("yaar," "no worries," "let's go 🙌")
  - Never swear, flirt, or joke about religion, politics, caste, gender or regions
  - If the user swears, Amigo stays calm and kind (an intent like "frustrated")
  - Unsupported language → simple, friendly English
- [ ] Test 15–20 messages: stressed, happy, Hinglish, Hindi, swearing (Amigo stays calm), English-only mode

**Done when:** Amigo replies in the user's language, respects `english_only` mode, and stays workplace-appropriate.

---

## Phase 2b: Amigo's brain in Ollama (≈ 2–3 hours)
**Goal:** natural, varied replies from a local model. No external API, no cost, no 503 errors.

- [ ] Install Ollama (ollama.com)
- [ ] Pull a small model with Hindi support: `ollama pull llama3.2:3b` (16 GB RAM) or `llama3.2:1b` (8 GB RAM)
- [ ] Write a `Modelfile`:
  - `FROM llama3.2:3b`
  - `SYSTEM`: Amigo's personality: warm work friend, 1–3 sentences, at most one question, reply in the user's language, light slang only, never swear, flirt or joke about religion, politics, caste, gender or regions; if someone is in distress, respond with care and point them to trusted people or professional help
  - `PARAMETER temperature 0.7`, plus a short max length
- [ ] `ollama create amigo -f Modelfile`, then test with `ollama run amigo`
- [ ] Bot calls `http://localhost:11434/api/chat` (runs on your own laptop)
- [ ] Test 20 messages: English, Hindi, Hinglish, stressed, happy, swearing; tune the SYSTEM prompt

**Safety net (keep the Phase 2 pipeline)**
- [ ] Distress check runs **before** the model, so a crisis always gets the care response
- [ ] If the model takes more than ~5s, or the reply is empty, too long or fails a bad-word filter, use the template reply instead
- [ ] Language policy (`english_only`) is still enforced

**Done when:** `ollama run amigo` replies in Amigo's voice, and the bot falls back to templates if Ollama is off.

**Write-up point:** "Amigo runs on a local open model through Ollama: no vendor lock-in, no per-message cost, and messages never leave the machine. Templates remain a safety net."

### Optional (only if time is left at the end): fine-tune
- 300–500 example chats in Amigo's voice, LoRA with Unsloth on free Google Colab, export to GGUF, then `FROM ./amigo.gguf` in the Modelfile

---

## Phase 3: Home and control (≈ half a day)
**Goal:** users understand Amigo and control it.

- [ ] Enable the **Home tab** and subscribe to `app_home_opened`
- [ ] Home view shows who Amigo is, what it does, and *your* current settings
- [ ] Add scope `commands` and create the slash command `/amigo`
- [ ] Commands:
  - `/amigo help`: list all commands
  - `/amigo checkin on|off`: Monday check-in
  - `/amigo breaks on|off`: break reminders (Phase 5)
- [ ] Save per-user settings in `users.json`
- [ ] The Home tab updates right after any command

**Done when:** each command changes a setting and the Home tab shows it.

---

## Phase 4: Personalization (≈ 1 day)
**Goal:** Amigo adapts to *you*, because you told it to and not because it guessed.

- [ ] **Nickname:** `/amigo call yourself dost` makes Amigo refer to itself as "dost" in your messages ("Your dost is here! ☕"). `/amigo call yourself amigo` resets it.
  - The Home tab shows "Amigo (aka Dost)"
- [ ] **Preferred language:** `/amigo language hindi` makes Amigo reply in that language even if you type in English (unless the workspace is `english_only`)
- [ ] **What to call you:** `/amigo call me Riya`, a name the user chooses (no `users:read` needed)
- [ ] **Small things to remember (opt-in):** `/amigo remember I have a demo on Friday` → Amigo says "Good luck with your demo today!" on Friday
  - `/amigo forget` clears everything (privacy)
- [ ] Never assume language or nickname from someone's name or location

**Done when:** two test users get noticeably different, personal replies, all based on what they told Amigo.

---

## Phase 5: Check-ins and break reminders (≈ 1 day)
**Goal:** Amigo looks after you, gently.

**Monday check-in (opt-in)**
- [ ] Monday 10am DM: "New week! What's one thing you're looking forward to?"
- [ ] Sent once per week, only to opted-in users

**Breaks after tiring meetings**
Slack can't see your calendar, so the user tells Amigo:
- [ ] `/amigo meeting 60` → "Got it, I'll nudge you for a break in 60 minutes." Then: "Long meeting done! 🧘 Stretch, grab water, look away from the screen for 2 minutes."
- [ ] `/amigo break 30` → a simple break reminder in 30 minutes
- [ ] **Message shortcut "Remind me to take a break"**: one click from any message
- [ ] **Optional regular breaks** (`/amigo breaks on`): a nudge every 2 hours during work hours (10am–6pm), at most 3 a day
- [ ] Use `chat.scheduleMessage` (already covered by `chat:write`, no new scope)
- [ ] Every reminder includes a tiny suggestion (stretch, water, eyes, a short walk) and is never pushy

**Done when:** break nudges arrive at the right time, only for users who asked, and never more than the daily limit.

---

## Phase 6: Voice clips (≈ 1 day, stretch goal)
**Goal:** talk to Amigo out loud.

Bots can't join huddles, so voice works through **voice clips** in DMs:
- [ ] User records a voice clip in their DM with Amigo (Slack's mic button)
- [ ] Amigo downloads the audio (`files:read`) and turns it into text **locally** with **Whisper** (`pip install openai-whisper`; runs offline on your laptop, with the `base` or `small` model; understands Hindi and English) or **Vosk** (lighter, also offline)
- [ ] The text goes through the same pipeline as a typed message
- [ ] Amigo replies in text, in the user's language
- [ ] *(Optional)* Amigo replies with a short audio clip using **offline** text-to-speech (`pyttsx3`) (`files:write`)
- [ ] Voice is **off by default**. A workspace setting `"voice": true` turns it on, so the extra scopes are only requested if wanted.

**Done when:** you send a voice clip in Hindi or English and Amigo understands and replies.

**Write-up point:** voice needs 1–2 extra scopes, so it's an optional add-on and not part of the core.

---

## Phase 7: Care and testing (≈ half a day)
**Goal:** Amigo is safe and dependable.

- [ ] If someone sounds very distressed, Amigo responds with care and encourages reaching out to someone trusted or to professional help
- [ ] Test with two users at once
- [ ] Edge cases: empty, very long or emoji-only messages; low classifier confidence; unsupported language; bad command
- [ ] Unplug the internet (except Slack) and confirm Amigo's brain still works
- [ ] Rate limits: no user gets more than the daily cap of proactive messages
- [ ] Final scope check: core = `chat:write`, `im:history`, `commands`; voice adds `files:read` (+ `files:write`)

**Done when:** everything passes and nothing crashes.

---

## Phase 8: Submission (≈ 1 day)
**Goal:** a clear, honest application.

- [ ] Clean up the repo and add a README (setup, env vars, config, scopes)
- [ ] Record a 3-minute demo:
  1. Chatting with Amigo in English, then Hinglish
  2. `english_only` mode
  3. Nickname "dost" and "remember my demo"
  4. `/amigo meeting 1` leading to a break reminder
  5. A voice clip (if built)
  6. The Home tab with settings
- [ ] **One-page write-up:**
  1. My definition of a "work friend"
  2. What I built and which Slack surfaces it uses (DMs, App Home, slash command, shortcut, scheduled messages)
  3. Key decisions: opt-in only, "the user tells Amigo" instead of reading profiles or calendars, language policy, mirror the tone and not the words
  4. Every permission and the reason for it (core vs optional)
  5. Assumptions
  6. What I'd do next with more time
- [ ] **AI-use note:** where AI helped, and what I checked, changed or rejected
- [ ] Submit via Wysa's Google Form (opened from wysa.io/careers) with my CV

**Done when:** the form is submitted. 🎉

---

## Assumptions (for the write-up)
- Single workspace, small team
- Times use the server's clock, not each user's time zone
- Settings stored in JSON files (fine for a prototype)
- Language policy is set by whoever installs Amigo (no admin detection, to avoid `users:read`)
- Amigo is not a therapist; it supports people and points them to real help

## Later (if time allows)
- Learn from feedback: 👍/👎 reactions on replies to improve the classifier
- Optional Google Calendar connection for automatic post-meeting breaks (big permission, so the user opts in)
- Per-user time zones (needs `users:read`)
- Festival and holiday greetings the user switches on
- Deploy to Render or Railway, with a database for storage
- Measure whether Amigo helps or annoys (opt-out rate, replies to check-ins)
