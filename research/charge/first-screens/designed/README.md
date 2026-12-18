# Three designed first screens

The first screen of the photo pricing page, drawn three ways. Each is a working page: a finger moves the price and the picture answers. Built on 18 December 2026.

Derek's words that set it off, on the three drawings in the folder above this one:

> "none of them have the level of unique design polish I expect here - this is cookie cutter forms and text - did you not hear me say that infographic was *tier one* on the totem pole? You haven't gone up a step, you went sideways, and did what an engineer with bootstrap does instead of what a team of design and engineer and interchangeable-third-leg does."

## Looking at it

`index.html` hangs the three beside a photograph of the screen the page opens on today. Wide, all four are in a row; narrow, one at a time; on a phone the chosen screen fills the page. `three.gif` shows the three being moved in step and `three.jpg` is a still. The same page is a private Claude artifact, [What to charge: three designed first screens](https://claude.ai/artifact/DvBWRh35QBdGe8beJ2LggH), which opens on a phone.

```sh
python3 -m http.server 8798 --bind 127.0.0.1 --directory research/charge/first-screens/designed
```

`film/` remakes the moving picture after a screen changes. It needs Google Chrome, the Playwright in `~/Developer/bomcad/web/app`, `video-python` and `ffmpeg`:

```sh
cd research/charge/first-screens/designed
for s in viewfinder ink graphic; do node film/film.mjs $s /tmp/first-screens-film; done
video-python film/compose.py /tmp/first-screens-film/_three "The viewfinder=/tmp/first-screens-film/viewfinder" "The inked panel=/tmp/first-screens-film/ink" "The graphic=/tmp/first-screens-film/graphic"
ffmpeg -y -framerate 12 -i /tmp/first-screens-film/_three/%03d.png -vf "split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" three.gif
video-python film/strip.py three.jpg "The viewfinder=/tmp/first-screens-film/viewfinder/000.png" "The inked panel=/tmp/first-screens-film/ink/000.png" "The graphic=/tmp/first-screens-film/graphic/000.png"
```

All three open on the same person and the same answer: new to paid work, in Nebraska, asked for an hour of family photos with 25 edited photos, and $100. Each has one thing to move for the price, a quiet way to say how far along you are and which state you are in, and one tap to the reply to send.

| Screen | Third leg | The picture | What you move | The reply |
|---|---|---|---|---|
| `viewfinder.html` | A camera maker | A family under a tree, seen through a camera. The exposure is the price: dark and cold below minimum wage, golden where it is fair, blown out above it | A knurled ring | The shutter hands over a print with the reply on it |
| `ink.html` | A cartoonist | A parent asks; the photographer's speech bubble is the reply, with the price in it | A price tag hanging on a line of real prices | Tap the bubble |
| `graphic.html` | A data journalist | Every published price is a dot on one ruler, the state's own ringed and named | A red line across the dots | A slip slides up from the bottom |

"Third leg" is our reading of Derek's phrase, which he has not confirmed: the person beside the designer and the engineer, who changes with the job.

## Where the figures come from

`facts.js` holds every figure the three draw, and the few rules they share, so they agree with each other. `facts.build.mjs` writes it from the tool's own data:

```sh
node research/charge/first-screens/designed/facts.build.mjs
```

- **Prices people starting out asked**: 13 Reddit posts, from `site/charge/family-photos/rates.js`.
- **Published prices**: 306 photographers' own pages for a family session, six per state, read on 17 December 2026, from the same file. Each dot knows its city, its site and whether the photos are included.
- **The five hours**: planning 30 minutes, driving 30, setting up and shooting 75, sorting 20, editing 125, delivering 20. These are our own estimate.
- **Minimum wage and mileage**: `site/charge/data.js`. In Nebraska, $15 an hour and 76 cents a mile, so the job pays minimum wage from $87, or $90 at the nearest five dollars.
- **Where each kind of person starts**: `suggest` in `facts.build.mjs`. In Nebraska that is $100 just starting, $150 after a few paid shoots and $450 as a business.
- **The reply**: `reply` in the same file writes the words to send.

## Reading it

- These are first screens. Nothing under them is built, and none of them yet does what the page at `site/charge/family-photos/` does further down.
- A model drew each one, then looked at it as photographs and under scripted drags, and dragged each one and opened its reply in the artifact in Chrome on the Mac. Nobody has held one on a phone, and none has been tried in Safari.
- Each screen's words for what is fair at a price ("fair for a first job", "a fair first price") are that screen's own rule, laid over the real prices.
- The three count Nebraska differently: the viewfinder counts the 5 photographers whose price includes photos, the other two all 6 who publish a price.
- The viewfinder's family are flat figures without faces. Its ring and the graphic need 640 pixels of height and scroll below that; the inked panel fits down to 640 by shrinking its two people.
- In the inked panel the parent never reacts to the price, and the line of prices doubles at each mark with only the numbers to say so.
- The graphic is dense at phone size, with all 306 dots across one phone's width, and neighbouring city names share a label.
- Copying works where the browser allows it. Where it does not, the viewfinder and the inked panel select the reply so it can be copied by hand, and the graphic asks the person to select it.
