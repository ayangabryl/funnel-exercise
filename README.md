# britequant funnel, redesigned

A complete redesign of the marketing funnel at `britequant.com/q8dLy5`: same journey (watch, register, confirm the call), new experience.

- **Live:** https://funnel-exercise.ayangabryl.com
- **Short version for review:** https://funnel-exercise.ayangabryl.com/?demo opens access after 45 seconds instead of 8:36, just after the first point is noted and ticked, so the whole funnel can be walked through quickly.

## The idea

The film is the hero and the page listens to it. The briefing fills the top of the screen, already moving. A blue sheet under it keeps notes: each point the narrator makes is written down as it is said, its key phrase lit, then ticked off. When access opens, the same sheet becomes the availability check, the three-question form and the call, while the film keeps playing above. The visitor never leaves the page and the video never restarts.

## What was wrong with the original

Full teardown: [`docs/teardown.md`](docs/teardown.md). The short version:

| Weakness | What the redesign does |
| --- | --- |
| Nothing above the fold says what this is: a muted video and "Access pending" | Headline, length, when access opens, "8 points, unlocked as you watch", one button |
| Three separate pages; the video restarts on each | One page; the film keeps playing while the sheet changes |
| No honest progress (the bar is deliberately non-linear) | Chapter bars, a clock, a tick per point, a button that fills as access approaches |
| Fake urgency: a "spots left" countdown and a "watching" counter driven by timers | The count comes from the server and rolls down from 250 to what is left; the spot held for the visitor counts down second by second for ten real minutes, and the count re-reads every ten seconds |
| Eight and a half minutes of watching with nothing to do | Six one-tap questions spread across the wait, the first within seconds; each stays until answered or skipped, and the answers go with the lead |
| Consent hidden and pre-ticked | A visible box the visitor ticks, with its own error if skipped |
| Four fields at once, then "may take up to 30 seconds" | One question at a time, by name, with plain errors; the lead is sent the moment it is valid |
| The call is demanded without explanation, after another 50-second wait and a tick box | Who calls, when and for how long, with the visitor's own answers; a 10-second wait that a held press skips; no tick box |
| After registering, a dead-end hold page | The visitor can go back to the film with a card about the call that stays with them |
| A returning visitor starts again | "Welcome back. Pick up at 5:02." |
| Zoom disabled, all-caps copy, an invisible tap target | Zoom allowed, sentence case, every target at least 44px |
| 21 MB and 88 requests on a phone; largest paint at 9.9s | 400 KB and 7 requests; largest paint at 1.4s |

## Performance

Lighthouse 13.6.0, run against the live URLs on 2026-12-01. Reports are in [`docs/reports/`](docs/reports). The original was measured once. The redesign's mobile figure is the median of three runs on the final build; all three scored 100, with largest paint at 1.4 s.

| | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS | Weight | Requests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original, mobile | 61 | 94 | 100 | 92 | 9.9 s | 190 ms | 0 | 21,033 KB | 88 |
| **Redesign, mobile** | **100** | **100** | **100** | **100** | **1.4 s** | **0 ms** | **0** | **400 KB** | **7** |
| Original, desktop | 69 | 94 | 100 | 92 | 4.4 s | 0 ms | 0 | 47,291 KB | 96 |
| **Redesign, desktop** | **100** | **100** | **100** | **100** | **0.5 s** | **0 ms** | **0** | **454 KB** | **9** |

How it gets there:

- The page is built ahead of time. Compressed, it ships about 19 KB of HTML with its CSS and the legal text inline, and 16 KB of script.
- The first paint is a 14 to 35 KB poster image, sized per screen and marked high priority.
- The silent opening clip (88 KB) and the streaming library (183 KB) are fetched only after the page has settled, the library as a lowest-priority prefetch that is not run until the first tap. Both are counted in the weights above.
- No layout shift: every state has its room reserved, and the font ships with a metric-matched fallback.
- Motion uses transform and opacity only.

## Design decisions

Full system: [`DESIGN.md`](DESIGN.md). Every screen was drawn and approved on a design canvas before any production code was written.

![The funnel on a phone](docs/screenshots/phone.png)

