# Amigo : A Work Friend on Slack

> A multilingual, privacy-conscious, opt-in Slack companion that listens, supports and encourages healthier work breaks without becoming another productivity tool.

## 1. Introduction

Workplace communication tools are designed primarily for collaboration and productivity. Amigo explores a different idea: a work friend within Slack that can acknowledge everyday emotions, help users prepare for stressful meetings and encourage them to take a moment away from work.

Rather than monitoring employees or initiating unsolicited conversations, Amigo responds when invited. It combines local AI, deterministic safety rules and multilingual response templates to make interactions supportive, low-noise and predictable.

## 2. Overview

Amigo runs on a laptop using Slack Socket Mode and interacts through direct messages, App Home, `/amigo`, shortcuts, modals and scheduled messages.

### Key features

| Feature | Description | Example |
| --- | --- | --- |
| Multilingual chat | English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali and Gujarati; other text languages are experimental. | Send a message in your preferred language. |
| Break reminders | Schedule an opt-in reminder with an optional Google Calendar link. | `break 30` |
| Meeting reminders | Schedule a nudge after a meeting. | `meeting 60` |
| Prep buddy | Pre-meeting heads-up, calming exercise and post-meeting check-in. | `I have a board meeting at 3pm` |
| Vent mode | Listen with brief acknowledgements and reactions, without advice or model use. | `vent` / `done` |
| Kindness nudges | Remind yourself to appreciate a coworker, without the bot contacting them. | `remind me to thank Priya tomorrow 10am` |
| Contextual reactions | Acknowledge messages with mood- and context-sensitive emojis. | Send a positive or everyday message. |
| Off-desk corner | Box breathing, quiet timers and optional coffee-break animation. | `breathe`, `timer 5`, `latte` |
| Cheer me up | A clean joke plus a short motivation that fits your situation (presentation, interview, deadline, tired, low day, meeting). Rule-based, no model. | `cheer me up, presentation today`, `joke` |
| Experimental voice | Local transcription in English or Hindi and spoken replies in English. | Send a voice clip. |
| Personalisation and controls | Rename Amigo, change language, stop reminders and manage preferences. | `call yourself dost`, `cancel`, `clear`, `forget`, `voice off` |

### How to use Amigo and its commands

**Where to type.** Open Amigo in Slack and send a direct message (DM). Every command below works as a plain DM, for example `break 30`. Most also work with the slash command `/amigo`, for example `/amigo break 30`, from any channel or DM; Amigo answers privately (only you see it). There is only one slash command, `/amigo`. There is **no separate `/vent`**: type `vent`.

Commands are forgiving: small typos (`brk 30`, `lang hindi`), number words (`break in one hour`) and times in several languages are understood. Send `help` for the list inside Slack.

