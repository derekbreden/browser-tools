# Executable Page Checks & Structural Blind Isolation

Run on demand with `python3 studio/adjudicate.py` (or directly via `node studio/check_page.mjs`). Nothing here hooks into commits, builds, or routine edits.

## Gate 1 — Real Playwright DOM & state invariant checker

```sh
python3 studio/adjudicate.py check ../howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html --mode door-first
python3 studio/adjudicate.py check ../howmuchshouldichargefor.com/live/3d-prints.html --mode working-tool --spec /path/to/spec.json
```

Renders the target page in real headless Chromium at **mobile (375×812)** and **desktop (1280×800)** viewports and runs real assertions promoted from [lessons.json](lessons.json) and [wrenches/](wrenches/):

1. **`no-runtime-errors`** — zero uncaught `pageerror` exceptions and zero HTTP `>= 400` local asset failures.
2. **`no-horizontal-overflow`** — `scrollWidth <= clientWidth` at both 375px and 1280px.
3. **`no-layout-collisions`** — zero overlapping sibling labels/controls and zero occluded interactive controls.
4. **`wcag-contrast`** — computed WCAG 2.1 text-over-background contrast `>= 4.5:1` (`>= 3.0:1` large text) on visible headings, labels, and active interactive controls.
5. **`no-zero-cost-disclaimer`** — never displays `"after costs"`, `"after fees"`, or `"after expenses"` when cost/fee inputs are `$0` (both on load and dynamically after zeroing cost inputs).
6. **`screen1-clarity`** — zero dark-pattern gates (sign-up walls, blurred results, email traps), zero Wrench #1 Screen-1 formula bloat, and in `door-first` mode unmistakable first-step doors with zero Wrench #2 giant pre-computed total before user input.
7. **`interactive-invariants`** (via `--spec`) — declarative Playwright user-interaction checks:
   - `headlineUpdates`: flipping a consequential input updates the headline answer (no dead headline).
   - `privateCostIsolation`: editing a private cost/wage while holding selling price fixed leaves buyer-facing quote copy byte-identical with zero private leaks.
   - `savedQuoteImmutability`: saving/pinning a quote then editing trial inputs leaves the saved quote untouched.
   - `zeroCostCheck`: zeroing cost/fee inputs dynamically verifies no bogus `"after costs/fees"` copy remains.
   - `postSetupAudit`: re-runs overflow, collision, contrast, and zero-cost checks inside active workspaces after entering a door.

## Gate 3 — Structural bare-query blind-visit isolation

```sh
python3 studio/adjudicate.py brief \
  --query "3d printing cost calculator" \
  --url "http://localhost:4777/dev/howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html" \
  --prompt
```

The Gate 3 brief schema literally accepts and emits **ONLY** `{"query", "url"}`. Any extra key (`story`, `scenario`, `prompt_context`, `example`, `checklist`, etc.) or multi-line query raises `ValueError`, making story contamination (Wrench #1 / Lesson #4) impossible by construction.

## Structured wrench post-mortems

When Derek catches a defect that builders missed, record a structured post-mortem under `studio/wrenches/` and map it to the real executable check(s) that now catch it:

```sh
python3 studio/adjudicate.py wrench
python3 studio/adjudicate.py wrench studio/wrenches/wrench-001-screen1-bloat.json
```
