# Changelog

All notable changes to PigeonBox (formerly Gmail Intelligence) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

PigeonBox is now fully open source and self-hosted. The server that powered PigeonBox Cloud is part of this repository, and there is no PigeonBox-run service, account or subscription.

### Added
- **Your own PigeonBox server.** The API, always-on Gmail layer, dashboard, tracker and database schema now live here (`packages/server`, `workers/api`, `workers/server-tracker`, `apps/web`, `supabase/`). Fill in `server.env` and run `npm run server:deploy` to deploy it to your own Cloudflare and Supabase accounts; the [self-hosting guide](docs/self-hosting.md) covers every step.
- `ALLOWED_EMAILS` decides who may sign in to your server. Everyone on it gets every feature the server is configured for.
- `npm run server:dev` runs the server on your computer with mock AI and a development sign-in, and `npm run server:smoke` checks a deployment.
- `npm run server:deploy -- --init` prepares the local server configuration. Deploy with `--open` to open the browser's extension controls and server setup dashboard.

### Changed
- "PigeonBox Pro" is now "your PigeonBox server". Release builds no longer include a server address; build from source to use your server.
- A monthly AI budget per account is off unless you set one.
- Tagged builds publish to GitHub Releases for unpacked installation.
- Local setup refreshes dependencies when the lockfile or Node runtime changes. The browser opener supports Chrome, Chromium, Edge and Brave profiles.

### Fixed
- New Supabase projects get explicit server-only Data API grants for accounts, usage and tracking. Account management and tracked PDFs support the current Supabase secret key format.
- Compose suggestions trim echoed words from the end of a draft before offering new text.
- Self-hosted deployment validates the full production configuration and bundles both Workers before applying database migrations. A failed post-deploy smoke check now fails the command.
- Deployment stops if a recorded server has lost its encryption secrets; it also configures sign-in redirects for extra extension IDs and accepts comments in `server.env`.
- The example GPT-4.1 mini model no longer receives unsupported reasoning parameters.
- Inbox controls and messages retain the full workspace width above 600 pixels.
- Server deployment builds the shared workspaces before validating config, so it works directly after dependency installation.

### Documentation
- Restored the original launch film as the README's lead visual and brought install, self-hosting, and download links to the top.
- Agent-assisted installation uses the browser and desktop tools to load PigeonBox, finish onboarding, and verify setup. The agent resumes after sign-in and permission prompts.

### Removed
- Plans, subscriptions and Stripe billing.
- The Cloud waitlist, the usepigeonbox.com dashboard connection, and the "Sent with PigeonBox" footer.
- Anonymous usage events and the server's product analytics.

---

## [0.8.4] — 2026-10-19

### Changed
- Building PigeonBox from source needs Node.js 24.15 or newer. Node.js 20 is no longer supported by its maintainers.
- Chrome Web Store updates install once Gmail is out of sight and no email is being written, instead of waiting for Chrome to restart.

### Fixed
- A setting changed while Gmail is open no longer sometimes reverts in the open Gmail tabs, such as keyboard shortcuts staying on after you turn them off.
- Open Gmail tabs no longer stop working after PigeonBox updates. Tabs in the background refresh themselves; the one on screen asks you to reload, and refreshes on its own once you switch away, never while a compose is open.
- Dismissed open alerts no longer reappear when PigeonBox catches up on tracking activity.
- Open tracking catches up again after a stalled self-view check, instead of stopping at it.

### Repository presentation

Refresh the repository around the Gmail workspace, reproducible extension captures, and explicit boundaries between Local features, hosted services, and verification evidence.

| Area | Change | Reader impact |
| :--- | :--- | :--- |
| **Product walkthrough** | Replace older illustrated panels with 2× captures of the compiled extension | Show the current interface with synthetic data disclosed |
| **Architecture** | Link the message gateway, provider router, storage, and tracking lifecycle to source | Make engineering claims inspectable |
| **Setup and evidence** | Separate local setup, optional tracking, browser fixtures, and live acceptance | Explain what runs without accounts and what still needs external services |

### Documentation & Presentation
- **README:** Reorder the product walkthrough, installation, architecture, engineering tradeoffs, and codebase map. Correct the self-hosting-only tracking claim, the offline claim, and the blanket manual-action guarantee.
- **Media:** Add a wide Home capture, refresh the four feature panels, and record synthetic-data provenance and reproduction instructions in [assets/readme](assets/readme/README.md).
- **Evidence:** Add a [claim map and proposed GitHub metadata](docs/presentation.md); record the current wide inbox layout defect without changing application CSS.

### Tooling & Hygiene
- **Captures:** Add `scripts/capture-readme.mjs`, using the existing Chromium fixture in disposable profiles and an explicitly isolated build directory. Add an opt-in 2× scale to `tests/browser/fixtures.ts`; normal browser tests keep their existing scale.

### Verification
- **Release source:** Full `npm run verify` passed on Node 24.22.0 with the 0.8.4 fixes rebased onto the dependency and presentation updates: 1,147 Vitest tests, 15 Node script tests, typecheck, lint, workspace build, and release ZIP validation.
- **Publication source at `c5bd90f`:** Fresh dependency installation and full `npm run verify` passed on Node 24.22.0: dependency/version/hygiene checks, typecheck, lint, 1,133 Vitest tests, 15 Node script tests, workspace build, and isolated release ZIP validation. The original working Chrome build was preserved by directing build output to a temporary folder in an isolated checkout.
- **Presentation:** The capture workflow passed against that compiled source. Cloud responses and generated text were fixtures; live Gmail, hosted inference, OAuth, recipient activity, and Chrome Web Store publication were not revalidated.
- **Browser and docs:** 18 focused browser checks passed. Strict README and supporting-document validation passed; changelog validation introduced no errors or warnings beyond three existing historical warnings.