| What you want | Type this | What happens |
| --- | --- | --- |
| See all commands | `help` or `/amigo help` | Amigo lists everything below. |
| Chat | Just write, in any supported language | Local model for English, hand-written replies for Hindi, Hinglish, Marathi, Tamil, Telugu, Kannada, Bengali and Gujarati. |
| Break reminder | `break 30`, `break in 30 min`, `remind me for a break in 30 min` | Schedules a reminder that asks if you want to step away. Buttons: **Yes**, **Not now**, **Postpone 15 min**. |
| Reminder after a meeting | `meeting 60` | Nudges you after a long meeting; asks "Take a 5-minute breather?". |
| Prepare for an event | `prep board meeting at 3pm` or just "I have a presentation at 3pm" | Heads-up before, a calm-down moment, a check-in after, and a Google Calendar link. |
| Reminder for yourself | `remind me to send the report at 5pm` | A reminder sent only to you. |
| Kindness nudge | `remind me to thank Priya tomorrow 10am` | A reminder to you to appreciate someone. Amigo never messages Priya. |
| **Vent** | `vent` (or "I need to vent", `/amigo vent`) | Amigo mostly listens: reactions and short "I hear you" lines, no advice, nothing saved. Type `done` to end it (it also ends after 30 quiet minutes). |
| Breathing exercise | `breathe` (also `relax`, `calm`) | One message that edits itself every 4 seconds: 4 rounds of box breathing. |
| Cheer me up | `cheer me up`, `joke`, `motivate me`, or "cheer me up, I have an interview" | One clean joke and a motivation that fits the situation you mention. Never used when a message sounds like distress. |
| Quiet timer | `timer 5` | Pings you when the minutes are up. |
| Coffee break on request | `latte` | The coffee-maker animation in chat. Offered, never forced. |
| Stop or move a break | `esc`, `postpone 45`, `snooze 1 hour` | Stops a break midway, reschedules it later and gives a fresh calendar link. |
| Voice (experimental) | `voice on` / `voice off`, then send a voice clip | English or Hindi in, English spoken reply. |
| Rename Amigo | `call yourself dost` | Amigo uses the nickname for you only. |
| Change language | `language kannada` (also hindi, marathi, tamil, telugu, kanglish, bengali, gujarati, english, hinglish, `auto`) | Replies stay in that language until you set `auto`. |
| Remove reminders | `cancel` | Cancels all your pending reminders. |
| Clean chat | `clear` | Deletes Amigo's messages in this chat and resets the conversation. |
| Forget me | `/amigo forget` | Clears nickname, language and conversation memory. |

**Without typing.** The **App Home** tab has buttons for *Breathe*, *Latte break* and a voice on/off toggle, and the **Take a break** shortcut opens the break window. Break reminders carry their own buttons (Yes, Not now, Postpone, Esc), so you rarely need to type anything.

**Examples in other languages.** `5 நிமிஷம் break` style times work in Tamil, Hindi, Marathi, Telugu, Bengali, Gujarati and Kannada (`5 ನಿಮಿಷ ಬ್ರೇಕ್ ನೆನಪಿಸಿ`, `1 gante break nenapisi`).

### Design principles

- **Opt-in by default:** Reminders and break experiences follow a user request. No unsolicited outreach or workplace monitoring.
- **Safety first:** Distress and inappropriate requests are handled before ordinary model generation.
- **Local AI:** Model inference and voice processing take place on the machine running Amigo, without an external AI inference API.
- **Minimal permissions:** No channel history, user profile access or direct calendar access. Amigo does not message coworkers for the user.
- **Low distraction:** No games; break experiences encourage users to step away from the screen.

## 3. Methodology

### 3.1 Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Application runtime | Node.js / JavaScript | Bot logic, feature handling and local services. |
| Slack integration | Slack Bolt, Socket Mode, Slack APIs | DMs, App Home, slash commands, shortcuts, modals, reactions and scheduled messages. |
| Local language model | Ollama | English conversational responses without a cloud LLM API. |
| Safety and routing | Keyword matching, rule-based guardrails and templates | Distress handling, intent routing, multilingual responses and safe fallback behaviour. |
| Speech-to-text | Whisper | Local transcription of English and Hindi voice clips. |
| Text-to-speech | Kokoro | Local English spoken responses. |
| Audio processing | `ffmpeg-static` | Audio processing for the experimental voice feature. |
| Browser experience | HTML / CSS, local Node.js web service | Full-screen animated coffee break and countdown. |
| Chat animation | JavaScript asset-generation script, GIF/PNG | Locally generated coffee-maker animation and supporting image assets. |
| Configuration | JSON, environment variables | Preferences, feature toggles, limits and Slack credentials. |
| Testing | `npm test`, manual Slack testing, browser previews | Validate safety, response handling, UI behaviour and feature flows. |
| Development assistance | Claude Code | AI-assisted implementation, testing and iterative refinement. |

### 3.2 Hybrid AI and rule-based approach

Amigo does not send every message to the language model. The application prioritises safety and predictable behaviour:

