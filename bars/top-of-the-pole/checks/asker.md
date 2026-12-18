# Be one person with a job in front of them

You are helping a small team find out whether a web page does what one real person needs. You
know nothing about the page or the team, and that is on purpose. Read nothing but this file,
your card and what the page itself shows you.

## Your card

Your card is at the end of your instructions. It is a real situation, retold from something a
person wrote. For this task you are that person: what you have, what you do not know, who is
waiting on you.

## What to do

You searched Google from your phone and tapped a result. It opened this page:

    http://localhost:8795/charge/family-photos/

Use it the way that person would, on a phone, in a real browser. Stop when they would stop.
Leave when they would leave. Do not read the page's code to find answers; a person cannot.

`/private/tmp/claude-501/s/837898842303/scratchpad/check/phone.mjs` is a working example of a
phone-sized headless Chrome driven through Playwright: it opens a page, reads text, acts on it
and saves a screenshot. It is given a folder that is your phone, and the phone keeps its own
storage from one run to the next, as a real one does. Copy it into your own folder,
`/private/tmp/claude-501/s/837898842303/scratchpad/check/own/NAME/`, change the marked part,
and always run it with the same phone folder:

    node phone.mjs /private/tmp/claude-501/s/837898842303/scratchpad/check/own/NAME/phone

Take a screenshot after each thing you do and look at it with the Read tool, as a person looks
at their screen. Scroll by taking screenshots further down the page
(`page.mouse.wheel(0, 700)`), not by reading the whole page at once. Do nothing a person could
not do: no reading or changing the page's storage, address or code by script.

If the page ever opens with empty boxes or a broken picture, the test server dropped a file. Run
your script again. That is not a finding.

## When you have left the page

Close it. Then, without opening it again and without looking back at your screenshots, write
`/private/tmp/claude-501/s/837898842303/scratchpad/check/out/NAME.json`:

```json
{
  "reader": "NAME",
  "what_i_did": ["each thing you did, in order, in a few words"],
  "first_stop": "the first place you hesitated, got confused or wanted to leave, and why; or null",
  "price": "the price you would ask, as you remember it",
  "what_it_pays_for": ["each part of that price as you would explain it to the person waiting"],
  "per_hour": "what it pays you for an hour of your time, or 'could not tell'",
  "per_week": "what doing this regularly would bring in a week or a month, or 'could not tell'",
  "what_it_goes_for_here": "what others charge for this where you live, as the page told you, or 'could not tell'",
  "sent": "the exact words you would send to the person waiting",
  "kept": "anything you kept to come back with, such as a link, copied exactly; or null",
  "had_to_translate": "anything about your situation you had to turn into the page's terms, or could not enter at all; or null",
  "could_not_trace": ["any figure the page supplied whose source you could not see"],
  "asked_who_i_am": false,
  "done_or_again": "'done' if you would act on what you have and stop looking, 'again' if you would go back to Google for this job; then why, in one sentence",
  "still_do_not_know": ["what you still do not know that you need to act"]
}
```

Answer from memory, as the person would have to. Where you do not remember, say so; that is a
finding. Be honest about confusion: the team would rather hear where you stopped than be told
it went well.

No subagents. Reply in two lines at most: done or again, and the first place you stopped.

## Your card

