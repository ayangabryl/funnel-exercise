# Tools and workflow

How this funnel was made, which AI tools were used, and what each one did.

## Workflow

1. **Research.** The original funnel was read from its source and walked through in a browser at phone size (no form was submitted). Its video was transcribed locally so that every line of copy and every timing on the page comes from what the narrator actually says. The result is [`teardown.md`](teardown.md).
2. **Design before code.** Directions were drawn as live HTML on a local design canvas and reviewed there. Several were explored and set aside before one was approved; every screen and state of the approved direction was then drawn (phone and desktop) before any production code was written.
3. **Build.** The approved design was built as one Astro page from small parts: one component per view, one script per job, copy and timings in configuration, and form rules shared by the browser and the server.
4. **Test.** Scripted runs in a real browser with real video playback cover the whole journey, the drag gestures, returning visits, an expired hold, and a stress run (a 320px screen, very long names, hostile input, a full beta, failing endpoints, a double tap). Each deploy was also checked by hand on an iPhone, and what that found was fixed.
5. **Measure.** Lighthouse was run against the live URLs of the original and the redesign, on mobile and desktop. The reports are in [`reports/`](reports).

## AI tools

| Tool | What it did |
| --- | --- |
| Claude Code | Wrote and edited the code, ran the build, the tests and the deploys, and drafted the documentation. A second review model was consulted at each change of approach and before the work was called done. |
| Seenry (design skills, canvas and reference library) | The design process: the token system and type, spacing and radius scales; the local canvas on which screens were drawn, rendered and checked for contrast, overflow and tap-target size; the icon set, fetched with its licence recorded. |
| transitions.dev skill | Four transition patterns used as shipped: text swap, quiet number change, streaming text and error shake (`src/styles/transitions.css`). |
| emil-design-eng skill | Review rules for motion and gestures: animate transform and opacity only, press feedback, velocity-based commit, resistance at a boundary, pointer capture. |
| whisper.cpp (local) | Transcribed the video from its audio track ([`vsl-transcript.srt`](vsl-transcript.srt)). |
| ffmpeg | Cut the short silent opening clip and its poster frames from the video stream. |
| Playwright with Chrome | Drove the funnel in a real browser for the scripted tests, including touch drags and video playback. |
| Lighthouse | The four performance reports. |

AI-generated images were tried during the design exploration and rejected. None is in the product: the only imagery on the page is the client's own video.

## Decisions worth knowing

- **The original's backend is never called.** Its register endpoint, hold endpoint and postback URL were read but not used, and no form was submitted on the original.
- **Nothing on the page invents a number.** The spots count and the hold come from the server. The count starts from an assumed seed and then follows real registrations.
- **The film's performance claims stay in the film.** The notes on the page name the points the narrator makes; they do not repeat accuracy figures, example returns or the deadline.
- **Consent is visible.** The original hides and pre-ticks it.
- **Tracking keeps the original's event names,** so existing dashboards would still apply.
- **Leads are stored, not forwarded.** Sending them to a CRM is the one integration left to the client.
