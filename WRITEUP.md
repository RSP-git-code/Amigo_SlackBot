# Amigo — A Work Friend on Slack

## 1. The idea

I wanted to build a work friend rather than another productivity assistant. To me, a work friend is someone who listens, acknowledges how you feel, speaks your language, respects your boundaries and reminds you to take care of yourself when you ask for help.

Slack felt like a natural place for this because employees already use it throughout the workday. Instead of introducing another app that demands attention, I wanted Amigo to fit into existing routines through private conversations, small gestures and opt-in reminders. It should never initiate an unsolicited conversation, monitor employees or pretend to be a therapist.

## 2. What I built

Amigo is a Slack application built with Node.js and Slack Bolt in Socket Mode. It runs on a laptop and combines a local Ollama language model with deterministic safety rules and hand-written response templates.

| Feature | What it does |
| --- | --- |
| Multilingual chat | Responds in English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali and Gujarati. Other languages are experimental, with an English fallback when necessary. |
| Break and meeting reminders | Understands commands such as `break 30`, `meeting 60` and natural-language requests; schedules private reminders and provides an Add to Google Calendar link. |
| Prep buddy | Provides a heads-up 30 minutes before a meeting, a one-minute calming exercise five minutes before and a follow-up afterwards. Presentation anxiety can also trigger an immediate breathing exercise. |
| Reactions | Acknowledges the user's own messages with context-sensitive emojis without adding unnecessary text. Disabled for distress and guardrail cases. |
| Kindness reminders | Reminds users to thank or appreciate a coworker, with an optional starter message. Amigo never contacts the coworker itself. |
| Vent mode | Offers short, supportive acknowledgements rather than advice. Uses no model, saves no vent notes and ends on `done` or after 30 minutes of inactivity. |
| Off-desk corner | Offers box breathing, quiet countdowns and an optional five-minute coffee break through Slack and a locally served browser animation. |
| Experimental voice | Transcribes English and Hindi audio locally using Whisper and produces an English spoken reply using Kokoro, alongside a text reply. |
| User controls | Supports a chosen nickname for Amigo, language preferences, `cancel`, `clear`, `forget`, voice opt-out and typo-tolerant commands. |

## 3. My design decisions and how the implementation evolved

The final implementation is not simply the original plan. I changed several aspects after observing the actual behaviour of the model and the Slack interface, and introduced additional ideas to make Amigo feel more like a work friend.

### Technical and interaction changes

| Original approach | What I changed and why |
| --- | --- |
| Python-based implementation | Switched to Node.js with Slack Bolt to simplify the JavaScript-based Slack application and avoid a separate Python setup for the core bot. |
| A model-driven or ML-based classifier | Chose keyword-based routing, fixed responses and templates for sensitive situations. These were more predictable and easier to test. |
| A larger local language model | Rejected it after experiencing timeouts on the laptop. Retained a lightweight local model for English conversation with a template fallback. |
| Model-generated Hindi responses | Found the small 3B model's Hindi responses slow and weak on CPU. Used hand-written templates for Hindi and other supported Indian languages instead. |
| Bot-selected nicknames | Reversed the relationship: users can rename Amigo, but Amigo does not assign nicknames to users. |
| Calendar integration | Used an Add to Google Calendar link instead of requesting direct access to users' calendars. Users explicitly tell Amigo their meeting times. |
| Broad access to workplace context | Kept interactions in DMs and avoided channel history, profile and calendar access. |

### Ideas I introduced or expanded

- **Prep buddy and cheer me up:** A work friend should be useful before a stressful meeting, not merely remind someone that the meeting exists. I added preparation, calming prompts and a follow-up, plus a "cheer me up" that offers a clean joke and a motivation matched to the situation. I tried meeting cue cards too, but removed them because they made Amigo feel like a tool rather than a friend.
- **Listening without over-responding:** I included contextual emoji reactions and a separate vent mode so Amigo can acknowledge feelings without forcing advice or another lengthy conversation.
- **Kindness nudges:** I wanted Amigo to encourage positive workplace relationships while leaving the decision to contact another person with the user.
- **Off-desk breaks:** I added breathing exercises, timers and an optional coffee-themed break instead of games. The objective is to encourage stepping away from the screen, not to create another distracting activity.
- **Language and accessibility:** I expanded beyond English, Hindi and Hinglish to five more Indian languages and experimented with voice input and spoken replies using local models.
- **User control and robustness:** I added postponement, cancellation, clearing, flexible command phrasing, typo tolerance, rate limiting and additional safety tests.

### My iterations on the coffee-break experience

The coffee-break experience was an important design iteration because I wanted it to be visually calming and consistent rather than resemble a game or a generic chatbot animation.

| Iteration | Change |
| --- | --- |
| Visual direction | Removed the bean mascot and used a dark midnight-blue background, warm amber lighting, readable cream-coloured text and a visible five-minute countdown. |
| Coffee jar to coffee maker | After reviewing the jar animation, I felt it looked unnatural and explicitly requested an actual drip coffee maker instead. The updated design includes a brew head, draining water window, amber status light, coffee stream, filling glass mug, steam and sparkles. |
| Consistency across surfaces | I requested that the chat GIF use the same coffee-maker scene instead of the mascot or latte-art animation, so the chat and browser experiences share the same visual identity. |
| Demo configuration | I deliberately kept `daily_nudge_cap` at 40 while recording the demo, so repeated feature demonstrations would not hit the intended everyday cap of 10. The lower cap remains the proposed normal-use setting. |

