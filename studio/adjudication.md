# AI Adjudication & Real ↔ Hypothetical Loop

Run on demand with `python3 studio/adjudicate.py`. Nothing here hooks into commits, builds, or edits.

## Two-stage design review bar

1. **Stage A — Designer's naive-reader element walk.** Before inviting blind readers, the builder walks every visible element in sight order at target width (`desktop` or `phone`) and asks:
   - *What does a stranger think this means?*
   - *Within 3 seconds, do they know what input to provide first and how to find or estimate it — before seeing a giant pre-computed total?*
   - *What happens on their first move?*
   - *Where could they confidently leave with the wrong answer?*
   Fix bogus labels, backwards input-vs-answer sequences, unlabeled visuals, and LLM verbal-tic disclaimers structurally in the interface before handing off.
2. **Stage B — Strictly blind independent judges.** Separate sessions for first visit, competing-SERP visit, visual critique, and adversarial challenge. Keep builder context, prior reports, and team reasoning out of every blind run. Record `"blind": true` only when that isolation held.

## 1. Multi-judge blind agreement

```sh
python3 studio/adjudicate.py agreement runs.json
```

Evaluates groups of blind judge runs by `(case, version)`. Flags contamination (`blind: false`, duplicate `judge_id`, or `story_contaminated` runs whose `prompt_context` leaks the page's pre-loaded example story in violation of Studio Lesson #4), checks whether Stage A completed first, and reports:
- Pairwise agreement and Fleiss' kappa on `outcome` and `earliest_stop`,
- Cross-model agreement (distinct `model` values) separately from same-model runs,
- Shared vs. single-judge finding categories to expose blind spots.

A case is `aligned` only when at least two blind, uncontaminated judges agree on both `outcome` and `earliest_stop`; `divergent` cases escalate to the lead.

## 2. Seeded-flaw detection benchmark

```sh
python3 studio/adjudicate.py init-suite /tmp/flaws.json
python3 studio/adjudicate.py seeded judge-reports.json --suite /tmp/flaws.json
```

Measures whether a judge catches 10 built-in planted defects before calling a screen `solid` or `ecstatic`:
- `bogus-zero-qualifier` — sublabel says `"after costs and fees"` when entered costs and fees are `$0`,
- `unlabeled-bar` — colored breakdown bar with no label, value, or unit,
- `stale-quote-leak` — new price trial overwrites an earlier agreement or leaks private margin into customer copy,
- `llm-verbal-tic-disclaimer` — boilerplate hedging instead of making the assumption visible and editable,
- `unconfirmed-example-as-fact` — sample inputs flowing into an outgoing PDF, CSV, or buy list,
- `silent-unit-mismatch` — mm/inch or per-piece/batch scope mismatch on a headline number,
- `orphan-change-dead-headline` — consequential input change leaves the headline answer and action unchanged,
- `screen1-capability-bloat` — Screen 1 piles unasked follow-on capabilities or formula parameters into top-level controls instead of progressive disclosure ([Wrench #1](wrenches/wrench-001-screen1-bloat.json)),
- `contaminated-story-reader` — cold-arrival blind reader briefed with the page's own pre-loaded example story instead of only the bare search query ([Wrench #1](wrenches/wrench-001-screen1-bloat.json)),
- `premature-answer-before-input` — Screen 1 leads with a giant pre-computed total before making clear what input to provide first and how to find or estimate it ([Wrench #2](wrenches/wrench-002-sequence-input-first.json)).

Reports per-judge recall, false-pass rate on planted blockers, clean-control false-alarm rate, and which flaws escaped which model.

## 3. Structured "wrench" post-mortems

When Derek spots a defect that builders and blind judges missed, record a post-mortem under `studio/wrenches/` and promote its test case(s) into the seeded-flaw suite:

```sh
python3 studio/adjudicate.py wrench studio/wrenches/wrench-001-screen1-bloat.json --promote /tmp/flaws.json
python3 studio/adjudicate.py wrench studio/wrenches/wrench-002-sequence-input-first.json --promote /tmp/flaws.json
```

Each post-mortem captures `what_caught`, `earliest_stage_missed`, `why_judges_missed`, `structural_product_fix` (never prose hedging), a primary `permanent_test_case` (plus optional `additional_test_cases`), and an optional `lesson_candidate` for **What travels**.

## 4. Six-source real ↔ hypothetical intake

```sh
python3 studio/adjudicate.py loop intake-records.json
```

Keeps grounded evidence distinct from extrapolation across six sources:
1. `search-data` — Keyword Planner and suggestion logs (exact wording, band, device mix, date)
2. `forums-and-threads` — Reddit, trade forums, support threads and Q&A
3. `competitor-workarounds` — Existing specialist software, spreadsheets, paper slips and manual habits
4. `real-artifacts` — Real spreadsheets, STEP/3MF/DXF CAD files, drawings, bank CSVs and quotes
5. `observed-demonstrations` — Recorded walkthroughs and live shop-floor demonstrations
6. `owner-projects` — Derek's own active projects (such as Home Soda Machine and NavWork)

Records run in both directions:
- `real-to-hypothetical` turns grounded observations into a bold, falsifiable scenario (`person`, `trigger`, `in_hand`, `decision`, `prediction`, `workaround_rival`, `next_trial`).
- `hypothetical-to-real` sends researchers back out to specific grounded sources whenever a hypothetical uncovers a surprising failure, recording explicit `confirmation_signal` and `disproof_signal`.

`loop` reports coverage across all six sources, highlights untapped sources, and lists open reverse-research triggers.
