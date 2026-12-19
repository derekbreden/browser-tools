# File tools

Open [the start page](site/index.html) from disk or serve `site/` as the root of a static HTTPS site. The pages share a name and navigation. Each tool has a direct URL and can be the first page someone visits. No installation, build, login, remote script, analytics or upload service is required. The name is provisional.

| Entry point | Input | Useful result |
| --- | --- | --- |
| `/join-photos/` | Pasted images, a selection or dropped files | Full-size PNG, arranged horizontally or vertically |
| `/carry-notes/` | Two CSVs, TSVs or pasted tables with headers | The fresh rows in order with notes matched by unique ID. Optional Review sheet for exceptions |

**Join photos** uses the original pixel dimensions by default. The size controls can shrink pictures to a common width or height. The limit is 48 million source pixels in total, 100 images and 16,384 pixels per output side. Canvas limits can be smaller depending on the device. The PNG contains a single frame.

**Carry notes** treats cell values as text. It can read its own untouched Excel output again. To use arbitrary or edited workbooks, paste a range or save as UTF-8 CSV. Excel output retains text such as 0012. Review flags missing, blank or repeated identifiers and conflicting notes. It stays separate when the updated sheet is used again. Input limits are 16 MB per text file, 200,000 data rows, 512 columns and a million cells per table.

## Try a second visit

1. Join two images with visible edges. Paste the result into its destination, then stack a different pair. Check each edge and both dimensions.
2. Run a weekly report, save the workbook, close the tab and reopen the tool. Use that workbook on the left and a shuffled export on the right. Check that a missing ID cannot move somebody else's note, and that existing notes survive.
3. For field research, ask someone with another batch coming up to show how they did the job. After the next batch, find out what they chose and whether the output worked. Distinguish a voluntary return from repeated downloads during one visit.

## Local checks

Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory site` to check static hosting locally. The browser clipboard requires a secure context and permission from the browser.

Use Node 22 for `node --test tests/*.test.js`. The independent workbook reader test is `python3 tests/workbook.py` with openpyxl.

For pixel checks, run `python3 tests/fixtures.py` with Pillow and NumPy. Select a.png then b.png, download the original layout, switch to Stack with left alignment and download again. Run the before and after CSV files through Carry notes. Verify all three exports with `python3 tests/fixtures.py --horizontal PATH1 --vertical PATH2 --csv PATH3`.

Only the contents of `site/` belong on the public host. Neither the product files nor their URLs depend on a particular domain.


## Building new product families

[Open the design rounds](studio/README.md) to try the exact searches, proposed ads and working answers from this project and pricing. Run `python3 studio/round.py build` with howmuchshouldichargefor.com beside this checkout. [Compare the curtain studies](research/atelier/review.html) or [make the next substitution](studio/coach/index.html) from disk. Use `python3 research/discovery.py --studio` to take the questions they raised back into the notebook.
