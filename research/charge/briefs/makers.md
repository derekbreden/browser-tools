# Who is behind these tools

## Why

Derek and his agents studied what a person gets when they ask Google "how much should i charge
for ...". Some of the tools they found are very good. Derek now asks:

> "*Where* are they? Is it like ALGD where they have multiple fronts? Or are these passion
> projects in individual verticals?"

ALGD LTD is a one-person company in Northern Ireland that uses coding agents to publish dozens of
small tools, each under its own brand and domain, across unrelated fields (spreadsheet
comparison, laser cutting, old Publisher files). From outside, each brand looks independent. You
only see the company by reading a terms page or tracing the owner.

If a tool's maker works in one field, Derek wants to learn from it. If a maker runs many fronts,
he wants to know how they repeat themselves: what stays the same from one front to the next and
what they change. Your job is to find out which is which, with evidence.

## Your list

`list-N.txt` in this folder (N is given in your assignment). Each line is one site, the best step
it reached on our scale (4 is a bare form, 5 a considered calculator, 6 a complete one), where we
saw it, and the page.

## For each site, find out

1. **Who runs it.** The legal entity or person, and where. Read the footer, About, Terms and
   Privacy pages. Then search the web for the entity or founder (company registries, LinkedIn,
   Product Hunt, GitHub, Indie Hackers, press). Say "not found" when you cannot tell.
2. **Why the tool exists.** What they sell or how they are paid: software for that trade, a
   marketplace, ads, a course, supplies, nothing.
3. **When it started.** The earliest date you can evidence for the site and for the tool.
4. **What else they run.** Other tools on the same site (count them) and other sites or brands by
   the same owner. Look for a tools index, a sitemap (`/sitemap.xml`), sister brands named in the
   terms, and the same owner on other domains.
5. **How it repeats.** If there is more than one tool or front: what is the same each time
   (layout, formula, wording, the call to sign up) and what changes (the trade, the defaults, the
   units). Open two or three of their other tools to see. One or two sentences of your own.
6. **Signs of how it was built.** Anything on the page or in the source that shows an AI app
   builder, a shared template, or many pages published in a short burst. Give the sign, not a
   guess.

Use WebFetch and WebSearch (load them with ToolSearch if they are not loaded). For raw source use
`curl -sL -A "Mozilla/5.0" URL`.

## What to write

One file, `out/makers-N.json`:

```json
[
  {
    "host": "example.com",
    "operator": "Entity or person, place",
    "operator_kind": "solo maker | small software company | marketplace | publisher paid by ads | supplier or shop | agency | large company | trade body | unknown",
    "paid_by": "what they sell or how they earn, a few words",
    "started": "earliest evidenced date for the site; and for the tool if different",
    "tools_on_site": 0,
    "other_fronts": ["other sites or brands by the same owner, with addresses"],
    "fronts": "one field, one tool | one field, many tools | one widget copied across many trades | many trades, one product behind them | many brands in unrelated fields | platform",
    "how_it_repeats": "what stays the same and what changes, or empty",
    "build_signs": "evidence of an AI builder, a shared template or a burst of pages, or empty",
    "evidence": ["addresses you relied on"],
    "confidence": "high | medium | low"
  }
]
```

`fronts` must be exactly one of the six phrases. "many brands in unrelated fields" is the ALGD
pattern: use it only with evidence that one owner runs separately branded sites in different
fields.

## Rules

- Facts only, from pages you opened today. No guessing who owns something.
- Do not copy passages. Your own words; a quoted phrase stays under 15 words.
- Do not sign up, submit a form or contact anyone.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in this folder and write only your one output file. No subagents.
- Reply with three lines at most: how many sites you traced, how many run more than one front and
  of what kind, and the one maker most worth Derek's attention.
