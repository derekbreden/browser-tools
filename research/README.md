# Browser jobs

Open the [research notebook](index.html) from disk. Only the sibling site directory is for the public host. The notebook works offline and keeps its examples in the file. Links to sources and searches open externally.

**Find a whole activity someone cares about and show what great software could help them finish.** A worked example should let another person see the possibility, try it and recognize a plausible wrong result.

## Try a search

Start with the [eight dinner searches](start.html#dinner) or [twenty curtain searches](start.html#curtains). Select the exact wording and read the proposed ad. Click the headline to try its landing page at full width or phone size. The ad uses a placeholder address. No ad is served or purchased.

Before scrolling, point to the first answer or choice that would keep you here. Make one change and check the result and any outgoing message. Open **Review** to compare your reading with the design notes, then try the changed job and the return visit. The oven request is a conversation and appears separately in the [dinner comparisons](dinner/review.html#comparisons).

## Starting a round

Open [Discovery](index.html#discoveries) for the newest study. Follow the [independent discovery procedure](DISCOVERY.md) to continue from the latest evidence. Run `python3 research/discovery.py` from the repository root for subjects that cross several question openings and leads suggested by previous research. Supply words such as `curtain drape` to look across every collection. See [the window study](index.html#discoveries/2026-12-18-1948) for a shopping question connected to a maker’s pricing problem. [Compare the twelve curtain tools](curtains/review.html#comparisons) at phone and desktop sizes. The [planner](curtains/index.html) also works on its own. Each comparison links to the exact search wording, the first sketch, a changed job, the outgoing draft and the result of reopening a saved plan.

The curtain planner is built separately from the notebook. From `research/curtains`, run `python3 bundle.py` to assemble the offline file and `node --test *.test.cjs` to check the calculations, saved cases and transfers. Changing the search mapping also needs `python3 ../build.py` for the notebook.

[Compare the nine dinner plans](dinner/review.html#comparisons) for the [dinner study](index.html#discoveries/2026-12-18-2157). Eight start with recorded searches. The ninth opens with the [guest’s oven request](dinner/index.html#oven). The comparisons show the original sketch, a changed situation, what each person reads and what happens when they reopen a plan. From `research/dinner`, run `python3 bundle.py` to assemble the offline planner and `node --test *.test.cjs` to check the examples, scheduling, shopping and saved plans. Run `python3 ../build.py` after changing the search mapping.

The [research guide](index.html#method) offers six independent questions at a time. Download a single assignment or a whole round. The sample rounds illustrate the approaches. A new investigation can start with any good source. [Searches](index.html#searches) also turns unassigned wording into a brief.

Choose opportunities independently of the product builders. Review work in parallel. The research cost should suit the question, so try a cheap example early if testing is faster than further speculation.

- Read a firsthand account, inspect the destination, or follow a real workaround. Record what the person actually has. Try a competing explanation before attributing a specific task to a broad keyword.
- Look for the strongest free counterexample. Try the identical synthetic case in both a typical search result and a specialist. Describe a change that would actually matter to this person. Keep a strong alternative in the collection, especially if it rules out a tempting generic product.
- Record where the trial stopped. A homepage promise, live preview, independently reopened export, destination acceptance, physical print and voluntary second visit are different observations. Collect hands-on timing separately from full input-to-output processing time. Favor small local jobs under a minute on one modest machine.
- Keep the example synthetic and disposable. Include a normal case and an error that survives an apparently successful export. Give a fresh tester the input, task and tool first. Keep the answer key for the review.
- For repeat use, record the next occasion and what was actually chosen. A later return to that job and a new job discovered through the result are both useful. Report no opportunity to return separately. An agent cannot stand in for a real person here.

## Saving evidence

Dated discoveries live in `rounds/`. The initial cases are in `evidence/`. An existing record like `shirt-tally` is a worked example. Use a stable, descriptive id. Two search terms promising the same output generally share a record. Split a case when a different input or destination changes the correct result. Keep the person, trigger, input, usable output, signal with primary sources, rival, hypothesis, difficult test, plausible return, bounded workload and suggested wording distinct.

The four states express the next action. Use `try` for a concrete head-to-head experiment, `look` for a missing piece of evidence, `served` for a strong alternative and `built` for a team tool under development. A new example or better evidence can change a call.

`observations.json` connects exact measured wording to records. Each optional check describes what was tried, what happened and which follow-up could change the decision. Keep broad proxy terms clearly labeled. Add reusable examples in `examples.py` as filename and content pairs. `inquiries.json` holds open questions only. Replace finished questions with new ones in their approach, including questions from entirely different subjects.

Rebuild the notebook from this directory with `python3 build.py`. It uses the standard library. Changes to the rendered copy alone will be lost. Search for the id in the [notebook](index.html) or append its fragment, for example [the shirts case](index.html#job/shirt-tally).

## Search evidence

[Searches](index.html#searches) counts distinct phrases across all samples. The [sample list](index.html#method) gives source counts and collection methods. A Google suggestion records wording on one collection date. A Keyword Planner row can supply a monthly band. The CSV keeps those observations separate. A blank band belongs to a suggestion.

New searches in `searches/suggestions/` join these collections on build. For example, the [buttonhole suggestions](index.html#searches?set=suggestions-2026-12-18-buttonholes) lead to separate sewing and knitting trials. A case’s “Searches tried” lists queries used in research, which may differ from the phrases Google suggested.

[The first batch](index.html#searches?set=plain) includes all 20,149 distinct suggestions in the [original question map](plain-questions/index.html). Choose any of 80 openings or type one in the search box with the filters cleared. Family cards include the original grouping, interpretation, possible software and next question. The 1,696 families were assigned by model readers. Search frequency cannot be inferred from their size.

[The pricing opening](index.html#searches?opening=o05) has 259 suggestions across 19 families. Of these, 191 continue the exact opening and 68 use different wording. Each phrase is assigned to its first opening, so the shared babysitting question appears under “how much should I” and in the overlap disclosure. This leaves 192 exact continuations in the first collection. [Starts with](index.html#searches?q=how+much+should+i+charge+for&view=prefix) finds 1,654 across collections. Any order checks each word of the selected opening separately. The family CSV uses only the first batch. The phrase CSV has one row for each matching source.

The build reads the first collection and its family map, the [pricing study](charge/index.html) with 7,239 suggestions and the field-service collection with 7,048 suggestions. All include unexpected wording. The December 18 snapshot in `searches/` comes from the [pricing report’s source data](https://github.com/derekbreden/howmuchshouldichargefor.com/tree/b1f0f3afaaa1c3903aa14db42533786fc0b3e709/research/atlas). It includes 4,212 unique suggestions from 639 prompts, the labels for exact continuations, and 1,591 US all-language Planner observations including comparison terms. Only answers actually returned by Google count as suggestions. To reproduce that snapshot from a checkout of that revision, run `python3 suggestions.py /path/to/howmuchshouldichargefor.com/research/atlas`. The normal notebook build requires only this repository.

### Keyword Planner

The archive contains the keyword, discovery group and US search band from the December 17 Google search ideas export. The first browser study contributes 60 tested phrases. The field sample adds six groups of ten supplied phrases transcribed from Google Ads Keyword Planner on December 17, 2026, using English, the United States, Google only and December 2025 through November 2026. The browser did not return a separate supplied-term row for 23 of the 60 new phrases. Treat absent rows as unknown. There are 15,183 observations and 15,180 distinct normalized phrases in these three samples. CSV exports preserve separate observations. Google groups close variants, so do not sum the bands. They do not measure ad clicks, users, purchases or retention.

To add a comparable US Planner Keyword Stats export, preview it locally with `python3 import_planner.py --help` and supply its group, date and actual period. Use `--bucket-codes` only if numbers such as 50 correspond to the UI band 10–100 for this account and export format. Confirm options against the UI and preview before repeating with `--write`. Only the normalized phrase, group and band enter the CSV. Inspect for sensitive material before saving. Keep account, campaign and customer data outside the project.

The search tabs use explicit word filters to find promising questions. A phrase without a linked card might have a synonym already researched. Test whether it leads to a different job. The earlier sample overrepresents business and workshop tasks. Preserve the other discovery approaches even when Planner shows no separate row.

## Trial provenance

On December 17 the CertFusion run used its ten-page sample with the first two names exchanged, then inspected each downloaded PDF’s text against its filename. Its page explicitly requires matching order. The downloadable school example here is an independently drawn reproduction of that challenge. Simple Label Template used 500 synthetic guests, Avery 5164, starting at label three. Reading the output showed 84 pages, four guests on the first page and all 500 in sequence. This leaves the requested stock and physical print open. The DataHacks run used the two-column shirt example with no pivot columns, then repeated with an empty quantity. No other competitor behavior is implied by those trials.

The notebook makes no network requests on its own. Run discovery rounds on demand with `python3 research/discovery.py`.
