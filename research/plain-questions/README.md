# Plain questions

What people type into Google when they start an ordinary question, sorted by the kind of help each search calls for. Almost none of them names a tool.

Derek's words, 17 December 2026:

> "people don't realize they're asking for software nor do they have any idea just how amazing and complete that software could be - but when look at the broadness of what the ask of google, I think there is a nearly infinite opportunity there to learn about people's needs --- and none of that rests an explicit ask for software"

## Looking at it

`index.html` is the map. It loads `needs.js` beside it, so open it through a local server:

```sh
python3 -m http.server 8793 --bind 127.0.0.1 --directory research/plain-questions
```

Then visit <http://127.0.0.1:8793/>. The same two files are also a private Claude artifact, [What people ask Google](https://claude.ai/artifact/Bn4KgSL8CbqyZcbtjL4g8Z), which opens on a phone. Filter by the kind of help, by area of life, by how the search begins, or by any word. Each family opens to show what is going on for the person, what complete software for them could be, what they are likely to ask next, and every search in it.

## What is here

- `collect.py` asks Google's suggestion service for each of 80 openings ("how much should i charge for", "what size", "when should i" ...), alone and followed by each letter a to z. `suggestions-2026-12-17.json` is that day's answer for the United States in English: 2,160 lookups, 20,149 different searches.
- `sorting/` records how the searches were sorted. `brief.md` is the instruction every reader followed, `prep.py` splits a collection into 16 batches under `in/`, `validate.py` checks a finished batch, and `out/` holds each batch's families (`fam-NN.json`) and where every search went (`assign-NN.tsv`). Sixteen Claude Fable 5.2 readers each read one batch in full.
- `build.py` joins the collection and the sorting into `needs.js`.

## Reading the numbers

- Suggestions are what Google offers to finish a search. They come from what people type, and they carry no counts. Nothing here says how often a search is made.
- The 80 openings were chosen by hand. Other openings would show other needs.
- The families, the kind of help, the area of life and the notes on each family are a reading of the searches by a model. Nobody was interviewed and no search result was opened.
- The same need can show up under several openings. Filter by area of life to see it across them.

## Collecting another day

```sh
cd research/plain-questions
python3 collect.py suggestions-YYYY-MM-DD.json
python3 sorting/prep.py suggestions-YYYY-MM-DD.json sorting
```

Give each batch in `sorting/in/` to a reader with `sorting/brief.md`, point `RAW` and `COLLECTED` in `build.py` at the new file, and run `python3 build.py`.
