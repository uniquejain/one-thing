# AGENTS.md: One Thing

One Thing is Unique's personal to-do app, built for heavy procrastination. It's a static page on GitHub Pages: https://uniquejain.github.io/one-thing/. Tasks are not stored here. They live in `todo.md` in the private repo `uniquejain/todo`, whose own AGENTS.md documents the file format.

## The problem it solves (read before changing anything)

Unique's problem is avoiding *starting* important tasks, not organizing them. Every to-do app they tried (Things, Todoist, Google Tasks, Markdown files) failed the same way: set up while motivated, then the list became a guilt pile they avoided opening, and they never plan or review. Design rules that follow from that:

1. **Never show the whole list by default.** Home shows one card (one task plus its tiny first step) and a brain-dump box. The full list is one tap away ("See everything").
2. **Capture in one step.** Free text in, AI splits it into tasks. No forms, dates, projects or tags.
3. **No planning.** The app picks the next card: starred first, then file order.
4. **Make starting tiny.** Every task has a ~2-minute first step, and Start is a short timer you can stop any time.
5. **Treat avoidance as information.** "Not now" asks what makes it hard and answers with a reframe, a smaller step, a split, or permission to drop it.
6. **No guilt mechanics.** No overdue badges, counts or broken streaks. Only dots for the last 7 days on which they started something.
7. **Coming back is free.** After 3+ days away: "Welcome back. No catching up needed."

Keep new features inside these rules. If a request seems to break one, ask Unique.

## Files

- `index.html`: the whole app (HTML, CSS and JS in one file, no build step, no framework).
- `todo-md.js`: `parseTodo(md)` and `writeTodo(doc)` for todo.md, plus `sameTask`. Loaded by the page and by the test.
- `test.js`: parser round-trip self-check. Run `node test.js` after touching `todo-md.js`.
- `icon.png`: the Home Screen icon.
- `README.md`: a short public description.

## Screens and flows (sections in index.html)

- **setup:** repo (default `uniquejain/todo`), file path (default `todo.md`), GitHub fine-grained token (Contents read/write on that one repo), optional Anthropic API key. Stored in `localStorage` (`onething.cfg`) on that device only. Shown when no token is set, or from Everything > Settings.
- **now:** the brain-dump form plus the card. Card actions: Start (10-minute timer), Not now (goes to why), Another one (skips for this visit only, not saved), Already done.
- **why:** reason chips (tap again to clear) plus a free-text note; either one enables "Help me with this". Reasons: unclear, waiting, big, boring, anxious, energy, unimportant. `waiting` parks the task for 3 days with no AI call. Every other reason calls the AI for `{reply, step, split}`. A new step replaces the task's step. A split marks the original as Let go and inserts up to 4 smaller tasks after it. Outcomes: try the tiny version (2-minute timer), Later today (parked 4 hours), Let it go. Every reason is appended to the task's `skipped:` line.
- **focus:** countdown timer showing the first step. Finished / Stop for now / Keep going (+10 minutes). Starting adds today's date to `meta.starts` (the dots).
- **all (Everything):** open tasks with Star, Start (jumps straight to the timer), Unpark (parked tasks only), Edit (title and step), Done, Drop. Done and Let go items are folded below with "Bring back".

## Data and sync

- All task state lives in todo.md: tasks, star, step, area, `later` (parked until, local `YYYY-MM-DDTHH:MM`), `skipped` reasons, status by section, and `meta.starts` in the trailing `<!-- one-thing: {...} -->` comment. Nothing about tasks may be stored only on the device, because Unique uses both a phone and a laptop.
- Device-only state, on purpose: keys and repo settings, last-open time (for the welcome banner), and cards skipped during the current visit.
- **Reads:** GitHub Contents API `GET /repos/{repo}/contents/{path}` on load, every 60 seconds while visible, and on focus or visibility change (if more than 15 seconds since the last sync). Skipped while a save is in flight.
- **Writes:** `mutate(fn, message)` applies `fn` to the local doc right away, then PUTs the whole file with the last `sha`. On 409/422 (someone else changed the file, for example an agent's push) it reloads, re-applies `fn` to the fresh doc, and retries, up to 4 attempts. So `fn` must find tasks by title (`find(d, title)`) and be safe to run again. Saves are queued, one at a time.
- Tasks are identified by title (case-insensitive). Renaming happens through Edit.

## AI

- Called directly from the browser: `POST https://api.anthropic.com/v1/messages` with `anthropic-dangerous-direct-browser-access: true`, model `claude-haiku-5-5`, using the user's own key. `ai(prompt)` returns parsed JSON, or `null` on any failure.
- The app must work without a key: the dump falls back to splitting on newlines and commas, and coaching falls back to a fixed reply and step.
- Prompts live inline in index.html (dump parsing, coaching). Keep the tone warm, brief and never preachy, and keep steps at about 2 minutes.

## Deploying

- Push to `main` and GitHub Pages publishes it, usually within a minute. Commit straight to `main`.
- Pages caches pages for up to 10 minutes. The app checks for a newer build on load and on focus by comparing `<meta name="build" content="N">` with a fresh copy. **On every change, bump that number and the `todo-md.js?v=N` query to match,** or users keep the old version.
- No secrets in this repo, ever. It's public. Keys are only ever typed in on the device.

## Testing

- `node test.js` for the parser.
- For UI changes, use headless Chromium (Playwright) on the local file with `api.github.com` routed to a fake that serves base64 content and a `sha`, and returns 409 on a stale `sha`. Check at 390px wide, since Unique mostly uses an iPhone.
