# Checks

The check in [the standard](../README.md#how-to-tell), as files a fresh reader can be handed.
Every reader runs in a new session and is given one file and nothing else.

| File | Reader | Given |
| --- | --- | --- |
| [asker.md](asker.md) | The asker | A card and the page's address. Uses the page on a phone-sized browser as that person, then answers from memory. |
| [waiting.md](waiting.md) | The person waiting | Who they are and the exact words the asker would send. |
| [return.md](return.md) | The return | Who they are, the phone the asker used, anything the asker kept, and one change to the job. |
| [judge.md](judge.md) | A judge | A list of tools to operate and grade way by way. Generous next to the three above; use it to compare tools, never to pass one. |

`phone.mjs` is the phone a reader uses: headless Chrome at phone size that keeps its own storage between runs, so the return reader can be handed the same phone.
`tally.py` puts judges' verdicts side by side and writes `../checked.json` for the page.

A card is a real situation from a post, in the form of [cases.md](../cases.md), with the details
a reader needs to play it filled in where the post gave none. Cards for one tool sit in its
folder, with one folder of reports for each build that was checked.

- [existing-tools](existing-tools): three judges on twelve existing tools and Google's own answer, 17 December 2026.
- [family-photos](family-photos): five cards, and the askers' and waiting readers' reports on the first and second builds of `site/charge/family-photos/`.
