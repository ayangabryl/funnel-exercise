# DESIGN.md

Read this before changing any UI. Update it when a decision changes.

## The idea

The film is the hero and the page listens to it. The briefing fills the top of the screen, already moving. A blue sheet under it keeps notes: each point the narrator makes is written down as it is said, its key phrase lit, then ticked off. When access opens, the same sheet becomes the availability check, the form and the call, while the film keeps playing above. The visitor never leaves the briefing.

## Product

- **Audience:** paid-social traffic, about 90% on phones, often on slow connections. Curious about AI-assisted trading, and sceptical.
- **The one job of each step:**
  1. Watch: get the film playing with sound, then keep it playing to the gate (8:36).
  2. Details: a completed lead (name, email, phone, consent).
  3. Call: agreement to the verification call.
- **Voice:** plain, calm, specific. Sentence case. No exclamation marks, no invented numbers.

## Rules that are not up for debate

- One action per screen, always the same button in the same place.
- Every phone state fits the screen without scrolling, down to 360×640.
- Nothing on the page invents a number. Spots left and the hold come from `/api/places`.
- Consent is a visible box the visitor ticks. It is never pre-ticked or hidden.
- No logo: the brand is set in type.
- No serif type, no highlighter colours, no generated imagery.

## Tokens

Source of truth: `src/styles/tokens.css`. Components use roles and scales only, never a raw colour or pixel value.

| Role | Value | Used for |
| --- | --- | --- |
| `--color-sheet` | cobalt `#2440e6` | The sheet. Taken from the reference's indigo accent, pushed to a cleaner blue |
| `--color-film` | ink `#0b0f1e` | Behind the film and the page |
| `--color-text` | white | All text on the sheet |
| `--color-text-dim` | white at 62% | The part of a sentence that is not the key phrase |
| `--color-action` / `--color-on-action` | white / deep cobalt | The one button |
| `--color-wait` | white at 16% | The button while it waits |
| `--color-alert` | red `#c8102e` | The ring on an invalid field, on its white ground only |

- **Type:** Inter Medium, one weight, self-hosted through Astro's Fonts API. One headline size (`--text-headline`, 24 to 38px), two lines. Hierarchy comes from size and from how bright the text is.
- **Emphasis:** by contrast in the same colour. A sentence sits at 62% white and its key phrase rises to full white.
- **Space:** 4px grid, 4 8 12 16 24 32 48 64 96.
- **Radius:** 8 (checkbox), 16 (button, field), 28 (sheet), full (pills, ticks).
- **Touch targets:** 44px minimum; the button and fields are 60px.

## Layout

`src/styles/layout.css` owns how the film and the sheet share the screen.

- **Phone:** the film takes what the sheet leaves, capped at 4:5 so the video's burned-in captions are not cut more than on the reference. From the form onwards the film drops to its full 16:9 frame.
- **Keyboard open:** the film gives way first, then the heading and trust line hide, so the field, its error and the button stay in view.
- **Desktop (900px and up):** the film takes the stage; the sheet becomes a 464px side panel with the list of notes always open, its content anchored to the bottom so the button never moves.

## Motion

Every animation says something about state. Nothing moves for decoration.

| Motion | Meaning |
| --- | --- |
| Words of a note arrive one by one, then the key phrase lights | The narrator has just said this |
| A tick pops | That point is covered |
| The button fills from the left | How close access is |
| Ticks ripple and the button pops, with a short vibration | Access has opened |
| The film shrinks into the top as the sheet rises (view transition) | Same page, next step, the film has not stopped |
| A field shakes | This is what needs fixing |
| A question takes the ticks' place, the answer presses in, the ticks return | A checkpoint: one tap, noted |
| The count rolls down from 250 to what is left (NumberFlow) | The server's count being read out |
| A clock and a ring count down every second | The hold on the visitor's spot being used up |
| A blurred, locked point sharpens and its circle rings | The film has reached that point |
| The button fills slowly by itself, or fast under a held finger | The call step's short wait, and the way to skip it |
| A dark card lands above the trust line | Registered: the call is next, and it stays in view while the film plays |
| A label swaps through a short blur; changed digits cross-fade in place | The button or a clock has new information, quietly |
| The sheet follows the finger: up for the notes, down to close | Direct manipulation; a flick or 64px commits, a short drag springs back, the wrong way rubber-bands |

All of it is switched off under `prefers-reduced-motion`. The silent opening clip is skipped under reduced motion and data saver.

## Where things live

| Path | Holds |
| --- | --- |
| `src/config/funnel.ts`, `legal.ts` | The video, the gates, the notes, the spots, the small print: everything a marketer may change |
| `src/components/` | `Film`, `Sheet`, `ActionButton`, `TrustLine`, `Field`, `Consent`, `FieldError` |
| `src/components/views/` | One component per view of the sheet |
| `src/scripts/store.ts` | The state, and what it means (`accessIsOpen`, `holdSecondsLeft`, `callWaitLeft`) |
| `src/scripts/action.ts` | What the button reads and does in each view, as one table |
| `src/scripts/` | One file per job: `player`, `film`, `notes`, `places`, `form`, `sheet`, `page`, `motion`, `analytics`, `viewport` |
| `src/styles/transitions.css` | The transitions.dev snippets, as shipped |
| `src/lib/rules.ts` | Form rules shared by the browser and the server |
| `src/pages/api/` | `register` (validates, rate-limits and stores the lead in D1) and `places` (a real count, and the hold) |
| `src/lib/leads.ts`, `migrations/` | The leads table and everything that reads or writes it |
| `docs/screenshots/` | The funnel as built: phone on both sheets, and desktop |
