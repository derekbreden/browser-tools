# Independent browser discovery

**A good round changes what we would do for someone with a browser, a problem and perhaps a file.** A tester should be able to try the job and recognize the wrong answer without a briefing. A strong existing solution is useful knowledge.

Open the [latest discoveries](index.html#discoveries) or the [method and sample briefs](index.html#method). Work from this checkout on main. Research can proceed while products are being built, tested or left alone. Keep the work in research/. This repository is public. Use public references and synthetic examples. Never put real customer records, local transcripts, identifiers from accounts, or private materials here.

## Pick up a round

Run `python3 research/discovery.py` from the repository root. It suggests fresh questions, a lead from Planner and a prior conclusion worth challenging. The selection changes when a round lands. Previously linked phrases and reasoned passes leave the rotation. Untouched siblings stay available. The topics and word cues used for rotation are examples of fruitful territory. The full corpus remains in [Searches](index.html#searches). Search existing cases for synonymous inputs, outputs and destinations before spending time.

Follow several independent lines in parallel as capacity permits. Include an area far from the last round and look outside the archive. Try a missing feature after an update, a hobbyist's table, a receiving system's rules, a long tutorial, a recurring complaint or an everyday choice. Look for people who never asked for software. Compare what each route reveals. Reach beyond the examples and expand the samples when a new audience or way of asking is promising.

The selector pairs a short question with an actual longer suggestion when available. Test whether the added words change the unit or the thing that must stay fixed. For example, [sewing and knitting](index.html#discoveries/2026-12-18-1759) share a question about spacing buttonholes. One yields marks in centimeters. The other needs whole stitches. Try a case where the total still adds up but a required position moves. Search for the unit people buy or use, such as curtain packs.

When delegating, only the main agent spawns agents. Include that rule in every assignment and have each report directly to the main agent. Assign separate problems or an independent attempt to disprove a finding. The main agent reconciles evidence and saves the round. Use only Derek’s Chrome on this Mac for web pages, in temporary tabs opened for this work. Leave his tabs and accounts alone. If Chrome is unavailable, check the saved evidence, reopen known synthetic exports or test a different local case. Record the level of evidence actually reached.

## Find the thing that changes the answer

- Start with what just happened, what's already in hand and who or what must accept the result. Find a primary source. A suggested phrase can lead there. Its presence alone tells us little about frequency or intent.
- Try the obvious result and a strong free specialist on comparable synthetic inputs where possible. Follow the result through export. Separate page claims, previews, downloaded contents, verified use at the destination, and physical tests. A competitor’s explicit input assumptions matter.
- Change one plausible detail. State what a correct result must preserve. Include a small test someone else can repeat. Favor local files, clipboard or a few values, no API dependency, modest resource use and under 60 seconds of processing. Distinguish a proposed workload from measured time.
- Record what we should do next and what evidence would reverse that call. A further occasion is a hypothesis. Only a person's later, voluntary choice is evidence of return. Don't wait for that to explore unrelated jobs.
- Improve the next search. For instance, a surprising success from a specialist might justify looking for more specialist names before labeling a category poorly served. A search sample that keeps returning the same crowd suggests changing how we find people.

## Leave a usable result

Use one file named `research/rounds/YYYY-MM-DD-HHMM.json` for the local Chicago start of the round. Follow the first [worked round](index.html#discoveries/2026-12-18-1400). Keep names unique. Store an ISO timestamp with UTC offset in `at`, a short `title`, the transferable `lesson`, and the following arrays as applicable.

- `jobs` holds new cases using the fields in the [research guide](README.md). Each has a one-sentence `finding`, public source links and a distinct id. Use `try`, `look` or `served`. Include a `check` object with kind, trial and next when the work supports a direct check. A `files` list of [filename, text] pairs becomes a ZIP. Include the synthetic input and an independent answer key. Keep the test separate from the key.
- `revisits` holds the existing id, a new finding, sources for that finding and the fields that changed. This updates the case while keeping prior summaries, links and query associations. Supply a complete replacement checked trial when it changes. Old round links open the current case.
- `passes` holds {phrase, reason} for actual decisions to pass on an indexed phrase. Include the reversal condition. Never mark every item in a family as covered because one question was tested. Untried suggestions stay open. When a lead stalls, seek another line. If nothing can advance, report the specific blocker instead of manufacturing a result.

Use `phrases` for exact indexed wording and `interpretation` for its relevance. Put proposed searches in `query`. The optional `searchesTried` list holds the exact public queries a researcher ran. Keep those separate from Google suggestions. To show two trial results side by side, add `comparison` inside `check` with two rows of [label, result, explanation].

A sourced discovery can have no matching suggestion. To add a new US English Google suggestion sample, save `research/searches/suggestions/YYYY-MM-DD-topic.json` with label, collected (ISO date), description of the actual method, and openings mapping each supplied opening to the list of suggestions actually returned. Keep the capture limited to public wording. This collection joins Searches on build. For Planner see [search evidence](README.md#search-evidence). Avoid creating campaigns, drafts, signups or spending money.

Rebuild with `python3 research/build.py`. Check the new round, cases and evidence against their sources. A real discovery should be reachable through the [discovery history](index.html#discoveries) and its case, and through Searches for indexed phrases. Run the selector again to confirm that work moves on. When useful, serve research/ temporarily on loopback for Chrome verification. Commit only the research paths you touched, including the rendered notebook, using Derek’s provenance rules and push to main. Keep product work separate. In the run summary, link to the round and lead with a finding that changed a decision.
