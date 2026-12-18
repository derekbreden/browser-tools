# Sorting real Google searches into kinds of need

## Why

Derek and his agents are setting out to be the software development team for people who have
only Google, a browser and maybe some files. His point, in his words:

> "people don't realize they're asking for software nor do they have any idea just how amazing
> and complete that software could be - but when look at the broadness of what the ask of google,
> I think there is a nearly infinite opportunity there to learn about people's needs --- and none
> of that rests an explicit ask for software"

So we collected what Google itself suggests when a person starts typing an ordinary question
("how much should i charge for", "what size", "when should i" ...). These are real searches.
Almost none of them asks for a tool. Your job is to read one batch of them and sort them
faithfully, so Derek can walk through people's needs. This is learning, not picking winners:
do not filter, rank or judge which are worth building.

## Your input

`in/batch-NN.txt` in this folder (NN is your batch number, two digits). It holds five openings.
Each starts with a line like `### o07 | how much should i charge for`, followed by one search
per line as `index<TAB>search text`. Indexes restart at 0 for each opening. Suggestions drift:
many lines will not start with the opening, and some are noise (song lyrics, games, other
countries, celebrities). Sort every line anyway.

## What to write

Two files in `out/`, then run the checker.

### 1. `out/fam-NN.json`

```json
{
  "o07": {
    "families": [
      {
        "id": "F1",
        "name": "Pricing home baking to sell",
        "area": "Work and side business",
        "kind": "yours",
        "recurs": false,
        "situation": "Someone has started selling cookies, bread or cakes to neighbours or at a market and has to name a price for the first time.",
        "could_be": "They enter what a batch costs them in ingredients, how long it takes and what they want their hour to be worth, and see a price per item with the profit at that price. It could go on to show how many they must sell to pay for the mixer.",
        "next": "How many do I need to sell to make this worth my Saturday?"
      }
    ]
  },
  "o23": { "families": [ ... ] }
}
```

For each opening, make between 6 and 24 families. A family is a group of searches where the
same kind of help would serve the person: the same job with a different subject. "What size
furnace do I need", "what size mini split do I need" and "what size air compressor do I need"
are one family (sizing equipment to a space or load). "What size turkey for 10 people" belongs
with "what size cake for 20 people" (food for a number of people), not with the furnace. Prefer
several clear families over one vague one, and give noise its own families instead of forcing
it into a real one.

Fields:

- `id`: `F1`, `F2` ... unique within the opening.
- `name`: plain words, sentence case, at most 60 characters, no full stop. Name the need, not a
  product. Good: "Pricing home baking to sell". Bad: "Bakery pricing calculator".
- `area`: exactly one of
  `Food and cooking`, `Health and body`, `Pregnancy and babies`, `Kids and school`,
  `Pets and animals`, `Home and repairs`, `Yard and garden`, `Cars and driving`,
  `Money and taxes`, `Work and side business`, `Government and legal`, `Travel`,
  `Tech and devices`, `Shopping and clothes`, `Celebrations and holidays`,
  `Hobbies and making`, `Sports and fitness`, `Games and entertainment`,
  `Relationships and feelings`, `Facts and trivia`, `Other`.
- `kind`: exactly one of
  - `fact`: one answer serves everyone who asks (how many ounces in a gallon, how old is a
    celebrity, what day is Thanksgiving, how long are dogs pregnant).
  - `yours`: the right answer depends on the asker's own numbers, sizes, dates, place or things
    (what size furnace do I need, how much should I charge for cookies, how much do I need to
    retire, when should I plant garlic, how far along am I).
  - `decide`: a choice between options where the better one depends on their situation (is it
    worth fixing a transmission, is it cheaper to lease or buy, should I refinance).
  - `steps`: getting it done takes a sequence, a plan, a form or a checklist (what to do when a
    parent dies, how to plan a baby shower, how to fill out a W-4, what to bring to the DMV,
    how to start a lawn care business).
  - `wrong`: something is not working, or might be wrong, and they want to know what it is or
    how to fix it (why is my dishwasher not draining, how do I know if my alternator is bad).
  - `other`: not a need of these kinds: entertainment, celebrities, lyrics, game walkthroughs,
    finding a website or account, wordplay, or suggestions that wandered off the opening.
- `recurs`: `true` when the same person will plausibly need this again on a schedule, each
  season, each year or each time they do the activity (changing a furnace filter, fertilizing a
  lawn, pricing each new job, filing taxes). `false` for a one-time need.
- `situation`: one sentence, at most 420 characters, on what is going on for the person: what
  just happened, what they have in front of them, what they are trying to get done. Write it
  from the searches themselves. Do not invent statistics.
- `could_be`: one or two sentences, at most 420 characters, on what a complete piece of software
  for this person would do. Say what they bring (their numbers, sizes, dates, their town, a
  photo, a file) and what they leave with (a number, a schedule, a printable sheet, a file).
  It runs in a browser with nothing to install and no sign-up. Be specific to this family: a
  sentence that would fit any family is a failure. Leave it as an empty string `""` when the
  honest answer is a fact, entertainment, or a doctor, lawyer or another person: do not propose
  tools that diagnose illness, give legal advice or stand in for a human in grief or a
  relationship.
- `next`: the next question this person is likely to have once this one is answered, in their
  words, at most 420 characters. Empty string when there is none worth naming.

Write in plain concrete English. No marketing words (seamless, powerful, unlock, effortless,
simply, just, easy), no exclamation marks, no em dashes.

### 2. `out/assign-NN.tsv`

One line for every search in your batch: `opening id<TAB>index<TAB>family id`, for example
`o07<TAB>0<TAB>F1`. Every index of every opening must appear exactly once. Work down the input in
order so you do not skip lines. Do not rewrite or include the search text.

### 3. Check it

Run `python3 -I validate.py NN` from this folder (NN without a leading zero is fine). Fix what it
reports and run it again until it prints a line starting with `OK`.

## Rules

- Read every search. Do not sample.
- Work only in this folder. Read only your own batch file. Write only your two output files.
- No web access, no subagents, no other files.
- When the checker prints `OK`, reply with that one line and nothing else.
