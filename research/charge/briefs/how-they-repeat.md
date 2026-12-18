# How does this maker repeat itself?

## Why

Derek and his agents are setting out to build many small, excellent browser tools for people who
arrive from a Google search. A study of pricing calculators turned up makers who already run many
fronts. Derek's words:

> "if we have more ALGDs then we need to dig deeper and see how they are rotating their mirrors."

ALGD LTD is a one-person company that uses coding agents to publish dozens of small tools, each
under its own brand, across unrelated fields. "Rotating their mirrors" means: what a maker keeps
the same from one front to the next, and what they turn to face the new field.

You are given one maker, or one group of makers. Find out, with evidence, how they repeat.

## Read first

- `../charge/POLE.md`: the seven-step scale for how much was built (0 strangers' replies up to 6 a
  calculator that thinks ahead).
- The five tests for whose side a tool is on: (1) the tool is working on screen when the page
  opens, with no button to press first; (2) everything it will ask is visible from the start, no
  wizard that hides what is ahead; (3) the whole result shows without an email, account, phone
  number or payment; (4) nothing covers it, no ad over the tool and no article to scroll through
  first; (5) what it offers next is for the person.
- Your maker's entry in `out/makers-*.json` (search for the host), which holds what is already
  known.

## Find out

1. **Every front.** All brands, sites or product lines the maker runs: name, address, field, when
   it started, how it is paid. Use footers, About and Terms pages, sitemaps, studio pages, the
   same owner on other domains, company records, Product Hunt, GitHub, press.
2. **What stays the same.** The stack, the page outline, the wording, the way money is asked for,
   the kind of tool.
3. **What turns.** What they change per field: the name, the defaults, the units, the examples,
   the data, the language.
4. **Pace.** How fast fronts or pages appear. Use sitemap dates, registration dates, archive
   captures.
5. **How they choose.** Any evidence of how they pick what to build: public notes, posts,
   repositories, keyword patterns in titles. Say "not found" if none.
6. **How good the results are.** Pick three of their tools from different fronts. For each, give
   the pole step and go through the five tests from what the page and its source show. You cannot
   operate a browser, so say so and mark anything you could not see.
7. **What we could take.** Specific things worth copying into another field, each one concrete.
8. **Where they are weak.** What a person arriving from Google would be let down by.

Use WebFetch and WebSearch (load with ToolSearch if needed) and `curl -sL -A "Mozilla/5.0" URL`
for raw source and sitemaps.

## Write

Two files in `out/` (NAME is given in your assignment):

- `deep-NAME.json` with keys `maker`, `fronts` (list of objects: `name`, `url`, `field`,
  `started`, `paid_by`), `stays_the_same` (list), `turns` (list), `pace`, `how_they_choose`,
  `samples` (list of objects: `url`, `step`, `tests` as five true, false or "unseen" values,
  `note`), `worth_taking` (list), `weak` (list), `evidence` (list of addresses), `confidence`.
- `deep-NAME.txt`: at most eight plain lines a busy person can read: who they are, how many
  fronts, what stays, what turns, pace, quality, the two things most worth taking, the main
  weakness.

## Rules

- Facts only, from pages you opened today. Mark guesses as guesses or leave them out.
- Do not copy passages. Your own words; a quoted phrase stays under 15 words.
- Do not sign up, submit a form or contact anyone.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in this folder and write only your two output files. No subagents.
- Reply with two lines at most.