---

## [0.8.3] — 2026-10-17

### Fixed
- Signing in with Google no longer loops back to the sign-in page. New accounts can now be created, and the Chrome Web Store build's sign-in window returns to PigeonBox instead of the website dashboard.

### Changed
- Onboarding turns on open tracking in one step: the tracking step has a Sign in with Google button, so you no longer have to find it in Settings afterward.
- Open alerts are grouped per Gmail conversation instead of per tracked email.

---

## [0.8.2] — 2026-10-16

### Changed
- Track PDF inserts a compact PDF card with the filename and file size, preserving the selected composer and its existing text.
- Shared PDFs open directly into a familiar document viewer with page navigation, zoom, download, and access to the browser's native PDF viewer for printing. Document activity details live behind the information control.
- Background tabs wait until activated before opening a PDF. Failed loads can retry, and queued activity delivery does not delay the document.

---

## [0.8.1] — 2026-10-16

### Fixed
- Remove old tracking pixels from Gmail's separate quoted-history and signature send segments, preserving quoted text, images, links and live drafts.
- The exported-message tracking verifier decodes quoted-printable and base64 MIME, avoiding false missing-pixel reports from Gmail originals.
- Hosted pixel and link requests are durably queued before acknowledgement, with stable event IDs, retry handling and exact database totals across complete histories.
- Activity alerts resume from an account-scoped cursor after bursts or restarts. Pending send receipts are visible in Waiting and continue syncing when tracking is turned off.
- Sender-view retries preserve the original claim time and repair interrupted classification updates. Partial timelines explicitly identify their history limit.

---

## [0.8.0] — 2026-10-15

### Added
- **Keyboard shortcuts.** Triage Gmail without the mouse: j/k to move, Enter to open, e to archive, # to trash, s to star, r/a/f to reply, reply all or forward, h to snooze, l to label, v to move, z to undo, 1/2/3 for Respond/Waiting/FYI, g then i/s/t/d to jump between Inbox, Starred, Sent and Drafts. Press ? in Gmail for the full list. They work whether or not Gmail's own shortcuts are on, and can be turned off in Settings → Inbox.
- **Snippets.** Save text you send often in Settings → Snippets. In a compose, type `;name` and press Tab, or press ⌘/Ctrl ; to pick one. `{first_name}`, `{name}`, `{email}`, `{my_name}` and `{date}` fill in for you.
- **Remind me if no reply** and **Send later** in the menu beside Send. Send later also opens with ⌘/Ctrl ⇧ L.
- **Hosted tracking on Free.** Sign in to a PigeonBox account and opens and clicks are recorded by PigeonBox's tracker, with nothing to deploy. Turn on Local-only in Settings → Tracking to use a tracker you host, or none. Installs that already use a self-hosted tracker keep it.
- **Chat can organize your Gmail, with your permission.** Ask Chat to label, file, archive, mark, star or clean up mail, or to create, rename or delete labels. Pidgy finds the exact emails, then shows every change it wants to make with **Allow** and **Deny**, the way a coding assistant asks before running a command. Nothing changes until you allow it, and only what you saw is done. "Delete" moves mail to Trash, which Gmail empties after 30 days; deleting a label keeps its emails. Requires PigeonBox Cloud with the Organize mail permission.
- Chat can tell which of many threads got a reply, so requests like "the cold emails that got a reply" work in one step.

### Changed
- **Local and Cloud are now Free and Pro.**
- On Free, new emails end with "Sent with PigeonBox". Delete it from any email before sending; Pro removes it.
- **Anonymous usage events are on by default**, disclosed in onboarding and in Settings → Privacy & data. They carry the extension version, a few fixed labels and a random install ID, never mail, subjects, addresses or your account. Turning them off stops sending and deletes the install ID.
- **Ask is now Chat.** The tab, the message box ("Message Pigeon") and the command palette use the new name. Unsubscribing from Chat now asks first, too.

### Security
- Changing the AI endpoint, AI provider or tracker address no longer carries the saved key or token over to the new destination.
- Stricter extension page Content Security Policy (`object-src 'none'`, `base-uri 'none'`), and tighter checks on who may message the background and offscreen pages.

### Fixed
- The Chat box no longer gets stuck tall and empty after the side panel is resized or minimized.
- Tracking send receipts and PDF conversation associations retry after a connection failure or extension restart, keeping each account's pending work separate.
- A stalled Gmail message/thread lookup no longer leaves a delivered tracked email pending. Plain-text sends and failed injection no longer appear tracked when no pixel or tracked link was inserted.
- Gmail tracking badges no longer borrow activity from a different conversation with the same subject and recipients. Late draft updates cannot replace the final sent details.
- Link registration rejects reused click IDs with a different destination, and sender/scanner evidence takes precedence over stale click classifications.
- Turning open tracking off removes a previously inserted pixel when outgoing HTML is processed again.

---

## [0.7.0] — 2026-10-14

### Added
- **Inbox sorted by importance.** The split inbox puts what matters first, ranked by a small model that runs on your computer and learns from what you do: moving a thread to Respond or FYI, opening it from PigeonBox, archiving it. Hover a thread to see why it ranked where it did. Switch back to Newest first at any time; your choice is kept.
- **See how Ask got its answer.** While Pidgy works, Ask shows each step live (searching mail, reading a thread, checking the web) and keeps the trace with the answer, with how long it took.

### Changed
- Follow-up questions in Ask keep the thread of the conversation: earlier sources, prepared emails and choices go along with the next question, so "the second one" or "send that" means what you expect.
- The floating workspace snaps flush to a screen edge or corner when you drop it nearby.
- Cloud setup buttons all lead to the same ordered setup path.

