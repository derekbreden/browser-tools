# First screens for the photo pricing tool

Four ways the tool at `site/charge/family-photos/` could meet a person arriving from Google: the screen it opens on today, and three others built for the most common person. Drawn on 18 December 2026.

Derek's words that set it off, on seeing the sixth build:

> "it seems like maybe the agent is more focused on meeting the list of capabilities, and demonstrating those capabilities - than on the experience of the from google user ... this seems kinda like a first draft of an idea, not really a cohesively designed 'from google experience' with a *realistic* (common, mode) user in mind."

## Looking at it

`index.html` shows the four phones side by side. `four.jpg` is a picture of them. The same page is a private Claude artifact, [First screens for the photo pricing tool](https://claude.ai/artifact/JrJv4WtqyrLoSRF7K1Rvg2), which opens on a phone.

```sh
python3 -m http.server 8797 --bind 127.0.0.1 --directory research/charge/first-screens
```

- **Now** is a photograph of the real tool at 375 by 812, taken by `shot.mjs`.
- **A, an answer**: what people starting out ask and what photographers in the state publish, as two bands, then one question, then a price with its reason.
- **B, a message**: the reply to send, already written, with the price inside it to raise or lower.
- **C, an instrument**: one slider over the same prices, and a sentence that follows it.

In A, B and C the three choices, the plus and minus, and the slider work. The Copy buttons and the small boxes for state and stage are drawn only.

## Where the figures come from

- **Who arrives**: `who.py` counts them from `../evidence/askers-creative.tsv` and `../evidence/census.json`. Of 17 posts about pricing a portrait session, 12 were by people on their first paid job or just past it and 3 by established photographers; 14 already had someone waiting for a reply; 11 asked for a number. Of the 77 ways Google finishes a photo pricing search, 6 say beginner and none names another stage.
- **The current page**: `measure.mjs` counts what can be read and tapped at phone size. The first screen has 114 words and 18 things to tap that can be seen. The page as it arrives is 9.4 screens long with 1,555 words and 71 things to tap; with every fold open it is 13.5 screens, 2,083 words and 121.
- **The prices**: `site/charge/family-photos/rates.js`. People starting out, 13 posts: $50, $100, $150 at the quarters. Nebraska photographers who publish a price with photos included: $275, $450, $450, $500 and $1,195.
- **The hours**: the tool's own arithmetic for an hour-long session with 25 photos, 15 minutes away, gives 5 hours of work and $11.40 of costs. The editing time in it is still our own estimate.

## What came after

Derek could not judge between A, B and C: "this is cookie cutter forms and text". They are what an engineer makes alone. The same first screen, drawn as three working pictures, is in [designed/](designed/README.md).

## Reading it

- The askers are 17 posts on Reddit. Nobody who typed the search into Google was asked.
- The price band for people starting out rests on 13 posts.
- The word and tap counts under A, B and C are counted by the page itself from what each drawing shows.
