# From search to release (3 stages)

Use these three stages on demand when building a new experience or substantial redesign. Nothing here hooks into routine edits, commits, or builds. Keep the [Top of the pole](https://github.com/derekbreden/howmuchshouldichargefor.com/blob/main/bars/top-of-the-pole/README.md) bar and its 3-gate check in view.

## 01 · Search language & job split
Researcher / Lead

Start from exact search wording and real accounts (never invented backstories). Pull language from structured search logs and forums, identify what the person holds in their hands and who is waiting, and group phrases around shared work. Split whenever the first credible opening, unit, or promise changes. Write the honest proposed ad/opening promise and pick whether Screen 1 should open as a direct `working-tool` (universally obvious inputs) or `door-first` (2–3 recognizable zero-friction starting doors when domain inputs like "grams" are unfamiliar).

Keep the exact search wording, rival workaround, and opening promise with the family. Never stall a build to exhaustively tag every tangential regex match — record real decisions and leave the rest unassigned until needed.

## 02 · Working checkpoint & genuinely different spikes
Designer + Engineer + Insider-User triad (led by Lead)

Build one working end-to-end checkpoint (an engineering draft) first: real math, real inputs, clean progressive disclosure (secondary capabilities revealed when reached for, never bolted onto Screen 1), and a real outgoing output or next step. Preserve that checkpoint, then let a blank-canvas **Designer + Engineer + Insider-User** triad (where the Insider-User *is* the user with the product literacy to steer high polish toward the right UX for the job at hand) build 2–3 genuinely different opening or interaction spikes — varying what the visitor sees and manipulates first, not just cosmetic styling.

Try each spike personally on realistic inputs and edge cases (zero, missing, changed scope, buyer vs. seller view). Pick the winner on first-sight clarity, speed to a trustworthy outcome, and honesty — or keep the checkpoint if none beats it.

## 03 · 3-gate check & release
Lead

Verify the chosen build through the 3-gate check: (1) **Gate 1 — Executable Playwright DOM & state invariants** (`studio/check_page.mjs` / `studio/adjudicate.py check`) at 375×812 mobile and 1280×800 desktop (zero overflow, collisions, bad contrast, bogus `$0` disclaimers, dark-pattern gates, Screen-1 bloat, premature totals, dead headlines, leaked private margins, or mutated saved quotes); (2) **Gate 2 — Builder's cold walkthrough** element-by-element and input-sequence at both widths; (3) **Gate 3 — One bare-query blind visit** using a structurally isolated `{"query", "url"}` brief (`studio/adjudicate.py brief`).

Fix consequential defects directly in the interface and re-run the affected gate. Ship the winning build live, verify the live route, and record any transferable insight in [lessons.json](lessons.json) or a structured post-mortem in `studio/wrenches/`.
