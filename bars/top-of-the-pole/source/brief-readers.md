# Find every unmet need the evidence shows

## Why

Derek and his agents are building browser tools for people who arrive from a Google search with
a job in front of them. A study of one question, "how much should i charge for ...", is saved in
`/Users/derekbredensteiner/Developer/browser-tools/research/charge/`. It ends with eight short
cards under "What the top of the pole would take here". Derek read them and said:

> "There is some gold in your "top of the flagpole" section (e.g. 1), but I'd like to see this
> far more developed, this "what the top would take" - our gold standards based on what we
> already know about unmet needs."

Before the standard can be written properly, every unmet need in the evidence has to be on the
table, in the person's own terms, with what backs it. That is your job for one slice of the
evidence. A later writer will build the standard from what you and two other readers find, so a
need you skip is a need the standard will miss.

## Read first

`research/charge/README.md`, `research/charge/pole.md` (all of it), and
`research/charge/evidence/google-own-answer.md`. Then every file in your slice, in full.

## What counts as an unmet need

Something a person in this situation needs in order to act, that what they find today does not
give them. State it from their side. "They have a base hourly rate and cannot turn it into a
total for an overnight" is a need. "Add an overnight toggle" is a feature, and is not what you
are collecting. Include needs about how they are treated (asked for an email, sent to the
customer's page, shown the same answer as everyone) as well as needs about the answer itself.
Include small ones and odd ones. Do not merge two needs because one tool could serve both.

## What to write

`out/needs-SLICE.json`, a list. For each need:

- `need`: one or two sentences, from the person's side.
- `who`: which people it shows up for (kind of work, first-timer or established, who is paying).
- `moment`: when in the job it bites (before quoting, mid-job, after the work is done, next time).
- `evidence`: what backs it. Counts from the coded posts where you can compute them, post ids
  (a post opens at reddit.com/comments/ID), named pages or tools, file names. Be exact.
- `today`: what the person gets today when they look, and where the best existing thing stops.
- `met`: what it would look like, for one real case from the evidence, if this need were fully
  met. Describe what the person sees and leaves with, not a feature list.
- `weight`: `many` (shows up across kinds of work or in a large share of posts), `some`, or
  `few but telling`.

Also `out/needs-SLICE.txt`: at most fifteen plain lines, the needs most likely to be missed
first.

## Rules

- Facts only, from the files. Compute counts with a script where the data allows it and say how.
- Do not copy passages. Your own words. No usernames.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in `/private/tmp/claude-501/s/837898842303/scratchpad/gold/out/` and write only your
  two files. No web access, no subagents.
- Reply in two lines at most: how many needs you recorded and the one most likely to be missed.