### Fixed
- Pressing Reply all (or Reply / Forward) in your own tracked thread no longer marks the email as opened. PigeonBox now notices every time Gmail loads your pixel, including the quote it builds out of sight, and claims your thread's tracked messages on every draft save and on send, even when Gmail keeps the trimmed quote off the page.
- Replies sent with tracking off no longer carry the earlier email's pixel, so recipients reading your reply aren't counted as opening the original.
- Turning tracking off for one compose sticks; editing recipients or the subject no longer switches it back on.
- A computer clock running ahead no longer stops your own views from being recognized.

---

## [0.6.0] — 2026-10-11

### Added
- **Clear update prompts.** When PigeonBox Cloud needs a newer extension, Cloud settings say so ("You're using PigeonBox 0.5.8. PigeonBox Cloud requires 0.6.0 or newer.") with an Update button, instead of reporting Cloud as unreachable. Cloud stops retrying until you update; Local mode keeps working.
- **Copy diagnostics** in Settings → Advanced: a short troubleshooting summary for bug reports, with no email content, addresses or IDs.

### Changed
- PigeonBox Cloud can adjust compose-check timing, notification polling and maintenance notices, or pause a Cloud feature, without an extension update. It can only make PigeonBox do less, never more, and Local mode never asks.
- Pidgy drops remembered answers as soon as you forget or correct a memory or change a connection, and only checks text when it knows which Gmail account you are writing from.
- Onboarding: the Local / Cloud choice stands out more clearly in light and dark mode, without the cursor highlight.

## [0.5.8] — 2026-10-09

### Changed
- Smart suggestions now appear as quiet, issue-labelled references beside the relevant text. Their compact popovers stay anchored through edits, scrolling and resizing, while multiple suggestions open one at a time.

---

## [0.5.6] — 2026-10-07

### Added
- **A new first run.** Onboarding opens with "You seem more like a ___ mode person." Spin the blank (scroll, drag or arrow keys) between light and night; the page floods into the one you land on. Then your cluttered inbox appears, and choosing On this computer or Cloud sorts it, live, into Needs you, Waiting, Updates and an archived pile.
- **Setup that shows what it sets up.** Pick the features you want (sorting, summaries, replies in your voice, follow-up nudges, quieting noise, open tracking); only those ask a question, each with Skip. The sorted inbox stays beside the questions and lights up what each one changes. Replies in your voice shows a live draft as you choose your sign-off, tone and length.
- **Model logos.** Local models show their maker's mark (Liquid, Gemma, Qwen, Hugging Face, Gemini).

### Changed
- **Light by default.** PigeonBox starts in light mode everywhere instead of following the system; dark and Match system remain one command away.
- In onboarding, only the model list scrolls; the question and Continue stay in place. API key and Ollama are offered there too.

### Fixed
- Toasts and compose notices in Gmail follow your PigeonBox theme instead of the system's.

---

## [0.5.5] — 2026-10-06

### Changed
- **Scheduling replies already have the times.** "Are you free 1–3pm today?" gets a prepared reply offering the open times inside that window, or saying you're busy then and offering others. No calendar card, no "insert availability" step.
- **Prepared replies go straight into Gmail.** Open Gmail's reply and the prepared reply is already there, above your signature, with Undo. It only fills an empty reply, never over your words, and never sends.
- **Pidgy's checks are inline.** A conflicting time gets a quiet underline; click it for "You have Math 52 from 2–3 PM" and Fix (or press Tab). Escape dismisses. A small Pidgy by Send shows when it's checking or has something to say.
- **A quieter thread panel.** It shows what matters for this email (scheduling, waiting, a promise) with one main action, and sources tucked behind a short line like "Calendar + 2 emails".
- **A calmer header.** Inbox and the theme switch moved into the command palette.

### Fixed
- "Use reply" no longer replaces text you already wrote in Gmail's reply box.
- Real-time checks start without reloading Gmail after turning on Cloud.

---

## [0.5.4] — 2026-10-06

### Added
- **Ask Pigeon remembers your chats.** Close the panel and your earlier questions and answers are still there; scroll up to see them. New chat starts fresh without erasing anything.
- **You choose how long chats are kept:** off, 1, 3 or 7 days. Chats stay in this browser only, and signing out erases them.
- **A new Home (Cloud).** What needs you comes first, then a feed of recent mail, each tagged with its state and a one-line summary.
- **Clicks and devices in tracking.** Opened emails also show when a link was clicked ("Opened 7× · clicked"), and the timeline says which device opened or clicked (iPhone, Mac, Windows PC…) when it can tell. Opens through Gmail's image proxy can't reveal a device.
- **Unsubscribe by asking (Cloud).** Tell Pigeon "unsubscribe me from these newsletters" and it leaves them using each sender's one-click unsubscribe.

---

## [0.5.2] — 2026-10-04

### Added
- **Ask Pigeon writes emails for you.** Ask it to email someone and it finds their address in your contacts or mail, then opens the email in Gmail's composer, addressed and ready to review. It is never sent automatically.
- **Voice input in Ask.** Tap the mic to dictate; words appear as you speak. Chrome asks once to use the microphone in Gmail and turns speech into text; PigeonBox never receives audio.
- **Suggested follow-ups** after each answer, one tap to ask.
- **Thumbs up or down on answers**, with an optional note on what went wrong.

### Changed
- **A cleaner Ask box** that wraps and grows as you type, with the mic and send buttons inside it. Enter asks; Shift+Enter adds a line.
- **Faster Cloud answers.** People named in a question and their latest mail are looked up before Pigeon starts thinking, so many questions are answered in one step.

