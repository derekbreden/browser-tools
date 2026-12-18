# Asking Google what to charge

What a person gets today when they ask Google "how much should i charge for ...", who is asking, and what the best existing tools still leave undone. Gathered on 17 December 2026.

Derek's words that set it off:

> "I would like a clearer picture of what 'how much should I charge' means in terms of what we can most accurately estimate about the user's needs and what it means in terms of what the user actually gets, in terms of software-engineer/design involvement, what step on that totem pole."

## Looking at it

`index.html` is the study. It loads `data.js` beside it, so open it through a local server:

```sh
python3 -m http.server 8794 --bind 127.0.0.1 --directory research/charge
```

Then visit <http://127.0.0.1:8794/>. The same two files are also a private Claude artifact, [Asking Google what to charge](https://claude.ai/artifact/4sKqSAp8kKNx34iUwokUVa), which opens on a phone.

## The pole

[pole.md](pole.md) is the scale every page was scored with: seven steps from strangers' replies (0) to a calculator that thinks ahead (6), with the tests that separate them. The study adds a second direction: how much the thing knows about the person asking.

## What is here

- `evidence/first-pages.txt`: the first page of Google for 25 searches, captured from a signed-in Chrome in Lincoln, Nebraska. Every page opened with Google's own AI answer.
- `evidence/pageone-*.json`: each of the 198 results placed on the pole, with whose question it answers, who made it, what stands in the way and what it leaves the person to work out.
- `evidence/rivals-*.json`: a separate hunt for the strongest tools anywhere for five groups of work, 75 pages in all, and what none of them do.
- `evidence/askers-*.tsv` and `askers-*.json`: 558 Reddit posts with "charge" in the title, read in full and coded: who the price is for, where they are, what they ask for, what they fear, whether they state their costs. The posts themselves are not stored; each row starts with the post id, which opens at `reddit.com/comments/ID`.
- `evidence/census.json`: what Google suggests for 20 ways of asking what to charge, two letters deep for the main one: 7,239 searches, 618 kinds of work.
- `briefs/`: the instructions each reader followed, so the same study can be run for one kind of work in a few minutes.
- `collect_suggestions.py`, `collect_posts.py`: the two collectors. `build.py` joins the evidence into `data.js`.
- [first-screens/](first-screens/README.md): who arrives for photo pricing, what the tool's first screen holds today, and three other first screens drawn beside it as forms and text.
- [first-screens/designed/](first-screens/designed/README.md): the same first screen drawn three ways as working pictures: a viewfinder, an inked panel and a data graphic.

## Reading it

- Google's results were tuned to Lincoln and to a signed-in account. Other people see different pages.
- Readers scored tools from the page and its script without operating them. Six of the highest were opened by hand and were consistent with their scores.
- The askers are people willing to ask strangers on Reddit, in the communities the archive would return. Sixteen communities timed out, among them the ones for logo design, video editing and baking.
- Suggestions carry no counts. Nothing here says how often each search is made.