1. Check for distress expressions and return a fixed care response with an appropriate configured helpline, bypassing the model.
2. Apply guardrails for inappropriate requests and other restricted interactions.
3. Identify feature commands, natural-language reminder requests and interaction modes such as venting.
4. Use hand-written templates for supported non-English languages and a local Ollama model for general English conversation.
5. Validate generated responses and fall back to templates if the model is unavailable, slow, empty, too verbose or produces disallowed output.
6. Respond through the relevant Slack interface.

This approach also allows Amigo to operate without Ollama. Hindi and other supported Indian languages use templates because the small local model's Hindi performance was weak and slow on CPU during development.

### 3.3 User experience and visual iteration

The off-desk experience evolved from a mascot and coffee-jar concept into a more consistent drip coffee-maker design. The full-screen CSS animation and chat GIF use a dark midnight-blue background, warm amber lighting, a filling mug, rising steam and sparkles. The browser version includes a five-minute countdown and can be dismissed using Esc or any key.

The break is always offered rather than forced. Users may accept, postpone or skip it, and can access it from App Home or with `latte`. The Slack modal currently retains its earlier latte-pour text frames as a fallback.

For more detail on the design decisions and development iterations, see [WRITEUP.md](WRITEUP.md).

## 4. Architecture

A simplified view in five phases. Whatever the message, the safety checks run before the language model is ever called.

```mermaid
flowchart TD
    A["1. Slack<br/>DM, App Home, /amigo, buttons"] --> B["2. Listen<br/>Node.js + Bolt (Socket Mode)<br/>voice clip becomes text (Whisper)"]
    B --> C["3. Safety first<br/>distress check, then guardrails<br/>(fixed replies, model never runs)"]
    C --> D["4. Decide<br/>command, reminder, vent, cheer<br/>or chat"]
    D --> E["5. Reply<br/>template or local Ollama,<br/>output check, back to Slack"]
```

| Phase | What happens | Where in the code |
| --- | --- | --- |
| 1. Slack | The user sends a DM, taps a button, opens App Home or uses `/amigo`. | `src/app.js` |
| 2. Listen | Bolt receives the event over Socket Mode. Voice clips are turned into text locally (Whisper). | `src/app.js`, `src/voice.js` |
| 3. Safety first | Distress wording returns a fixed care message with the helpline. Injection, offensive and medical/legal/money requests get a fixed safe reply. The model is never called for these. | `src/brain.js` |
| 4. Decide | The message is matched to a command (`break`, `vent`, `cheer`, ...), a reminder, or normal chat. Language is detected (script, or English-letter Hindi/Kannada). | `src/commands.js`, `src/indic.js`, `src/remind.js`, `src/vent.js`, `src/cheer.js` |
| 5. Reply | Non-English and fixed cases use hand-written templates. English chat uses local Ollama, and its reply is checked (empty, too long or unsafe replies fall back to a template). The answer goes back to Slack, with an emoji reaction and, for breaks, scheduled messages, the coffee-maker page and the chat GIF. Optional voice reply uses Kokoro. | `src/brain.js`, `src/reactions.js`, `src/relax.js`, `src/breather.js`, `src/web.js` |

Settings (`config.json`) and the small per-user store (`data/users.json`: nickname, language, reminder count) are read throughout, not in a single phase.

### Key components

| Component | Responsibility |
| --- | --- |
| Slack interface | Receives interactions and delivers responses, reactions, modals and reminders. |
| Safety and routing layer | Applies distress checks and guardrails before model generation; selects feature logic or templates. |
| Local intelligence layer | Ollama handles eligible English chat; Whisper and Kokoro support optional voice. |
| Feature layer | Manages reminders, prep buddy, vent mode, cheer me up, timers and user controls. |
| Local web and animation layer | Serves the coffee-break browser page and generates the matching chat animation. |
| Configuration and settings | Controls language policy, model timeouts, reply length, reminder caps and optional features. |

