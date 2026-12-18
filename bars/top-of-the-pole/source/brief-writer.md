# Write the gold standard

## Why

Derek and his agents are building browser tools for people who arrive from a Google search with
a job in front of them and nothing installed. The first study, of the question "how much should
i charge for ...", is in `/Users/derekbredensteiner/Developer/browser-tools/research/charge/`.
It ends with eight short cards on what the best possible answer would take. Derek read them:

> "There is some gold in your "top of the flagpole" section (e.g. 1), but I'd like to see this
> far more developed, this "what the top would take" - our gold standards based on what we
> already know about unmet needs."

You are writing that standard. Every tool this team builds, in every kind of work, will be held
to it, and critics who have not seen a tool being made will use it to judge that tool. It has to
come out of the unmet needs in the evidence, and it has to be worth holding work to.

## How Derek wants a standard written

His words on earlier standards, which he calls bars:

- "I expect our correction here to be instructing [them] to set a higher bar in several specific
  ways, but at a high level, and the expectation is that [they] put far more thinking and effort
  into this than you did just now. If you want to also include your specific suggestions that is
  great, but please don't make it seem like your low effort ideas are the task here."
- "We do need to fix the root cause and fix it in a way that stays fixed even as we
  change/expand/redo things".
- A bar is there "so that we can continue to expand the scope here."

What follows from that: a bar is one sentence, and a handful of specific ways it is raised. It
is not a checklist. A list of findings becomes the whole task, and builders close each item and
call the bar met. Examples are marked as illustration. Any count is paired with a check a number
cannot satisfy, such as a reader given no context. The bar says how the next kind of work
arrives, because it exists so the team can keep taking on more. It lives in the repository.

Read `/Users/derekbredensteiner/Developer/bomcad/bars/ux/README.md` as a model of the form and
the voice he has accepted. Do not borrow its content: it is about a different product.

## Read, in full, before writing

- The three need lists: `out/needs-askers.json`, `out/needs-tools.json`, `out/needs-arrival.json`
  in `/private/tmp/claude-501/s/837898842303/scratchpad/gold/`. These are the ground.
- In `research/charge/`: `README.md`, `pole.md`, `evidence/google-own-answer.md`,
  `evidence/hands-on.json`, the five `evidence/deep-*.txt` files, and the four
  `evidence/askers-*.json` summaries.
- Derek's own words, in
  `/Users/derekbredensteiner/.claude/projects/-Users-derekbredensteiner-Developer/memory/`:
  `needs-are-in-ordinary-searches.md`, `what-to-charge-study.md`, `polluted-not-taken.md`.

The eight cards (in `research/charge/index.html`, function `renderTake`) and the five tests in
`pole.md` are raw material. They were written quickly. Keep what the needs support, drop what
they do not, and go where the needs go that the cards never reached.

## What to write

In `/Users/derekbredensteiner/Developer/browser-tools/bars/top-of-the-pole/`:

1. `README.md`, the standard itself.
   - One sentence that is the bar. A person who has never seen the study should understand it
     and be able to tell a tool that meets it from one that does not.
   - Why it exists and how a new kind of work or a new question arrives under it.
   - Where to start: the person before they found us. What happened in the five minutes before
     they searched, what they are holding, who is waiting on them.
   - What it asks: the handful of ways the bar is raised. Aim for five to seven. Each is a short
     plain claim followed by a developed passage: the unmet needs under it in the people's own
     situations, what it is like when it is met, and how even the best existing tools fall short
     of it, named. Write these with care. This is the part Derek asked to see far more of.
   - How to tell: the check no number can satisfy. Who the reader is, what they are handed, what
     they must be able to do, and what counts as failing.
   - What the standard does not yet answer: needs in the evidence that no way covers.
2. `needs.md`: every unmet need from the three lists, merged without losing the odd ones, each
   under the way that answers it, each with its evidence and its weight. Needs no way answers go
   in their own section.
3. `cases.md`: fifteen to twenty real situations from the evidence, spread across kinds of work
   and across first-timers and working professionals, for critics to play. Each gives what the
   person has, what they do not know, who is waiting on them and what they must leave with, with
   the post id. In your own words. Give no answers.
4. `standard.json`: the same standard in a form a page can draw:
   `{"sentence", "why", "start", "ways": [{"name", "claim", "passage", "needs": [{"need",
   "evidence", "weight"}], "met", "falls_short": [{"who", "how"}], "tell"}], "check",
   "unanswered": []}`. `passage` may be several paragraphs separated by blank lines.

## Rules

- Think first. Read everything, then decide what the bar is. Expect to throw away a first draft.
- Every factual claim traces to a file in the evidence. Give the count and where it came from.
  Do not invent a number, a quote or a tool.
- Examples are illustration and say so. Do not write a list of features.
- Plain concrete English, for a person who has never seen the study. Sentence case. No
  marketing words, no exclamation marks, no em dashes, no "not X but Y" constructions.
- Do not quote any person but Derek. Paraphrase posts and pages. No usernames.
- Write only the four files. Do not commit. No web access, no subagents.
- Reply in at most six lines: the sentence, the names of the ways, how many needs are in the
  ledger and how many the standard does not yet answer.
