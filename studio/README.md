# How we build product families

**The lead owns the moment a working draft becomes a design opportunity.** Take the journey personally. Preserve the working version. Give designers the freedom to begin again. Decide what earns a place in the product and what another team should try.

From browser-tools with [howmuchshouldichargefor.com](https://github.com/derekbreden/howmuchshouldichargefor.com) and [bomcad](https://github.com/derekbreden/bomcad) beside it, use Python 3.12+, Git and Node with the saved commits available locally.

```sh
python3 studio/round.py build
```

Open the local address it prints. **The work** starts with the person's words. Pick an entry and follow the ad or situation. **Compare** puts real interfaces on the same case. Tap a design name to work at full size. **Review** contains the lead’s judgment. **What travels** connects an observation to a different job and a way to disprove it. **Run a round** makes separate assignments for a chosen entry. Keep review material out of a cold visit.

Open the [Christmas study](cases/meal.html) for an example of the decision itself. The viewer and its examples run from disk. Source links may need the network. The proposed ads are local previews. The assignments are briefs for agents working on the project, with the lead responsible for commissioning and judging the work. The viewer neither sends tasks nor buys ads.

## Search-led families

Use [From the search to the next visit](search.md) for each round. The viewer reads the same steps. Open **Search to landing**. Select the family and click the actual search. The new tab shows the result alone. Follow the visible headline. A clean reader gets this visit before seeing the team’s reasoning. When a family supplies captured competing Google results (`"serps": "serps.json"` in its manifest), the studio also builds an offline competing-SERP entrance (`visits/<family>/<route>/serp-<i>.html`) where a cold reader can click a rival, reformulate the query, or enter our landing page, and respects `"device": "desktop"` vs. `"phone"` across briefs. For team review, **See ad and opening together** puts the promise (or competing SERP), original and revision side by side. **Trace the decision** shows sources, alternate intent, the ad, competing Google results, recorded blind visits, opening observations, the changed case and return, an attempted swap with a neighboring ad and what to refine. Open **Record a visit** to download a separate record for each version and reader. Retain de-identified evidence in the owning study. A completed form grants no approval.

### When one tool asks for another tool’s answer

In the built studio, open **What travels** → **When one tool asks for another tool’s answer** → **Try both directions**. The two searches start from their proposed ads. Three editable moments show a round trip. The bake sale below them tests the principle on the pricing calculators.

1. **Find the missing decision.** Look for an input the visitor came to learn. Follow its wording back through discovery. Give the second search a complete promise, an unaided visit and an outcome it can deliver alone.
2. **Find the smallest useful connection.** At the point of need, compare a direct answer alone, an optional visit with a prepared starting point and separate experiences. A direct turkey query gets a per-person rule. A host already knows the size of the table. Neither needs a directory.
3. **Name what belongs to whom.** Record source, unit, scope, assumption and owner. A guest count can suggest how many eat turkey. A shopper can correct the subset without changing the whole meal. A package being compared becomes part of dinner only by choice. A private pickup note stays with its dish.
4. **Prove each direction.** Follow both ads, then try the trip from each end. Inspect the destination before accepting, back out, apply a result, change the original inputs and reopen a save. Compare the actual shopping note, checklist and invitation. If only one direction helps, keep only that one. Return an unresolved question to research.

A worked pair in [lessons.json](lessons.json) carries a study and two directions keyed by existing searches. The studio puts the other exact visit, the handoff and the replay in the decision notes and lead’s brief. Independent readers still receive one unprompted entrance. Keep the calculation and visual treatment in the family. A study can cross projects without a shared interface or a shared customer record.

### Start from the research

Run discovery across collections and real situations first. Select an explicit slice broad enough to include plausible misses. Exact phrases can have multiple sources. For example, to include host and guest searches around one holiday:

```sh
python3 research/discovery.py friendsgiving thanksgiving
python3 studio/round.py research 'friendsgiving|thanksgiving' /tmp/holiday-research
```

The second command takes the last committed notebook and creates a new folder with source observations, a proposed theme and a row per distinct phrase. Commit new evidence to the notebook before using it. Keep the saved archive revision so a later sample can be compared even when the family’s checkpoint predates this research. Record external evidence and unfamiliar cases in the linked family study. A pattern describes a sample, never the entire market.

1. **Consolidate.** Fill in the theme’s scope, shared facts, split, rival and groups. Try to disprove it with the people on either side of the handoff. See the [dinner map](cases/dinner-theme.json).
2. **Separate.** Keep one row per selected wording with a group and the exact arrival id. Move remaining phrases to the theme's outside list with a Hold, Redirect or Pass and a reason. Give each retained row a need, alternative reading, promise, ordered scan of visible elements, change, handoff and return, neighboring swap and next experiment. See the [dinner cases](cases/dinner.json). Keep observed reactions distinct from the team's predictions.
3. **Pair.** In the family manifest, set `theme` to the relative theme file and keep the terms path relative to that file. Use the arrival format below or the existing ad inventory. Preserve the exact display path, visible advertiser, headline, description and landing. Set an experiment's optional `entry` to the named version to try from the map. The original checkpoint stays first in comparisons. Keep an alternate standalone build alongside it using `copies` with a new destination mapped to its source path or a saved path and revision. Set `working` to true on a copy to try its local source in a working export. The [browser examples](cases/browser.json) include both.
4. **Try the result.** Use the working export while developing. Build again with the saved revisions for judgment. Review any wording missing from the sample or destination. The report lists each decision, proposed headline, destination and unresolved trial. Use **Follow all 14 steps** for the selected wording. Use **Run a round** for team briefs, including different readers for the ad and search alone. Give the phone reader a clean session and the selected page or result only. A directory link exposes team material.
5. **Finish and transfer.** After improving a candidate, revisit it with fresh readers. Preserve the decision and reversal condition in the family study, plus an actionable question for another family. Run the neighboring terms that could be affected by a shared change. Use the actual changed work to improve the next commission.

```sh
python3 studio/round.py build /tmp/holiday-review
python3 studio/round.py report /tmp/holiday-review
```

**Worked split.** “How to plan xmas dinner” can start with a menu for eight, a shopping list and a schedule. “What to bring to a christmas potluck” needs a contribution that travels. A host’s plan is a poor answer for the guest. Keep “what do i need for xmas dinner” open until groceries and equipment have been tested against each other. An invitation about an oven can be the next chapter of that same meal with no search ad at all.

## Where decisions live

| Scope | Decision and owner | What the next team receives |
| --- | --- | --- |
| Portfolio | The lead follows [discovery](../research/DISCOVERY.md) across everyday activities, compares alternatives and decides where developer attention would help. | A sourced job, a strong rival and a reason to investigate, try or leave it with someone else. |
| Family | A family lead groups searches by the work people carry between decisions. | Shared facts, vocabulary and promises. Each distinct arrival gets its own opening. |
| Experience | A team owns one decision from first contact to the next occasion. | A runnable checkpoint, working alternatives, judgments and unresolved evidence, kept in the project that owns them. |
| Shared method | The lead who found something tests it with another family. | A question, a worked contrast, a limit and the next place to look. Keep a change local when it only works here. |

A family can span choosing a curtain, measuring it and giving a hemmer a note. The buyer asking about packs and the person holding a tape need different first screens. A search for teaching soccer positions offers weak evidence for a late substitution. Start that study from the touchline. An entry can also be a message, a half-finished file, or an event. Preserve that origin.

## Run a round

### Find the work worth doing

Pair a researcher, designer, engineer and the specialist most likely to notice the wrong assumption. Vary the expertise with the decision. Follow real accounts through the event before the search, what the person has in hand, whose promise constrains them and what happens after they leave. Record the exact indexed phrase separately from the interpretation and proposed ad. Reserve unfamiliar cases.

Try the strongest existing tool and the ordinary workaround on the same materials. Follow the output into the next person's hands. A good specialist, pencil or a message can win. Save the reason and pursue an adjacent unmet need. The question behind a family is what someone could accomplish if skilled developers took their particular problem seriously.

### Recognize and preserve the checkpoint

The lead opens every relevant route from its real starting point on phone and wide screens. For search, read the exact query, visible advertiser, headline, description and destination in order. Before touching the landing, point to the thing the visitor came to do. A menu is evidence of a dinner planner. A holiday illustration alone leaves the question open. If an invented story is needed to explain the landing, reopen discovery or change the opening.

Change a consequential fact. Read the actual reply, picture, file or print that leaves the page. Reopen it, change the circumstances and look for a plausible wrong answer. Fix a broken promise first. When that path is credible and worth retaining, **the lead approves it as a checkpoint and opens the design question without waiting for another request**. Tests establish specific behavior. They cannot settle whether the experience deserves to survive.

Preserve the exact runnable commit and assets, the entry, representative inputs, expected consequences, known limitations and the question still open. Keep an unaltered copy for the next comparison. Record what works independently of the layout. The lead may accept a narrow slice while leaving other routes open. Checkpoint acceptance authorizes local exploration within the assignment. It makes no decision about publication, spending or outreach.

### Commission alternatives

Give separate designers the same person, promise, constraints and outcome. One begins with the evidence alone, free of the current interface and the other proposals. Ask what they expect a stranger to notice and do first, what becomes easier, and where the approach should lose. Build the smallest working journey capable of proving them wrong. If two answers ask the person to do essentially the same work in the same order, commission a different idea.

Use the [window study](../research/atelier/review.html) to see the range. A room can teach the tape placement. A keypad can keep pace with repeated measurements. A field guide can help someone choose a starting point on a bare wall. Each can lose to the planner for a different need. A sign someone prints and a conversation with a buyer pose entirely different design problems. Choose the number, media, gestures and visual language for the job. Keep the strongest ordinary alternative in play. Throw away all the new attempts if warranted.

### Challenge the whole experience

Use the [family quality standard](../bars/top-of-the-pole/README.md) and [pricing team's independent procedure](https://github.com/derekbreden/howmuchshouldichargefor.com/tree/main/bars/top-of-the-pole/checks). The lead alone assigns independent agents. Separate the following perspectives. Preserve first responses before teaching anyone what to look for.

- **Designer and engineer** read every visible item, in order, including the picture before a scroll. Say what each suggests, what happens on the first gesture and where someone might confidently leave with the wrong answer. Verify the actual output and its reopened state at both widths.
- **Fresh phone reader** gets only the exact search and the opening, or the situation for an off-search entry. Give them the page directly. Capture the unprompted reaction, then a prediction, then use. Keep the ad, examples of success, internal review, rival designs and prior conversations away.
- **Separate journey reader** follows the actual proposed ad. Capture what it led them to expect before the next click. Compare where the two visits part company. A first reader who saw the earlier version cannot supply a new first impression.
- **Independent visual critic and a different challenger** read the picture and try an unfamiliar case. Attack the assumption all designs share. Hand the result to someone with only the information the recipient would have. Reopen after one fact has changed. Check what should remain, what needs remeasurement and what should be private.
- **Lead** asks what the team failed to discover, what the person would look for next and what they might confidently misunderstand. Resolve consequential errors and bring fresh eyes to the revision. Keep AI observations, mechanical checks, human outcomes and hypotheses distinct.

### Make the choice and reopen it when necessary

Show the best case for the original, the new work and the workaround on the same facts. Choose the experience you would hand to this person. Name the cost of that choice, a failure no passing count can excuse, and what would reverse the decision. Advance a specific use, combine and retest the whole journey, retain the checkpoint or reopen the brief. When a fresh attempt is needed, extract the baseline again. Give a new designer the failed assumption without handing them the rejected screen.

The product owner carries the chosen experience through the family’s publication procedure when release is in scope. Keep the prior runnable version. A broken promise sends the affected path back to the last trusted choice. After release, look for an actual outcome, a later occasion and what the person chose then. Reopening a saved plan demonstrates restoration. Voluntary return requires evidence of another occasion. Leave an unmeasured question open and work on the next promising job.

### Improve both the family and the method

Keep a short decision beside the work. Include the arrival and promise, preserved facts, competing approaches, the first wrong belief, what a change did to the output, the disposition, its limits and the next test. Link the actual trial. Use [the pricing comparison](https://github.com/derekbreden/howmuchshouldichargefor.com/tree/main/research/bake-sale) and the [curtain trials](../research/atelier/review.html) as examples of different forms.

Carry one observation to a different activity while the team can still change the work. Try to break it there. Bring the exception back. Where the new question has changed what a team does, add or revise its entry in [What travels](lessons.json). Keep the situation and counterexample beside it. Retire guidance that fails. Keep specialist details local and move a lasting change in how we work into this procedure. Never turn a successful visual treatment or a number of alternatives into a house requirement.

For example, photography exposed a quote that stayed at $100 while editing time changed. Swap the shortest curtain drop to the other side at the same 89 inches. The note and picture have to change. Back at the bake sale the seller’s costs can change at the same $2.50. The private margin changes, the customer sign stays put. The stronger question is **who needs to see which difference?**

## Use the evidence again

Run commands from browser-tools. Each export writes to a new directory. No command checks out an old revision over shared work.

```sh
python3 research/discovery.py --studio
python3 studio/round.py start late-goalkeeper /tmp/keeper-brief
python3 studio/round.py fresh browser /tmp/window-baseline
python3 studio/round.py fresh pricing /tmp/price-baseline
python3 studio/round.py build --working
python3 studio/serp.py import-bomcad ../bomcad/.local/visits/Max-0yIeKd/visit.json /tmp/max-serp.json
python3 studio/serp.py replay /tmp/max-serp.json /tmp/max-replay.html
python3 studio/adjudicate.py agreement runs.json
python3 studio/adjudicate.py seeded judge-reports.json
```

- **Competing SERP & blind-visitor replay.** Use `studio/serp.py` (or `python3 studio/round.py serp ...`) to capture live Google results via Mac Chrome (`capture`), match whole-word sponsored offers (`check-offer`), import Bomcad `visit.json` runs (`import-bomcad`), or render standalone offline replays (`replay`) highlighting the earliest unresolved stop. Families can attach `"serps": "serps.json"` in their manifest and optional `"sources": "sources.json"` in `theme.json` for family-owned Keyword Planner samples.
- **AI adjudication & real ↔ hypothetical intake.** Use `studio/adjudicate.py` (or `python3 studio/round.py adjudicate ...`) and [adjudication.md](adjudication.md) on demand for blind multi-judge agreement, seeded-flaw detection benchmarks, structured "wrench" post-mortems promoted into permanent test cases, and the 6-source real-circumstances ↔ hypothetical loop.

- **Return to discovery.** A lesson's optional discovery entry names a stable notebook job and an unresolved test. The selector shows the current disposition, even when an existing specialist wins. Use a topic after `--studio` to filter. Record new evidence as a revisit in the notebook under its own procedure. A proposed follow-up by itself does not change the disposition.
- **Start a family.** The brief uses merged observations and revisits. Keep the source evidence and edit the proposed arrival for this situation. It starts as a field example with no ad. Replace the evidence reference with a rendered study for the reader. A genuine search entry supplies `kind: "search"`, the exact words and an ad array of headline, body and display path, with advertiser and host on the family. Keep separate wording even when the destination is shared.
- **Save the checkpoint.** Commit the working experience and assets in the owning project. Register its manifest in [the catalog](catalog.json) with the path to that project relative to browser-tools. Use a unique lowercase id, title, full checkpoint commit, paths in that commit, source, and arrivals as below. A pack can also group families. The [browser pack](cases/browser.json) reads existing search and ad pairs. The [pricing pack](https://github.com/derekbreden/howmuchshouldichargefor.com/tree/main/research/studio) checks suffixes against the pricing archive.
- **Compare.** Keep studies in separate folders. Add them to `studies`, with `revision` pointing at the commit containing them. Add an experiment keyed by arrival or shared job with named views, question, preserve, risk, decision, retry and evidence. Optional replays supply a label, a hint and per-view paths. A query or fragment appends to a view, a full relative path selects a dedicated copy and an asterisk supplies the common value. Keep replay inputs out of the regular calculator's saved work.
- **Try a new approach.** Fresh extracts only the checkpoint files, byte for byte, before offline link adjustments. Serve the pricing site's live directory at its expected root when using a raw copy. A working build uses local manifests and in-progress study folders with saved checkpoints. A normal build uses the saved study revisions. For a sibling project, record the commit containing its manifest as the catalog entry’s revision. A studio checkout can then replay a comparison even if that project has moved on. Update the reference when adopting a new round. The export itself is portable.

Minimal example for a new project, with a real commit and local files to be supplied by its owner.

```json
{
  "id": "crochet",
  "title": "Crochet",
  "checkpoint": "<full commit>",
  "paths": ["index.html", "study.html"],
  "source": "study.html",
  "arrivals": [{
    "id": "blanket-rounds",
    "kind": "field",
    "words": "Will this color finish the next stripe?",
    "context": "The blanket grows outward. There are 34 grams left.",
    "action": "Try the next stripe",
    "label": "Constructed example",
    "challenge": "What if every round takes more yarn?",
    "page": "index.html",
    "evidence": "study.html"
  }]
}
```

For questions about portability, route references or clean copies, run `python3 -B studio/test_round.py` on demand. The common layer owns review and provenance. The family owns its code, experience, evidence and terms. No build hooks or live dependencies are required by the products.