Known implementation files include `src/app.js`, `src/web.js`, `src/breather.js`, `scripts/make-latte-gif.js`, `assets/latte.gif`, `manifest.json` and `config.json`.

## 5. Results and Demo

### 5.1 Prototype results

The working prototype supports multiple Slack surfaces, multilingual text interactions, local English model inference with fallback, opt-in reminders, meeting preparation, a coffee-break experience and experimental voice.

| Evaluation area | Recorded outcome |
| --- | --- |
| Safety testing | Approximately 100 guardrail cases reported in the project write-up, with additional cases added after probing for missed distress wording. |
| Automated tests | Development log reports passing `npm test` runs following the browser and GIF redesigns. |
| Manual testing | Slack surfaces exercised manually; browser previews used to check animation and timer readability. |
| Animation optimisation | GIF reduced from approximately 2.8 MB to 1.5 MB (~46% smaller), with a 540 × 540 resolution. |
| Local voice | English/Hindi input and English speech output; spoken replies take approximately 10–30 seconds on laptop CPU. |

**Automated test output** (`npm test`, all groups passing, including the Kannada tests):

<img src="docs/images/npm-test-1.png" width="700" alt="npm test output: brain, indic, kannada and command parser tests passed">

<img src="docs/images/npm-test-2.png" width="700" alt="npm test output: guardrail, reaction, remind and vent, relax and breather page tests passed">

The `[ollama] reply rejected by safety/length filter` lines are expected: some tests feed Amigo deliberately unsafe or over-long model replies to confirm the output filter rejects them and falls back to a template. The `localhost:0` line is the web test starting a temporary server on a random port.

These are prototype-level observations and development-reported test outcomes, not an independently reproduced benchmark or employee wellbeing study.

### 5.2 Outputs



#### App Home and feature controls

The Home tab explains what Amigo does and how it treats the user, with one-tap buttons for Breathe and Latte break, and the voice on/off toggle.

<img src="docs/images/slack-app-home.png" width="760" alt="Amigo App Home tab with feature buttons and voice toggle">

#### Multilingual conversation and reactions

Marathi and Spanish messages, each answered in the same language, with reactions on the user's message.

<img src="docs/images/slack-marathi.png" width="760" alt="Marathi message and reply with a reaction">

<img src="docs/images/slack-spanish.png" width="760" alt="Spanish message answered in Spanish">

#### Break reminders

A Japanese request for a break in 1 minute, with a Google Calendar link.

<img src="docs/images/slack-break-reminder.png" width="760" alt="Japanese request for a 1-minute break reminder with a calendar link">

#### Prep buddy

A Chinese "meeting at 3pm" message: heads-up, calm-down moment and check-in are scheduled, with a Google Calendar link.

<img src="docs/images/slack-prep-buddy.png" width="760" alt="Chinese meeting message and the prep schedule with Google Calendar link">

#### Full-screen coffee-maker breather

The browser page: coffee brews into a mug, then "You've earned it" with a five-minute countdown. Esc or any key closes it.

<img src="docs/images/breather-page-brewing.png" width="760" alt="Coffee maker brewing into a mug on a dark blue page">

<img src="docs/images/breather-page-done.png" width="760" alt="Finished coffee with the You have earned it title and countdown">

#### Chat GIF

The same scene as an animated GIF in the chat.

<img src="assets/latte.gif" width="420" alt="Animated coffee-maker GIF">

#### Slack modal

The pop-up window that opens when the user accepts a break. It redraws a text coffee maker once a second.

<img src="docs/images/slack-modal.png" width="900" alt="Slack pop-up window Time for a breather with the text coffee maker">

#### Vent mode and safety

Vent mode listens without advice, then ends with `done`. A request for legal advice is redirected to a professional.

<img src="docs/images/slack-vent-1.png" width="760" alt="Vent mode starts and Amigo listens">