---

## [0.5.1] — 2026-10-04

### Changed
- **Ask Pigeon (Cloud) is a conversation.** Answers stream in as they are written, show what Pigeon is searching, and follow-up questions keep the earlier turns.
- **Ask answers are easier to read.** Body-size text instead of a large serif, the direct answer first, details as short labelled bullets, and small group labels.
- Cloud entitlements report the share of the monthly Cloud AI allowance used (`aiMonthlyUsed`), for a usage bar without token counts.
- **Narrower permissions.** Settings asks Chrome for tracker and AI host access only when that feature is on and Cloud mode is off.
- **Compose tracking badge** sits in its own bar below Send without covering Gmail's tools, shows the thinking orb while preparing, and no longer stays on Preparing. Sent-status marks have their own slot.
- **Drafts** may not claim you reviewed, sent or completed something unless your own text says so. Replies that open with "Here's my reply" or a subject line are cleaned or rejected.
- **Packaging** builds in an isolated staging directory and never replaces `apps/extension/dist`, the folder Chrome loads. `--skip-build` now requires `--from <dir>`.
- Cloud dashboard links open on usepigeonbox.com.
- Workspace navigation is aligned and matches the dashboard's dark palette. Pidgy sprite assets and Orb motion are refreshed.
- **Settings is one click away.** The Gmail workspace has a Settings gear next to appearance and dock, in floating and docked layouts. Settings navigation now matches the page, never links to a hidden section, and explains what stays on this computer and what goes to an AI provider, Cloud or your tracker. Configured Cloud builds add one **Manage Cloud account ↗** action.
- **Tracking wording.** Sent marks, the detail card and alerts report detections ("Open detected", "Link clicked") and never name a reader, since one pixel is shared by every recipient. Alerts are grouped per email and open the Gmail conversation when clicked.
- **Tracking detail card** lists Sent and each counted open and click, and says when an email went to several people.

### Fixed
- Tracker recipients and subject follow compose edits made after the tracker is created, so they are right even if Gmail never fires sent.
- A thread summary no longer drops out when its job finishes before it is looked up.
- Click tracking: a link is rewritten only after the tracker confirms its click ID, so a failed update can no longer send recipients to an error page. Destinations with `&amp;` in the HTML now redirect to the decoded URL.
- Tracked-email updates, self-view claims and activity go only to the tracker that issued the ID, after a switch between Local and Cloud.
- PigeonBox Cloud tracking refreshes an expired access token and retries once.
- Tracker: counters are recomputed from the full event history instead of the newest 200 events; one claims query per pixel; bounded request bodies; schema errors return 400; store errors no longer echo database messages; a sent email cannot be marked cancelled; a send time ahead of the tracker clock is clamped; unknown links show a plain page instead of JSON. Links whose path only resembles a tracker route (such as `youtube.com/c/…`) are tracked.

---

## [0.5.0] — 2026-10-02

### Changed
- Local packages ship with explicitly empty Cloud endpoints. Configured development and beta builds remain available separately.
- Onboarding, Settings and unavailable Cloud actions open the Cloud waitlist without changing mode or starting authentication.
- Privacy disclosures cover Cloud intelligence and the optional waitlist. Documentation is indexed and historical reports are archived.

---

## [0.4.0] — 2026-10-02

### Added
- **Dispatch redesign.** Popup, side panel, settings, onboarding and the Gmail companion share one ink/paper system with small-radius geometry. Command rows replace the action tiles, the launcher expands in place into the command surface, and inbox categories show real counts. Selecting a mail row opens it as a brief that keeps its sender and subject. Motion follows real state: the index count rolls when it grows, and Pidgy acknowledges once. Reduced motion is respected. See [docs/dispatch-redesign.md](docs/archive/dispatch-redesign.md).
- **Memory settings** for PigeonBox Cloud: search, inspect, correct, forget and purge what Cloud has learned, with independent learning and Fast Recall switches.
- Ask chat helpers and memory contracts shared with PigeonBox Cloud.

### Changed
- **Architecture and naming cleanup, no behavior change.** The extension's service worker is organized by responsibility (`background/ai`, `background/cloud`, `background/search`, `background/tracking`) and the Gmail content script by concern (`content/thread`, `content/tracking`, `content/shell`). `background/intelligence.ts` is now `background/ai/provider-router.ts` (`resolveAIProvider`), Cloud thread state lives in `background/cloud/thread-state.ts`, and Ask Inbox is called Ask Pigeon throughout. See [docs/architecture.md](docs/architecture.md).
- The local Supabase `project_id` is `pigeonbox` (was the old working name `EmailApp`). It only names local Docker containers and volumes; stop a stack started under the old ID with `supabase stop --project-id EmailApp`.
- `npm run check:repo` also checks package boundaries: low-level packages never import `@pigeonbox/cloud-client`, and `@pigeonbox/api-contract` never imports React or Supabase.

---

## [0.3.1] — 2026-09-26

### Added
- **Chrome Web Store readiness**: a public [privacy policy](PRIVACY.md), listing text and dashboard answers ([docs/store/listing.md](docs/store/listing.md)), and store screenshots and promo tiles generated from real UI (`apps/extension/scripts/make-store-assets.py`).
- **Release automation for the store**: tagging a release uploads the same ZIP to the Chrome Web Store and submits it for review, once the store credentials are configured (`scripts/publish-chrome-web-store.mjs`).
- Release builds include PigeonBox Cloud when the repository variables `PIGEONBOX_CLOUD_API_URL` and `PIGEONBOX_CLOUD_TRACKER_URL` are set.

