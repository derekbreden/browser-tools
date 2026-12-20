# How we build product families

**The lead owns the moment a working draft becomes a design opportunity.** Take the journey personally, preserve a working checkpoint, try genuinely different spikes when warranted, and verify the winner through real browser checks and one clean bare-query blind visit.

From `browser-tools` with [howmuchshouldichargefor.com](https://github.com/derekbreden/howmuchshouldichargefor.com) and [bomcad](https://github.com/derekbreden/bomcad) beside it, run on demand:

```sh
python3 studio/round.py build
```

This builds a self-contained review directory under `.local/studio-.../` (gitignored) from live sibling checkouts (no hardcoded Git SHA pinning required; optional `revision`/`checkpoint` fields still work for archived snapshots) and prints its live `local-url` (`http://localhost:4777/dev/...`).

- **The work** starts with the person's search words or situation.
- **Compare** puts competing designs side by side on the same case.
- **What travels** tracks cross-family lessons from [lessons.json](lessons.json).
- **Search to landing** follows the [3-stage search flow](search.md): (1) Search language & job split, (2) Working checkpoint & genuinely different spikes, (3) 3-gate check & release.

## Search-led families

Start from exact wording in structured search sources (`python3 studio/round.py research '<pattern>' <dir>`). `intake.py` reads structured CSV/JSON directly from `research/searches/` and treats theme prose, term notes, and unassigned phrases as optional metadata — adding a new vertical or competing spike takes minimal config and never crashes on untagged regex matches.

When a family supplies captured competing Google results (`"serps": "serps.json"`), the studio also builds offline competing-SERP entrances (`visits/<family>/<route>/serp-<i>.html`).

## Three-gate check (canonical standard)

The single canonical quality bar lives in [howmuchshouldichargefor.com · Top of the pole](https://github.com/derekbreden/howmuchshouldichargefor.com/blob/main/bars/top-of-the-pole/README.md) and its [3-gate check procedure](https://github.com/derekbreden/howmuchshouldichargefor.com/tree/main/bars/top-of-the-pole/checks):

1. **Gate 1 — Executable Playwright DOM & state checks** (`studio/check_page.mjs` / `python3 studio/adjudicate.py check`): real headless Chromium assertions at mobile (375×812) and desktop (1280×800) for runtime errors, horizontal overflow, layout collisions/occlusions, WCAG contrast, zero-cost disclaimers, Screen-1 clarity (`door-first` vs `working-tool`), and declarative interactive invariants (`headlineUpdates`, `privateCostIsolation`, `savedQuoteImmutability`).
2. **Gate 2 — Builder's cold walkthrough:** inspect every visible element in sight order and verify the first-input sequence within 3 seconds at both widths, plus zero/missing inputs, buyer handoff, and saved-state return.
3. **Gate 3 — One bare-query blind visit:** generate a structurally isolated brief containing ONLY `{"query", "url"}` via `python3 studio/adjudicate.py brief --query ... --url ... --prompt`, making story contamination impossible by construction.

## Commands (on demand)

```sh
python3 studio/round.py build
python3 studio/round.py report <built-dir>
python3 studio/round.py research '3d printing cost' /tmp/print-research
python3 studio/round.py check ../howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html --mode door-first
python3 studio/adjudicate.py brief --query "3d printing cost calculator" --url "http://localhost:4777/dev/howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html" --prompt
python3 studio/adjudicate.py wrench
python3 studio/serp.py capture "3d printing cost calculator" --device desktop --out /tmp/serp.json
python3 -B studio/test_round.py
```

See [adjudication.md](adjudication.md) for full details on Gate 1 checks, Gate 3 bare-query briefs, and structured wrench post-mortems in `studio/wrenches/`. Nothing here hooks into commits, builds, or routine edits.