![Desktop](docs/screenshots/desktop.png)

- **Video first, as on the original.** The conversion structure that works is kept; everything around it is rebuilt.
- **One colour, one typeface.** Cobalt taken from the original's accent, white, Inter. Emphasis comes from contrast (a sentence at 62% white, its key phrase at full white), not from a second colour.
- **One button, always in the same place.** Its label, its side note and whether it is waiting are the whole interface for "what do I do now".
- **Built on tokens.** Every colour, size and duration is a named role in `src/styles/tokens.css`; components never use a raw value, so restyling the sheet means restating roles, not editing components.
- **Motion that reports state.** Words arrive as the narrator says them; a tick pops when a point is covered; the button fills as access nears; the film shrinks into the top as the form rises. Nothing moves for decoration, and all of it is off under reduced motion.
- **Mobile first.** Every phone state fits without scrolling at 393×563, which is what an iPhone shows with Safari's bars up, and at 390×664 and 360×640 (all measured on the build). It still works at 320×568, where a long list scrolls inside the sheet and the button stays put. With the keyboard up, the film gives way so the field and the button stay in view.
- **Gestures.** The sheet follows the finger: up for the notes, down to close them or the small print. A flick or 64px commits, a short drag springs back, the wrong direction resists, and the film grows or shrinks with the sheet so no gap opens. There is always a button for the same thing, and Escape works.
- **Small print inside the page.** The original's footer notice and four legal documents are tabs in the same sheet, one tap from every screen. Each holds its full text and scrolls in place; the same text has its own address at `/legal/`.
- **One weight.** Inter Medium throughout; hierarchy comes from size and from how bright the text is.
- **Desktop.** The film takes the stage; the sheet becomes a side panel with the notes always open.

## CRO strategy

1. **Say what it is in three seconds.** Headline, duration, when access opens, and how many points are inside.
2. **Reward watching.** Each of the eight points stays blurred and locked until the film reaches it, then sharpens into view: a curiosity gap that only watching closes. The ticks turn a 13-minute video into visible progress, and the button counts down honestly.
3. **Keep them doing something.** Six one-tap questions are spread across the wait, each asked while the narrator is on its subject (experience, goal, time, trust in the AI, the money worry, the $300). The first arrives within seconds, because the first minute is when people leave. Each tap is a small commitment, and the answers travel with the lead so the specialist calls someone they already know a little. A question stays until it is answered or skipped and never blocks the film or the button.
4. **A small step before the ask, and a real deadline.** "Check availability" at the unlock, as on the original, but the count is real and the pressure comes from something true: one spot is held for the visitor for ten minutes, and the clock on it never stops moving.
5. **Never stop the film.** The form rises over it; there is no page load to abandon on.
6. **Ask one thing at a time, by name.** Three questions, plain errors, the keyboard's Go key works.
7. **Never hold a ready lead.** The original makes visitors watch another 110 seconds before the form appears, then 50 more before they can confirm. Here the lead is sent as soon as the details are valid. The confirmation waits ten seconds, long enough to read who is calling, and holding the button skips even that; nobody is made to hold, which matters for older visitors.
8. **Explain the call before it rings,** so more people pick up, and show the visitor's own answers back to them.
9. **Welcome people back** to where they stopped. After registering, a card about the call stays with them while they finish the film, the way a delivery app's live activity does.
10. **Stay honest.** No invented numbers; consent is visible. This protects the ad account as well as the visitor.

Tracking keeps the original's event names (`vsl_started`, `content_unlocked`, `form_submitted` and so on), pushed to `dataLayer`, and the form carries the same campaign fields from the URL.

## Technology

