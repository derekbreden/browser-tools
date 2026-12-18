# Place each first-page result on the pole

## Why

Derek wants to know what a person actually gets when they ask Google what to charge. `serps.txt`
in this folder holds the real first page of Google for 25 such searches, captured today. Your job
is to open each result for five of those searches and say which step of `POLE.md` it reaches.

Read `POLE.md` first. It defines the steps.

## What to do

For each of your five searches, for every result listed:

1. Open it with WebFetch (load it with ToolSearch if it is not loaded). The addresses in
   `serps.txt` have no `https://` and no query string; add `https://`. For a page that draws a
   tool by script, also fetch the raw HTML with `curl -sL -A "Mozilla/5.0" URL` and read the form
   fields and script, so you can list the inputs, the outputs and what it shows.
2. Do not fight sign-in walls. Score these by kind without opening them, and say so in
   `how_checked`: a Reddit, Quora, Facebook group, forum or comment thread is `thread`; a YouTube,
   TikTok or Instagram video is `advice`, or `numbers` when its title promises figures. A YouTube
   result listed only as `youtube.com/watch` cannot be opened; score it from its title.
3. Decide whose question the page answers. The searcher is the person doing the work and naming
   the price. Many pages are written for the customer who pays ("how much does it cost to ...").
   Record `side` as `asker`, `customer` or `both`.
4. Score the step with `POLE.md`. Be strict about steps 5 and 6: use their tests.

## What to write

One file, `out/pageone-PART.json` (PART is given in your assignment), holding your five searches:

```json
{
  "Q01": {
    "query": "how much should i charge for family photos",
    "results": [
      {
        "pos": 1,
        "title": "as listed",
        "url": "as listed",
        "step": 2,
        "code": "numbers",
        "side": "asker",
        "maker": "who made it and why, a few words",
        "gate": "none | sign-up | email | payment | app install | heavy ads | ...",
        "inputs": ["only for step 4 and up: what it asks for"],
        "outputs": ["only for step 4 and up: what it gives back"],
        "left_to_them": "one sentence: what the asker still has to work out alone",
        "how_checked": "read the page | read the HTML and script | not opened, scored by kind | would not load",
        "note": "short, optional"
      }
    ]
  }
}
```

## Rules

- Facts only, from the page as you saw it today. A page that would not load gets
  `"step": null, "code": "unseen"`.
- Do not copy passages. Your own words; a quoted phrase stays under 15 words.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in this folder and write only your one output file. No subagents.
- When the file is written and is valid JSON, reply with three lines at most: how many results you
  scored, the highest step you saw and where, and how many results answered the customer's
  question instead of the asker's.