### Changed
- Copies installed from the Chrome Web Store, which Chrome updates itself, no longer check GitHub for updates or show the popup's Reload button.

## [0.3.0] — 2026-09-26

### Added
- **Ask Inbox understands the question before searching**: it reads direction (sent or received), time windows ("yesterday", "last week", "past 3 days"), counts ("last 5 emails") and intent. It answers list questions, "what needs a reply" and "who hasn't replied" straight from the local index, with no model call.
- **Draft an email from Ask Inbox**: "draft an email to Sam saying I'll be late" finds Sam's address in your mail, writes the draft with your recent threads as context and opens it in a Gmail compose window. PigeonBox never sends it.
- **Waiting view** in the side panel: mail you sent that has had no reply, with open status and a timeline of every open and click that counts.
- **`npm run dev:reload:install`** (macOS): keeps the dev reload helper running in the background as a LaunchAgent.

### Fixed
- **"What do I need to reply to?" no longer lists threads you already answered.** Each candidate is re-checked when you ask, and only threads where someone else clearly wrote last are shown. Your own sent threads, calendar invitations, no-reply and notification senders, and mailing-list mail that doesn't name you are left out.
- **Classification uses the newest message's sender, not the Gmail folder.** A thread opened from the Inbox where you replied last is no longer tagged "Respond".
- **PigeonBox recognizes you across accounts and aliases.** It remembers every Gmail account it has seen you signed in with, and also recognizes Gmail's "me" label and your full name, so replies from a school or work address count as yours.
- Lexical search ignores filler words and short prefixes that used to match nearly every thread.

### Changed
- The Ask Inbox model now sees a status line on each thread saying who wrote last. On-device models also get today's date and who "you" are.
- Ask Inbox loads the search index once per question instead of twice.

## [0.2.0] — 2026-09-26

### Summary
PigeonBox becomes one unified extension with two execution environments: **Local** (on this computer, 100% anonymous, no account required) and **PigeonBox Cloud** (hosted, subscription). Local remains a complete product with zero silent fallbacks, reinforced security boundaries, and automated monorepo release verification.

### Architectural & Functional Highlights
| Component / Layer | Change | Impact |
| :--- | :--- | :--- |
| **Dual Execution Engine** (`@pigeonbox/core`) | Introduced unified extension architecture with explicit `local` vs `cloud` run mode selector | Enables 100% anonymous, on-device local execution while supporting hosted cloud convenience without code forks. |
| **Typed Cloud Protocol** (`@pigeonbox/api-contract`, `@pigeonbox/cloud-client`) | Defined Zod-validated protocol contracts with compile-time `AIProvider` drift guards | Guarantees zero runtime schema mismatches between client extension and remote inference gateway. |
| **Zero-Leak Storage Isolation** (`apps/extension`) | Restricted `chrome.storage` to `TRUSTED_CONTEXTS` and established `senderMaySend` allowlist | Quarantines all BYOK keys, tokens, and credentials in the service worker; untrusted Gmail DOM never sees secrets. |
| **Deterministic Release Verification** (`scripts/verify.mjs`, `scripts/package-extension.mjs`) | Added single-command `npm run verify` CI pipeline and SHA-256 checksummed packaging | Eliminates release regressions, secret leakage, and missing dependencies across all 11 monorepo packages. |
| **Floating Thread Card** (`apps/extension/src/content`) | Added draggable and resizable floating companion card inside Gmail threads | Provides frictionless ergonomics allowing users to reposition summaries and action items anywhere in the viewport. |
| **Real Mascot Icons** (`apps/extension/scripts/make-icons.py`) | Generated crisp 16x16, 48x48, and 128x128 icons from the idle pigeon sprite sheet | Fulfills Chrome Web Store store listing asset requirements with brand-consistent pixel art. |

### Detailed Changes

#### Added
- **Extension updates**: Added opt-in GitHub release checks for Local and Cloud mode (Settings → Updates), with a one-click download for the latest stable release ZIP. Checks are off by default and use an optional `api.github.com` permission.
- **`@pigeonbox/api-contract`**: Added typed PigeonBox Cloud protocol (Zod schemas, route table, error codes, protocol versioning, capabilities), with a compile-time guard against drift from the local `AIProvider` types.
- **`@pigeonbox/cloud-client`**: Added Cloud HTTP client, PKCE helpers, and a Cloud-backed `AIProvider`.
- **`@pigeonbox/core`**: Added run mode (`local` | `cloud`) and a capability layer; UI checks capabilities instead of modes or plans.
- **`apps/extension`**: Added Settings and onboarding for **How should PigeonBox run?** (On this computer / PigeonBox Cloud / Advanced), explicit Cloud consent, Cloud account status, billing links, and "Run on this computer instead".
- **`apps/extension`**: Added Cloud sign-in with Authorization Code + PKCE via `chrome.identity`; tokens bound to the issuing API origin; single-flight refresh.
- **`apps/extension`**: Added Cloud tracking: the background worker routes tracker calls to the hosted tracker with the Cloud token in Cloud mode.
- **`apps/extension`**: Implemented drag and resize interactions for the floating thread companion card.
- **`apps/extension`**: Enabled drafting replies matching the mailbox owner's tone and signature with a saved owner profile.
- **`scripts`**: Added `npm run verify`, `npm run package` (deterministic ZIP + SHA-256), repository checks (`check-repo.mjs`: namespace, private imports, secrets, env files), and version checks (`check-versions.mjs`).
- **`CI/CD`**: Added GitHub Actions CI (`.github/workflows/ci.yml`) and tag-driven release workflows (`.github/workflows/release.yml`); added Dependabot, issue templates, and PR template.
- **`docs`**: Added architecture, local setup, self-hosting, Convex self-hosting, Cloud protocol, privacy model, threat model, tracking, Chrome Web Store readiness, and release process guides.

