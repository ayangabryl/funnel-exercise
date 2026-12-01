# Reference funnel teardown

Source: `https://britequant.com/q8dLy5`, served from `/lander/page/`. Captured 2026-11-30.

The stack is static HTML with Alpine.js 3 and Collapse, Mux Player, PostHog through 11 separate tracker scripts, the Meta Pixel, intl-tel-input 18, Flickity and Montserrat from Google Fonts.

## Journey

| Step | Page | Gate | Content after the gate | Exit |
| --- | --- | --- | --- | --- |
| 1 | `index.html` | 516s of main video (60s in the test config) | Quote headline, "Check availability", a 10-spot grid counting down to "Hurry! Only N spots", **GAIN ACCESS**, a "secure" badge image | `registration.html` plus an `addtocart` postback |
| 2 | `registration.html` | 110s of video and a countdown | "Don't stop here", then a form: first name, last name, email, phone (intl-tel-input), consent checkbox, honeypot, hidden tracking fields. Below it, "Total users / Total made $ / Average per user" counters and an "Explore potential" day slider | POST `register.php`, then `thankyou.html?ret_code=` |
| 3 | `thankyou.html` | 50s of video | "Please watch this video in full", then a modal: "I understand that phone verification is required to get access", then **CONTINUE** | Hold page or broker auto-login, depending on `ret_code` |

Shared behaviour:
- A muted preview loop at 1.75× playback (steps 1 and 2; step 3 has the main player only).
- Seeking is blocked: any jump of more than 2s snaps back.
- "Click to turn on sound", which starts the main video.
- A resume prompt (continue or start over).
- A "N other people are watching" counter.
- URL parameters (`pixel`, `acc_id`, `utm_campaign`, `adset_name`, `ad_name`) written to cookies.

## Weaknesses

### Conversion

- **Nothing above the fold tells people what this is.** The first screen is a muted video and a pill saying "ACCESS PENDING / WATCH TO UNLOCK". The value proposition stays hidden until 8m36s of playback.
- **Nothing shows honest progress.** Visitors can't tell how long the video is or how many steps remain. The progress bar shows `(time / duration)^0.6`, so it races ahead early and crawls at the end.
- **The headline is a quote in all caps.** It is hard to scan on a phone and has no subject or proof.
- **The urgency signals are fabricated:**
  - The "watching" count adds `Math.random()` every tick.
  - The spot countdown is driven by a timer.
  - "Total users" starts at a hardcoded 834 and "Total made" at $18,028,639, both incremented at random.
  - The "Explore potential" slider adds a fixed $20 per day to a $250 deposit.

  These sit next to a results disclaimer that says figures are not typical. That is both a trust risk and an ad-policy risk.
- **Consent is hidden and pre-checked.** The `tc` checkbox sits in a `hidden` div with `tc: true` as its default, so people "consent" without seeing it. That is a GDPR/TCPA risk.
- **The form puts four inputs in one block.** The loading copy, "may take up to 30 seconds", adds anxiety exactly at the moment of commitment.
- **Step 3 asks for consent without explaining it.** It says verification is "required" but not why or what happens next.

### Performance

- **A loader hides the whole page.** The JS-gated preloader keeps `main` hidden until Alpine initialises, so the largest content can't paint before JavaScript runs.
- **About 12 synchronous `<script>` tags in `<head>` and `<body>`.** PostHog is split across 11 files, plus the settings and brand-replacement scripts.
- **Render-blocking assets:** the Google Fonts stylesheet (Montserrat, 100–900, italics) and two blocking CSS files.
- **The Mux Player bundle (about 250KB transferred, measured from jsDelivr) loads up front** on steps 2 and 3, before any tap.
- **Flickity loads on pages that may not need a carousel.**
- **Unpinned CDN versions** (`alpinejs@3.x.x`, `flickity@2`) can change without notice.
- **A collapse animation on reveal** causes layout shift (CLS).

### Accessibility

- **Zoom is disabled:** `user-scalable=no, maximum-scale=1.0`. This fails WCAG 1.4.4.
- **All-caps body copy and status text.**
- **The sound overlay is visually hidden but clickable,** so the tap target is invisible.

## Walked through in a browser (iPhone 12 Pro viewport, 2026-12-01)