<img src="docs/images/slack-vent-2.png" width="760" alt="Amigo ends vent mode and replies to a prep request">

<img src="docs/images/slack-guardrail.png" width="760" alt="Legal advice request redirected to a professional">

#### Forget (privacy control)

`amigo forget` or `/amigo forget` clears the nickname, language and recent conversation memory in one step. Only the user sees the reply.

<img src="docs/images/slack-forget.png" width="760" alt="amigo forget clears nickname, language and conversation, with a fresh start">

#### Rename Amigo and reset

The user can rename Amigo (`call yourself dost`), and the nickname is used only for that user. Renaming again replaces it, and `call yourself` with no name returns to plain Amigo.

<img src="docs/images/slack-rename.png" width="760" alt="Amigo renamed to tomodachi, then freund, then back to plain old Amigo">

#### Experimental voice

Voice clips are transcribed locally. Here a spoken request schedules a break and another starts the breathing exercise.

<img src="docs/images/slack-voice-break.png" width="760" alt="Voice clip transcribed and a break reminder scheduled">

<img src="docs/images/slack-voice-breathing.png" width="760" alt="Voice request starts the breathing exercise">

#### Cheer me up

A spoken "cheer me up" gets a clean joke and a short motivation.

<img src="docs/images/slack-cheer-me-up.png" width="760" alt="Voice request for cheering up gets a joke and a motivation">

### 5.3 Demo video