#### Changed / Refactored
- **Monorepo**: Renamed all packages from the legacy `gi` scope to `@pigeonbox/*`; root package unified to `pigeonbox`. All versions unified at 0.2.0.
- **Branding**: Extension name unified as **PigeonBox**; InboxSDK app name updated to PigeonBox.
- **Settings**: Settings are versioned (`settingsVersion: 2`) and migrated on load. Every stored field is preserved; existing installs migrate safely to Local mode.
- **Permissions**: Required host permissions reduced strictly to `https://mail.google.com/*`. Removed `tabs` and `activeTab`. Tracker hosts (`localhost:8787`, `*.convex.site`), `chatgpt.com`, and `identity` are optional and requested only when enabled.
- **ChatGPT Session**: ChatGPT web sign-in moved to Advanced → Experimental and excluded from release builds.
- **Tracker Handler**: The tracker Worker request handling is exported as `handleTrackerRequest(request, deps)` for reuse across memory and cloud stores.

#### Security
- **Context Isolation**: Content scripts no longer receive full settings. Storage (`chrome.storage.local`/`.session`) is restricted to trusted contexts; public settings and tracked emails are pushed to Gmail tabs via typed messages.
- **Message Gateway**: Privileged runtime messages (settings mutation, sign-in, run mode changes, index clearing, Gmail actions, model downloads) are strictly refused from content scripts.
- **Settings Race Condition**: Fixed an issue where reopening Settings and saving could overwrite the stored API key and tracker token with blanks.
- **Tracker Timing Attacks**: Tracker Worker and Convex compare personal API tokens in constant time.
- **Release Hygiene**: Release builds exclude source maps and machine-local `tracker-config.json`; packaging rejects archives containing credentials.

#### Fixed
- **Extension Icons**: Replaced 16×16 placeholder icons with crisp, pixel-perfect 16×16, 48×48, and 128×128 icons generated from the idle pigeon in the sprite sheet (`apps/extension/scripts/make-icons.py`).
- **Settings State**: The "AI Inbox" toggle in Settings now properly reflects Cloud mode state.

#### Documentation & Presentation
- **Showcase Overhaul**: Redesigned root `README.md` with complete architecture Mermaid diagram, 2x2 visual feature grid, 4 engineering deep dives (PAWT framework), and full verification guide.
- **Asset Library**: Curated retina product screenshots into `assets/readme/` for high-impact visual representation.

### Verification Proof
- `npm run verify`: Passed all verification steps (dependencies, versions, hygiene checks, typecheck, lint, 35 test files / 348 tests, production build, and deterministic release packaging).

---

## [0.1.1] — 2026-09-24

### Summary
Implemented a durable sender self-open suppression architecture based on exact message identity, separated message render milestones, and one-shot server-side self-view claims, completely replacing fixed timestamp-window correlation.

### Architectural & Functional Highlights
| Component / Layer | Change | Impact |
| :--- | :--- | :--- |
| **One-Shot Self-View Claims** (`workers/tracker`, `convex`, `supabase`) | Added short-lived (25s) exact-message self-view claims consumed atomically by sender pixels | Prevents delayed Gmail image loads (>8s) from triggering false recipient opens, while immediately allowing subsequent recipient opens. |
| **Separated Render Milestones** (`apps/extension`) | Separated `expandedAt` and `loadedAt` into independent state milestones in `ActiveMessageViewState` | `MESSAGE_LOAD` uses its actual load timestamp and strengthens the claim without reusing stale `expandedAt`. |
| **Priority Deduplication** (`apps/extension`) | Allowed stronger signals (`MESSAGE_LOAD`) to upgrade claims even after `MESSAGE_EXPANDED` or `CACHE_REINSPECTION` | Ensures sender claims stay active during slow Gmail proxy renders without dropping render milestones. |
| **Delivery Retries & Idempotency** (`apps/extension`, `packages/tracking`) | Added exponential retry (3 attempts) with deterministic `selfViewEventId` idempotency key | Prevents transient delivery failures from disabling sender suppression; backend safely upserts single logical claim. |
| **Tracker Protocol v3 & Health Diagnostics** (`packages/tracking`, `workers/tracker`, `convex`, `apps/extension`) | Introduced protocol version 3 and feature negotiation (`self_view_claims`) | Settings & diagnostics detect and warn on outdated tracker deployments instead of falsely reporting healthy. |
| **Supabase & Convex Parity** (`supabase/migrations`, `convex`) | Added `tracking_self_view_claims` table, indexes, and updated classification check constraint | Added full support for `PROXY_LIKELY` and `MACHINE_LIKELY` alongside claims in Supabase and Convex. |
| **InboxSDK Single Registration** (`packages/gmail`, `apps/extension`) | Made `InboxSdkAdapter` single owner of SDK view handlers with raw-view hooks, removing duplicate registrations in `mountSdkUi` | Eliminates duplicate handler firings and ensures handlers register strictly once per Gmail page lifecycle. |
| **NavMenu Error Fix** (`apps/extension`) | Removed `sdk.NavMenu.addNavItem` calls from `mountSdkUi` | Eliminates InboxSDK 2.2.26 `Error("should not happen")` crashes when Gmail's nav container is unmounted on `#inbox`. |

### Detailed Changes

