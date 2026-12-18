# Who is asking what to charge, and what is going on for them

## Why

Derek and his agents want to build software for people who type "how much should i charge for ..."
into Google. Before building, he wants "a clearer picture of what 'how much should I charge'
means in terms of what we can most accurately estimate about the user's needs". A search says
almost nothing about the person. A post does: people who ask the same question on Reddit describe
what happened, what they have and what they are afraid of.

Your file holds real Reddit posts from the last eighteen months whose titles contain "charge",
from communities for one group of work. Read every post and code it, so the picture comes from
what askers actually wrote and not from what we imagine.

## Your input

`in/askers-GROUP.txt` in this folder. Each post starts with a line
`### id | subreddit | date | comments | title`, followed by the body (cut at 1,600 characters).

## What to write

Two files in `out/`.

### 1. `out/askers-GROUP.tsv`

One line per post, tab separated, in the order of the input, with exactly these 13 columns and no
header:

`id  on_topic  who_asked  stage  asks_for  fear  knows_costs  details  proposed  unit  deliverable  next  gist`

- `on_topic`: `yes` if the writer is the person doing the work or selling the thing and is working
  out what to charge. `customer` if they are the one paying and asking whether a price is fair.
  `no` for anything else (charging a phone, criminal charges, who is in charge). For `customer`
  and `no`, put `-` in every later column except `gist`.
- `who_asked`: who the price is for. `friend_or_family`, `neighbor_or_acquaintance`,
  `stranger_or_customer`, `business_or_organization`, `platform_or_marketplace`, `nobody_yet`
  (setting prices before any buyer), `unclear`.
- `stage`: `first_paid_job`, `early` (a few jobs or months in), `established`, `one_off` (not a
  business, a single favor or sale), `unclear`.
- `asks_for`: the main thing they want back. `a_number`, `check_my_number` (they name a price and
  ask if it is right), `a_method` (how to work it out), `whether_to_charge` (at all, or for an
  extra), `how_to_say_it` (wording, raising a price, handling pushback), `structure` (hourly or
  flat, packages, deposits, minimums), `other`.
- `fear`: `too_high` (losing the job or overcharging), `too_low` (being underpaid or used),
  `awkward` (the relationship), `both`, `none_stated`.
- `knows_costs`: do they state their own costs or hours? `yes`, `partly`, `no`.
- `details`: how much of the job they describe. `rich` (hours, sizes, quantities, deliverables),
  `some`, `none`.
- `proposed`: the price they propose or were offered, as written (`$150`, `$25/hr`), or `-`.
- `unit`: `per_hour`, `per_job`, `per_item`, `per_session`, `per_area` (square foot, acre),
  `per_distance`, `per_month`, `per_day_or_night`, `other`, `unclear`.
- `deliverable`: `files` (photos, video, design, a website, anything digital), `physical_goods`,
  `in_person_service`, `space_or_use` (rent, lending equipment), `mixed`.
- `next`: things they mention needing beyond the price, comma separated, from: `contract`,
  `deposit`, `invoice`, `taxes`, `license_or_permit`, `insurance`, `file_delivery`, `materials`,
  `scheduling`, `portfolio`, `usage_rights`, `travel`, `raising_prices`, `saying_no`. `-` if none.
- `gist`: the situation in your own words, at most 20 words. No quotes.

### 2. `out/askers-GROUP.json`

```json
{
  "group": "creative",
  "posts_read": 0,
  "on_topic": 0,
  "five_minutes_before": "Two or three sentences: what has usually just happened when they ask.",
  "what_they_have": "What they typically know and hold when they ask, and what they do not.",
  "what_they_want_to_leave_with": "What would let them close the tab and act.",
  "answerable_on_the_spot": ["things a tool could ask that they can answer right now"],
  "not_answerable_on_the_spot": ["things they do not know and a tool must supply or default"],
  "what_replies_tell_them": "If the posts show it: the advice they tend to get, in a sentence or two. Empty if not visible.",
  "patterns": ["up to eight recurring situations, each one sentence, most common first"],
  "odd_but_telling": ["up to five single posts that reveal something a tool should handle; give the id"]
}
```

Count `posts_read` and `on_topic` from your own TSV.

## Rules

- Read every post. Do not sample.
- Code what the post says. Use `unclear`, `none_stated` or `-` when it does not say; do not guess.
- Do not copy passages. Your own words. Never include a username.
- Plain concrete English. No marketing words, no exclamation marks, no em dashes.
- Work only in this folder and write only your two output files. No web access, no subagents.
- Check your TSV has one line per input post and 13 columns per line before you finish
  (`awk -F'\t' '{print NF}' out/askers-GROUP.tsv | sort | uniq -c`).
- Reply with three lines at most: posts read, on-topic count, and the single most useful thing
  you learned about the asker.