What the funnel actually shows, step by step. No form was submitted.

- **Step 1, first screen.** A muted preview fills a 4:5 portrait crop (390×488); the burned-in captions survive the crop. A "Click to turn on sound" overlay, a "N other people are watching" bar, then an "ACCESS PENDING / WATCH TO UNLOCK" pill. Nothing says what the product is.
- **Step 1, unlocked.** A quote in capitals ("The first AI that helps anyone navigate markets… You set your approach and you decide"), "Check availability", a fake "checking spots" animation, a 10-seat grid ("Hurry! Only 5 spots available"), GAIN ACCESS, and a row of security-vendor badges (McAfee, VeriSign, Symantec, GeoTrust) that certify nothing on the page.
- **Step 2.** The *same 13-minute video restarts from 0:00*, labelled "FINAL STEP!" although a third step follows. After the gate: "Don't stop here! Take the next step now", three arrow graphics, four inputs, the phone country preset by IP, and no visible consent box. Below: "Total users / Total made $18,0xx,xxx / Average per user" ticking up, and an "Explore potential" slider.
- **Step 3.** The *same video restarts again* ("Please watch this video in full"), a resume prompt, then a modal: "I understand that phone verification is required to get access", CONTINUE.

## What the video says (transcript: `docs/vsl-transcript.srt`)

| Time | Section |
| --- | --- |
| 0:00 | Hook: a 19-year-old's story; "access to technology" is the gap |
| 1:12 | Narrator; the founder who lost his savings to a fraudulent broker; ex-quant team |
| 2:05 | "Deep Blue" and the early test results the video claims |
| 3:00 | How the AI is said to work |
| 3:55 | A 250-person beta for ordinary people |
| 4:25 | Objections: regulated brokers, money stays in your broker account, withdraw any time, stop-losses |
| 5:55 | Cost: a $300 minimum deposit; you act on each signal within 30 minutes |
| 7:02 | **How selection works:** register (name, email, phone, country) → a call within 20 minutes in business hours → a 5-minute interview → an account manager |
| 8:36 | Gate opens; the video keeps selling urgency (250 spots, 72 hours) |
| 10:15 | Eligibility: 18+, English-speaking countries with a regulated broker, available to answer the call |
| 10:45 | "Click the button below and register… keep your phone nearby" |

Findings that change the design:

1. **The conversion that matters happens after the form: the phone call.** The video repeats "you must answer that call" five times, yet step 3 says only "phone verification is required". Step 3 should be built to get that call answered.
2. **The same video restarts on every step.** Continuing it instead lines up with the gates: 8:36 + 110s lands on "register with your name, email, phone and country" (10:26–10:45), and +50s lands on "keep your phone nearby" (11:00–11:40).
3. **Eligibility is only stated at 10:15.** Saying it before the form saves leads that would be rejected anyway.
4. **The video makes performance claims (85% accuracy, 374%, $500 → $1,247).** The page should not repeat them; the results disclaimer already contradicts them.

## The seats mechanic, exactly (read from `index.html`, 2026-12-01)

It is a conversion device, not an accident, and it mirrors the video's script ("250 spots", "72 hours").

1. At the gate, the page shows the quote and one button: **Check availability**. A micro-commitment before the real ask.
2. Tapping it shows a 10-seat grid and "Checking available spots". Four seats flip to **taken**, one every 1 to 2 seconds (`1000 * (1 + Math.random())`). A staged reveal.
3. The other six flip to **free**, "Hurry! Only 6 spots available" appears, and **GAIN ACCESS** slides in.
4. From then on a timer takes one more seat every few seconds (faster once five or fewer remain) until **1** is left. It never reaches zero.

None of it reads real data: `totalSpots: 10` is hard-coded and the countdown is a `setTimeout` loop. The "N other people are watching" bar starts at 12 and adds `Math.floor(Math.random() * 3)` every 3 seconds.

Why it works: scarcity and loss aversion, a visible "others are taking these" cue, and a two-tap commitment ladder (check, then gain access).
Why it is a risk: the numbers are invented. That conflicts with the page's own results disclaimer and with ad-platform rules on misleading urgency, and a visitor who reloads sees the same ten seats again.