#### Added
- **`packages/gmail/src/InboxSdkAdapter.ts`**: Added `InboxSdkHooks` (`onThreadView`, `onMessageView`, `onComposeView`, `onThreadRowView`), `InboxSdkAdapterOptions`, and exported view type definitions (`ThreadViewLike`, `MessageViewLike`, `ComposeViewLike`, `ThreadRowViewLike`).
- **`packages/gmail/src/index.ts`**: Added `hooks` option to `CompositeGmailOptions`, added `setHooks` and `getHooks` to `CompositeGmailAdapter`.
- **`apps/extension/src/content/inboxsdk-integration.test.ts`**: Added regression test suite verifying `mountSdkUi()` never registers handlers or NavMenu items on SDK directly, routes all UI and tracking features via hooks, and handles restart/reload cleanly.
- **`packages/gmail/src/lifecycle.test.ts`**: Added regression tests verifying strictly-once InboxSDK handler registration across repeated starts, stops, restarts, and multiple adapter bindings.
- **`supabase/migrations`**: Created `20260924000000_self_view_claims.sql` adding `tracking_self_view_claims` table and expanding `tracking_events` check constraint to include `PROXY_LIKELY` and `MACHINE_LIKELY`.
- **`convex/schema.ts` & `convex/tracking.ts`**: Added `selfViewClaims` table schema, indexes, atomic claim consumption, render-burst grace window, and retroactive reclassification.
- **`convex/tracking.test.ts`**: Added comprehensive mutation test suite for Convex tracking claims and race conditions.
- **`workers/tracker`**: Added `ClaimRow` and claims methods to `TrackerStore`, implemented in `MemoryTrackerStore` and `SupabaseTrackerStore`.
- **`packages/tracking`**: Added `SelfViewClaim` interface, `SelfViewAck`, protocol versioning constants (`TRACKER_PROTOCOL_VERSION = 3`), and feature requirements.
- **`packages/shared`**: Updated `RuntimeMessageSchema` to include `source`, `selfViewEventId`, and `retryCount` for `TRACKING_SELF_VIEW`.
- **`apps/extension/src/local-model/qwen-model.ts`**: Added WebGPU device support, active generator caching across prompts, and validation check during model download.
- **`apps/extension/src/content/thread-panel.tsx`**: Added structured section headings ("Summary", "Dates", "Key details", "To do"), actionable retry state on summary failure, and drafting state indicator.
- **`packages/tracking`**, **`workers/tracker`**, **`convex`**: Added native mobile email client UA detection (`Gmail`, `Outlook-iOS/Android`, `AppleMail`, `iPhone Mail`, `Samsung Email`, `Yahoo Mail`).

#### Changed / Refactored
- **`apps/extension/src/content/index.ts`**: Added DOM message body fallback when adapter thread is empty; added polling with 5-minute timeout for background AI jobs; deduplicated in-flight draft requests per thread; and cleaned up disconnected sidebar elements.
- **`packages/ai/src/summary-prompt.ts` & `packages/shared/src/local-summary.ts`**: Streamlined compact summary prompt for small on-device models; stripped superseded announcements and conflicting week numbers from summary input.
- **`packages/agent/src/index.ts`**: Bumped summary fingerprint version to `sum7`; extended local model timeout to 300s in AIJobQueue; provided local fallback summary on model error.
- **`apps/extension/src/setup/AiConnect.tsx`**: Disabled model download button during download; wired "Use this model" button directly to model downloader if not yet cached.
- **`apps/extension/src/content/index.ts`**: Refactored `mountSdkUi()` to configure `InboxSdkHooks` on the adapter rather than registering handlers on `sdk` directly; removed `sdk.NavMenu.addNavItem()` block; guarded `chrome.` runtime calls and automatic `boot()`.
- **`packages/gmail/src/InboxSdkAdapter.ts`**: Bound SDK handlers once per SDK instance using a Symbol state record and WeakMap; dispatched events to the active adapter and invoked raw-view hooks safely.
- **`apps/extension/message-self-view.ts`**: Captured distinct `loadedAt` on MessageView `load` events, completely removing `expandedAt` reuse.
- **`apps/extension/self-view-dedupe.ts`**: Upgraded priority rules so `MESSAGE_LOAD` is never deduped against weaker signals.
- **`apps/extension/background`**: Replaced silent catch with bounded retry loop using `selfViewEventId`; reported diagnostic health status to session storage.
- **`apps/extension/src/settings/SettingsApp.tsx`**: Surfaced Tracker base URL and Personal API token directly in the Email Tracking section with live connection probing on blur, cleaning up duplicate fields in the Advanced section.
- **`workers/tracker/index.ts` & `convex/tracking.ts`**: Bypassed legacy timestamp window correlation when claims exist (`!hasClaims(trackingId)`), eliminating false suppression of subsequent recipient opens.
- **`packages/agent`**: Added random entropy suffix to `jobId` generation to prevent same-millisecond ID collisions in tests.