The browser experience is generated using pure CSS and served locally by `src/web.js`. The chat animation is generated by `scripts/make-latte-gif.js` and saved as `assets/latte.gif`. The legacy asset and command names were retained for compatibility. The updated GIF is 540 × 540 pixels and approximately 1.5 MB, compared with the earlier 2.8 MB version.

The full-screen page and chat GIF now match. The Slack modal still uses the earlier latte-pour text frames, since Slack does not reliably animate GIFs inside modals. Making that fallback visually consistent is a remaining improvement, not a completed change.

### How the break flow works

When a requested break reminder arrives, Amigo asks whether the user wants to step away. Accepting can open the local full-screen browser experience and a Slack modal; a completion notification follows after five minutes. Declining offers 15-minute, 30-minute, one-hour or skip options. Users can also stop or postpone a break with `esc` or `postpone 45`, receiving a new calendar link when rescheduled. The animation is available on demand through `latte`, and optional coffee captions can be disabled with `"break_puns": false`.

## 4. Safety, privacy and permissions

I prioritised predictable behaviour over relying entirely on a language model. A distress check runs before normal conversation handling and returns a fixed care message with a helpline (Tele-MANAS 14416 for India, with 988, Samaritans, Lifeline and findahelpline.com for other countries). Guardrails handle inappropriate language, prompt injection, flirting, offensive jokes and medical or legal advice requests. English general conversation can reach the local Ollama model; invalid or unsafe output falls back to templates. Sensitive cases and vent mode do not use the model.

The app processes model inference and audio locally rather than sending them to an external AI service. Slack itself remains an online communication platform, and its workspace retention and access policies still apply. The app does not maintain a separate chat archive; temporary voice audio is deleted after use.

The six bot scopes are tied to specific functionality:

| Scope | Purpose |
| --- | --- |
| `chat:write` | Send replies, schedule nudges and remove Amigo's own messages. |
| `im:history` | Read messages sent to Amigo in DMs. |
| `commands` | Enable `/amigo`, shortcuts and modals. |
| `reactions:write` | Add contextual reactions to user DMs. |
| `files:read` | Download voice clips sent to Amigo for local transcription. |
| `files:write` | Attach spoken replies to DMs. |

The original three bot scopes were expanded for reactions and experimental voice. Voice is optional at the user and workspace levels. I deliberately did not request channel history, user/profile access or direct calendar access, or implement messaging coworkers on a user's behalf.

## 5. Testing and outcomes

I manually exercised the Slack surfaces and used automated tests to check the bot's behaviour. The development process included probing for missed distress phrases, expanding the guardrails, checking model fallbacks and testing command variations. The existing write-up records approximately 100 guardrail test cases.

During the coffee-break redesign, browser previews and screenshots were used to inspect the mid-brew state, countdown readability and animation changes. The GIF was checked frame by frame at selected points, and the development log reports that `npm test` passed after both the browser and GIF updates.

The GIF size decreased from approximately 2.8 MB to 1.5 MB (about 46%). This is a measured asset improvement reported in the development log, not a claim about overall latency or wellbeing outcomes. The project is a working prototype; it has not yet been evaluated in a wider employee study.

## 6. Limitations and future ideas

- **Multilingual quality:** Supported Indian-language templates need native-speaker review. Other text languages remain experimental. Voice input supports English and Hindi only, and spoken replies are English only; CPU processing takes approximately 10–30 seconds and may mishear short or accented clips. I would explore multilingual speech synthesis and stronger speech models.
- **Safety:** Distress detection uses phrase matching and can miss unusual wording. I would expand the safety test set and improve detection while maintaining deterministic crisis responses. Amigo is not a therapist or emergency service.
- **Deployment:** The browser page is served on localhost and automatically opens on the machine running Amigo, not necessarily the requesting user's computer. For team deployment, I would host the page at a shared address and disable `breather_autoopen`.
- **Scaling and scheduling:** The prototype targets a small workspace, uses the server clock for scheduling and stores settings in JSON. Future work could introduce per-user time zones and more robust storage.
- **Personalisation:** Explore opt-in memory and explicitly subscribed Monday check-ins, with easy removal and cancellation controls.
- **Integrations:** Consider optional two-way Google Calendar integration and a user-authorised way to clear the user's own side of a conversation without broadening access by default.
- **Experience consistency:** Update the Slack modal's legacy latte text frames to match the coffee-maker design and improve accessibility across the break experiences.
- **Evaluation:** Use voluntary thumbs-up/down feedback and opt-out rates to understand whether Amigo is genuinely helpful or creates additional noise. No such user study has been completed yet.

## 7. Use of AI during development

I used Claude Code (Claude Sonnet 5.5, as recorded in the original write-up) to assist with implementation, tests and response templates. My role was to define the product, make design and technical decisions, manually test Slack interactions, evaluate the model's behaviour and request iterative changes based on what I observed.

Examples include rejecting a larger model after timeouts, removing model dependency for Hindi and sensitive cases, expanding guardrails after discovering missed distress expressions, requesting a realistic coffee maker instead of the jar, and asking for the same visual treatment in the GIF. I also made the decision to retain the higher reminder cap temporarily for demo recording.

AI assistance accelerated implementation, but the choices about what Amigo should do, what it should deliberately avoid and how its experience should evolve were central to my own contribution.
