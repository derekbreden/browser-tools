# Building browser tools

Build browser tools that let someone arriving from a search finish their real job without friction, dark-pattern gates, or wasted trips back to Google.

- **Quality bar:** Follow the single canonical [Top of the pole](../howmuchshouldichargefor.com/bars/top-of-the-pole/README.md) standard (reconciled Way 7: zero dark-pattern gates; match Screen 1 to what the visitor holds — direct `working-tool` when inputs are obvious, or 2–3 recognizable zero-friction starting doors when domain inputs like "grams" are unfamiliar; keep secondary capabilities progressively disclosed).
- **Workflow (3 stages):** Use [studio/search.md](studio/search.md) and [studio/README.md](studio/README.md) on demand for new products or substantial redesigns: (1) Search language & job split, (2) Working checkpoint + genuinely different spikes, (3) 3-gate check & release.
- **Verification (3 gates, on demand — never a per-edit or commit hook):**
  1. Run real Playwright DOM/state assertions (`python3 studio/adjudicate.py check <page> --mode working-tool|door-first`) at 375×812 mobile and 1280×800 desktop.
  2. Walk every visible element and the first-input sequence cold at both widths.
  3. Run one fresh bare-query blind visit using `python3 studio/adjudicate.py brief --query ... --url ...` (structurally limited to `{"query", "url"}` only).
- **Discovery:** Follow [research/DISCOVERY.md](research/DISCOVERY.md) on demand; keep discovery evidence in `research/` and shared tooling in `studio/`.
- **Previews:** Serve local HTML/SVG via `local-url` (`http://localhost:4777/dev/...`), never `file://`.