#### Fixed
- **Background Content-Bridge Message Dispatch**: Fixed `REQUEST_SUMMARY`, `REQUEST_DRAFT`, and `GET_AI_JOB_STATUS` being discarded as unknown messages by checking `contentBridgeMessage` alongside Zod validation.
- **Message Self-View on Gmail Proxy URL**: Recognized saved message ID when Gmail rewrites original pixel URL to `ci3.googleusercontent.com/proxy/*`, preserving `PAGE_RELOAD` self-view suppression.
- **Pixel CDN Caching**: Added `CDN-Cache-Control: no-store`, `Cloudflare-CDN-Cache-Control: no-store`, dynamic UUID ETag, and `X-Content-Type-Options: nosniff` to tracker gif response.
- **Extension Bundle Size & Unused Plugin Warning**: Re-enabled `keepSingleOnnxWasm` plugin in `apps/extension/vite.config.ts`, stripping duplicate 27MB WASM from `dist/assets/` and resolving eslint unused-var warning.
- **InboxSDK Repeated "should not happen" Error**: Removed `sdk.NavMenu.addNavItem` splits from `mountSdkUi()`, preventing crashes on `#inbox` when Gmail's nav container is unavailable.
- **Duplicate InboxSDK Handler Registrations**: Consolidated handler ownership exclusively into `InboxSdkAdapter`, eliminating duplicate registration of `registerThreadViewHandler`, `registerMessageViewHandler`, `registerComposeViewHandler`, and `registerThreadRowViewHandler`.
- **Handler Stacking on Reload/Restart**: Tagged SDK instances with active registration state, ensuring handlers are registered strictly once per Gmail page lifecycle.
- **Missing Tracker Configuration in Settings**: Restored bundled tracker auto-loading (`tracker-config.json`) in background service worker and SettingsApp when tracker settings are unconfigured, resolving `Connection: Missing configuration`.
- **Delayed Gmail Pixel Open Regression**: Pixel arriving >8s after expansion now safely matches active or refreshed claim and is classified as `SELF_LIKELY`.
- **False Suppression of Real Recipient Opens**: Recipient opens arriving >1000ms after claim consumption are no longer swallowed by the legacy 8-second window.
- **Outdated Tracker Silent Failure**: Extensions now detect when deployed trackers lack self-view claims and flag the tracker as outdated.
- **Supabase Constraint Violations**: Runtime classifications `PROXY_LIKELY` and `MACHINE_LIKELY` are now valid enum values in Postgres.

### Verification Proof
- `npm test`: 35 test files passed, 348 tests passed.
- `npm run typecheck`: Passed with 0 TypeScript errors across all workspaces and Convex.
- `npm run lint`: Passed with 0 errors and 0 warnings across packages, apps, and workers.
- `npm run build`: Production build verified for all workspaces (`@gi/shared`, `@gi/gmail`, `@gi/mailbox`, `@gi/ai`, `@gi/search`, `@gi/agent`, `@gi/tracking`, `@gi/extension`, `@gi/tracker`).

---

## [0.1.0] — 2026-09-24

### Detailed Changes

#### Added
- **`apps/extension`**: Added `SelfViewDeduplicator` with multi-tier source priority (`MESSAGE_EXPANDED` / `MESSAGE_LOAD` > `ROW_INTERACTION`).
- **`apps/extension`**: Added unit tests in `apps/extension/src/content/self-view-dedupe.test.ts`.
- **`packages/shared`**: Added `PublicExtensionSettings`, `toPublicSettings()`, and `GET_PUBLIC_SETTINGS` runtime message schema.
- **`packages/mailbox`**: Added Dexie v4 migration with `resultId` index on `ai_jobs` table.
- **`packages/tracking`**, **`workers/tracker`**, **`convex`**: Added `ClickClassification` (`RECIPIENT_LIKELY`, `SELF_LIKELY`, `MACHINE_LIKELY`, `UNKNOWN`) and `classifyClick()` / `classifyClickEvent()`.
- **`apps/extension/manifest.json`**: Added `"https://*/*"` to `optional_host_permissions` for custom remote AI endpoints.

#### Changed / Refactored
- **`packages/tracking`**: Updated `deriveTrackingStats()` to increment `clickCount` only for `RECIPIENT_LIKELY` clicks; exposes `pixelLoadCount` and `possibleOpenCount`.
- **`workers/tracker` & `convex`**: In `handleSelfView` / `recordSelfView`, retroactively reclassifies correlated clicks within the self-view window to `SELF_LIKELY`.
- **`convex/tracking`**: Replaced `.take(200)` truncation with unbounded `getAllEventsForEmail()` collector while maintaining O(1) incremental counter updates.
- **`packages/ai`**: `AIJobQueue.enqueue` accepts `bypassCache`, `signal`, and `timeoutMs`, aborting provider requests on timeout and preventing late cache writes.
- **`packages/agent`**: `startSummaryJob` and `startDraftJob` pass `bypassCache: Boolean(input.force)`, enforce in-flight job ownership, and populate `resultId` on draft completion.
- **`apps/extension`**: Content script requests `GET_PUBLIC_SETTINGS` and isolates API tokens to background service worker.

#### Fixed
- **Thread ID Promise Equality Bug**: In `InboxSdkAdapter`, resolved canonical thread ID before destruction check, fixing `this.currentThread?.threadId !== threadView.getThreadID()` promise-vs-string bug.
- **Non-Thread Route Stale State**: Cleared `this.currentThread = null` when navigating to non-thread views (`inbox`, `search`, etc.).
- **Unchecked Router Goto**: Properly awaited `Promise.resolve(this.sdk.Router.goto?.(...))`.
- **Reinspection Timestamp Mutation**: In `message-self-view.ts`, preserved original `expandedAt` timestamp across view mutations during `reinspectActive()`.
- **Row Triage False Self-Opens**: Screened row interaction targets in `sent-status.ts` to ignore clicks on stars, checkboxes, action buttons, and chips.
- **Draft Status Resolution Race**: In background `GET_AI_JOB_STATUS`, checked `job.resultId` first before falling back to draft fingerprint search.
- **Bare Catches in Extension**: Replaced silent catch blocks in InboxSDK handler registration with structured bounded debug logs.

### Verification Proof
- `npm test`: 28 test files passed, 251 tests passed.
- `npm run typecheck`: Passed with 0 TypeScript errors across all workspaces.
- `npm run lint`: Passed with 0 errors across packages, apps, and workers.
- `npm run build`: Production build verified for all workspaces (`@gi/shared`, `@gi/gmail`, `@gi/mailbox`, `@gi/ai`, `@gi/search`, `@gi/agent`, `@gi/tracking`, `@gi/extension`, `@gi/tracker`).