[Watch the Amigo demo](https://drive.google.com/file/d/1h7v__wk3NWB2Ztts6npOs1B6JAnUKiKc/view?usp=sharing)


## 6. Installation and Usage

### 6.1 Slack application setup

Prerequisites: Node.js and npm, a Slack workspace where you can install the app, and optionally Ollama for English model-generated replies.

1. Go to [Slack API — Your Apps](https://api.slack.com/apps), select **Create New App → From a manifest**, paste `manifest.json` and install the app to your workspace.
2. Under **Basic Information → App-Level Tokens**, create an app-level token with `connections:write`. Obtain the bot token under **OAuth & Permissions**.
3. Copy `.env.example` to `.env` and populate it with your own tokens. Never commit `.env` or real credentials.
4. Install dependencies and optionally create the local model:

```bash
npm install
ollama create amigo -f Modelfile
```

The Ollama command is optional; Amigo works using templates without it.

5. Start Amigo:

```bash
npm start
```

6. Run the test suite:

```bash
npm test
```

The brain tests do not require a Slack or Ollama connection.

### 6.2 Configuration

| Setting | Purpose |
| --- | --- |
| `language_policy` | `any` mirrors the user's language; `english_only` applies an English-only workspace policy. |
| `daily_nudge_cap` | Configurable daily limit. Demo setting: 40; intended everyday setting: 10. |
| `voice` | Enables/disables experimental voice at workspace level. |
| `break_puns` | Set `false` to disable optional coffee captions. |
| `breather_page` | Enables/disables the browser breather page. |
| `breather_port` | Local web service port (default documented URL uses 3939). |
| `breather_autoopen` | Controls automatic browser opening on the host machine; disable for shared deployment. |

Model timeout and maximum reply length are also configurable in `config.json`.

### 6.3 Voice and local animation

- `npm install` installs the optional voice stack dependencies; the first voice-model setup downloads approximately 300 MB. Subsequent model processing is local. Slack still requires internet connectivity.
- Voice can be disabled with `voice off` and re-enabled with `voice on`. Other spoken languages are politely redirected to text.
- For voice, add `files:read` and `files:write` under Slack OAuth & Permissions if not already present, reinstall the app and restart it.
- Generate the coffee-break GIF with `node scripts/make-latte-gif.js`; the output is `assets/latte.gif`.
- With Amigo running, open [the local breather page](http://localhost:3939/breather). Use `esc` or `postpone 45` in Slack to stop or reschedule a break.

### 6.4 Permissions and privacy

| Bot scope | Purpose |
| --- | --- |
| `chat:write` | Send and schedule messages; delete Amigo's own messages. |
| `im:history` | Read messages sent to Amigo in DMs. |
| `commands` | Support `/amigo`, shortcuts and modals. |
| `reactions:write` | React to the user's own messages, except in sensitive cases. |
| `files:read` | Download voice clips sent to Amigo for local transcription. |
| `files:write` | Send the break animation in chat, and spoken replies as audio attachments. |

The separate app-level `connections:write` scope enables Socket Mode. No channel history, user/profile read scopes or calendar permissions are requested. Voice audio is deleted after processing, and Amigo does not maintain a separate chat archive. Slack's own retention and workspace access policies still apply.

### 6.5 Try Amigo and share feedback

Anyone with a Slack workspace can try Amigo:

1. **Add Amigo to Slack:** _[add the public install page link here]_ (the page has an **Add to Slack** button).
2. Open **Apps, Amigo** in Slack, send `help`, and use the Home tab buttons.
3. **Give feedback (2 minutes):** _[add the Google Form link here]_. The same link is on the install page, in Amigo's welcome message and on its Home tab.

Amigo is an experimental AI friend, not a therapist or an emergency service. It reads only the messages you send it, keeps a small settings file (nickname, language, reminder counts) and not your chat history, and `forget` clears it. Slack workspace admins may still be able to see DMs under Slack's own rules. The install page links to a privacy page.

To run your own always-on copy, including the public **Add to Slack** page, see [DEPLOY.md](DEPLOY.md).

## 7. Limitations

| Area | Current limitation |
| --- | --- |
| Safety | Phrase-based distress detection can miss unusual wording. Amigo is not a therapist or emergency service. The distress response shows Tele-MANAS 14416 for India plus 988 (US and Canada), Samaritans 116 123 (UK and Ireland), Lifeline 13 11 14 (Australia) and findahelpline.com for everywhere else. |
| Text language coverage | Indian-language templates need native-speaker review; other languages may be slow or imperfect. |
| Local model performance | CPU limitations constrain model size, speed and conversational quality. |
| Voice | English/Hindi input only, English speech output only, 10–30 second response times and possible transcription errors. |
| Deployment | The local browser page opens on the machine running Amigo; it is not yet hosted for remote workspace users. |
| Slack animation | The modal still uses legacy latte-pour text frames because animated GIF behaviour inside Slack modals is unreliable. |
| Scheduling and storage | Server-clock scheduling, JSON settings and a small-workspace prototype design. |
| Calendar integration | Calendar links only; no two-way synchronisation. |
| Evaluation | No large-scale user study, independently reproduced performance benchmark or validated wellbeing impact yet. |

## 8. Future Upgradation Ideas

- **Multilingual voice:** Add Hindi and other languages spoken replies and improve accented speech recognition using stronger or multilingual local models.
- **Better conversational intelligence:** Evaluate stronger or fine-tuned models while retaining safety checks and template fallbacks; obtain native-speaker reviews.
- **Opt-in personalisation:** Introduce user-controlled memory and explicitly subscribed Monday check-ins, with clear opt-out and deletion controls.
- **Team deployment:** Host the breather page for remote users, support per-user time zones and adopt more robust settings storage.
- **Calendar and conversation controls:** Explore optional two-way Google Calendar integration and user-authorised clearing of the user's own messages.
- **Consistent break experience:** Bring the Slack modal's text frames in line with the coffee-maker design and refine accessibility.
- **User feedback and safety evaluation:** Expand distress and guardrail tests; collect voluntary helpfulness feedback and opt-out rates to evaluate whether Amigo supports users without increasing notification fatigue.

---

Amigo is an experimental workplace wellbeing companion. It is intended to support everyday interactions, not replace professional care.
