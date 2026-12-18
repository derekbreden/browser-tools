# Find the best thing that already exists

## Why

Derek and his agents want to be the software team for people who have only Google and a browser.
People ask Google "how much should i charge for ..." about hundreds of kinds of work. Derek has
not searched yet, and expects this:

> "your best case scenario is you find a well written article with some good advice - maybe, maybe
> some of them get to infographic level ... but I was expecting absolutely none of them to have a
> well considered 'calculator' that allows them to consider their own situation and tradeoffs in a
> way that is actually helpful to them with real numbers."

Your job is to try to prove him wrong for one group of work. Find the strongest things on the open
web that help a person decide what to charge, and say honestly how good each one is. A strong
counterexample is the most useful thing you can bring back. Do not flatter the gap and do not
invent one.

## Read first

`POLE.md` in this folder. It defines the steps you score with.

## What to do

1. Search the way the person would (the plain question) and the way someone who already knows
   tools exist would ("... pricing calculator", "... rate calculator", "... cost of doing business
   calculator", "how to price ... template", "... quote calculator"). Use WebSearch, then open
   pages with WebFetch. If either tool is not loaded, load it with ToolSearch. Also look where
   tools for a trade tend to live: marketing pages of software sold to that trade, marketplaces,
   trade associations, well known community sites, spreadsheet templates.
2. Collect 10 to 16 candidates for your group. Include the best articles too, but spend most of
   your effort on anything that takes input from the person.
3. For each tool, find out what it really does. You cannot operate a browser. Read the page, and
   when the tool is drawn by script, fetch the raw HTML with
   `curl -sL -A "Mozilla/5.0" URL` and read the form fields and the script to list the inputs, the
   outputs and the formula. Say plainly when you could not see inside a tool.
4. Score each with `POLE.md`.

## What to write

One file, `out/rivals-GROUP.json` (GROUP is given in your assignment):

```json
{
  "group": "creative",
  "found": [
    {
      "name": "what the page calls itself",
      "url": "https://...",
      "for": "which work it prices, in a few words",
      "step": 4,
      "code": "form",
      "maker": "who made it and why",
      "gate": "none | sign-up | email | payment | app install | heavy ads | ...",
      "inputs": ["each thing it asks the person for"],
      "outputs": ["each thing it gives back"],
      "defaults": true,
      "shows_working": false,
      "change_and_see": false,
      "consequences": "what it shows beyond the price, or empty",
      "takeaway": "anything they can take away and use, or empty",
      "next_tool": "any path to a next tool or step, or empty",
      "left_to_them": "one sentence on what the person still has to work out alone",
      "how_checked": "read the page | read the HTML and script | could not see inside",
      "note": "anything else worth knowing, short"
    }
  ],
  "strongest": "url of the best one you found",
  "highest_step": 5,
  "missing_everywhere": ["things none of them do that the person needs"],
  "surprises": ["anything that went against the expectation above"]
}
```

`defaults`, `shows_working` and `change_and_see` are `true`, `false` or `"unknown"`.

## Rules

- Facts only. Every claim about a page comes from that page as you saw it today. If a page would
  not load, leave it out or mark it unseen.
- Do not copy passages. Describe in your own words; a quoted phrase stays under 15 words.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in this folder and write only your one output file. No subagents.
- When the file is written and is valid JSON, reply with three lines at most: how many you found,
  the highest step reached and by what, and the one thing most worth Derek's attention.