| Part | Choice | Why |
| --- | --- | --- |
| Framework | Astro 7, static output | Ships HTML and CSS; no framework runtime in the browser |
| Script | TypeScript, no UI library | About 16 KB gzipped for the whole funnel, NumberFlow included |
| Video | Mux HLS: native on iPhone, hls.js elsewhere | Fetched after the page has settled, run on the first tap |
| Hosting | Cloudflare Workers with static assets, on a custom domain | Pages from the edge; the API routes run beside them. A domain of its own, because shared `workers.dev` addresses are blocked by many company and ISP DNS filters |
| Database | Cloudflare D1 (SQLite) | Leads are stored; the spots count is real |
| Fonts | Inter through Astro's Fonts API | Self-hosted, subset, preloaded |
| Motion | CSS, View Transitions, four snippets from transitions.dev, NumberFlow | NumberFlow (MIT, about 6 KB) rolls the two numbers that change: the spots left and the hold clock |
| Icons | Phosphor (MIT), inlined at build time | No icon font, no request; licence recorded in `src/assets/icons/manifest.json` |

### Code map

| Path | Holds |
| --- | --- |
| `src/config/funnel.ts`, `legal.ts` | The video, the gates, the notes, the spots, the small print: what a marketer may change |
| `src/components/` and `views/` | One component per part and per view of the sheet |
| `src/scripts/store.ts` | The state, and what it means |
| `src/scripts/action.ts` | What the button reads and does in each view, as one table |
| `src/scripts/` | One file per job: `player`, `film`, `notes`, `checkpoints`, `places`, `form`, `sheet`, `legal`, `page`, `motion`, `analytics`, `viewport` |
| `src/lib/rules.ts` | Form rules shared by the browser and the server |
| `src/pages/api/` | `register` (validates, rate-limits, stores the lead) and `places` (the count and the hold) |
| `src/lib/leads.ts` | Everything that reads or writes the leads table |
| `src/pages/leads.astro` | A private list of stored leads, opened with a secret key |
| `migrations/` | The database schema |

The longest source file is about 160 lines.

```sh
npm install
npm run db:migrate:local   # create the leads table in the local database
npm run dev                # http://localhost:4321  (add ?demo for short gates)
npm run check
npm run db:migrate         # apply the schema to the real database
npm run deploy             # build, then wrangler deploy
```

### Tests

```sh
npm run dev
npm run test:e2e            # walks the whole funnel in Chrome against http://localhost:4321
```

The test needs Google Chrome installed, because the video is H.264. It registers one lead in the local database.

### Leads

Stored leads are listed at `/leads?key=…`, where the key is the `ADMIN_KEY` secret (`wrangler secret put ADMIN_KEY`; locally it is read from `.dev.vars`). Without the right key the page answers 404.

## What is a stand-in, and what is untested

- **Leads are stored, not forwarded.** `/api/register` validates with the same rules as the form, refuses a sixth registration in an hour from one visitor, drops anything that fills the hidden bot field, treats a repeated email or phone number as the lead it already has, and stores the lead in a D1 database with the visitor's answers and campaign fields. Nothing is sent to a CRM, so nobody will call. The original's backend was never called.
- **Spots left start from a seed.** The 250 comes from the film's own script; 37 free is the assumed starting point (`PLACES_LEFT`). From there the count is real: each stored registration takes one, and while a hold runs the page re-reads the count every ten seconds. On the demo nobody else is registering, so it only moves when someone does.
- **Claims belong to the client.** The notes quote the narrator ($300 to start, one five-minute call, 250 spots, money stays in your account). The film's performance claims and its 72-hour deadline are not repeated on the page. All of it needs the client's sign-off.
- **Legal text** is the original funnel's own, kept as written with the brand name substituted: the notice from its page footer (no guarantee of results, not affiliated with the ad platforms, consent to be contacted) and its four legal pages (results disclaimer, privacy policy, terms and conditions, cookie policy). It lives in `src/content/legal.json`. The original shows no cookie banner, so neither does this.
- **How it was tested.** By script in Chrome with a phone-sized touch screen and real video playback: the whole funnel, the drags, a returning visit, a hold running out, and a stress run (320×568, a 33-character name, hostile input, a full beta, both endpoints failing, a double tap). By hand on an iPhone across several rounds: playback, the sheet drags, the small print, the call step. `npm run test:e2e` runs the main journey (see below).
- **The video's burned-in captions** are slightly cut at the edges on a phone, as on the original.

## Tools and workflow

How it was made, the AI tools used and what each one did: [`docs/workflow.md`](docs/workflow.md).
