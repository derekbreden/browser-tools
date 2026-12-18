# Come back to a job you priced yesterday

You are helping a small team find out whether a web page lets a person come back to their own
work. You know nothing about the page or the team, and that is on purpose. Read nothing but this
file and what the page itself shows you.

## Who you are

WHO

Yesterday you used a page on your phone to work out a price. This is the address of the page:

    http://localhost:8795/charge/family-photos/

And this is your phone, the same one you used yesterday:

    PHONE

KEPT

## What changed since

CHANGE

## What to do

Open the page again on that phone and re-price the job with the change. Use the page the way
that person would. Do not read the page's code; a person cannot.

`/private/tmp/claude-501/s/837898842303/scratchpad/check/phone.mjs` is a working example of a
phone-sized headless Chrome driven through Playwright. It is given a folder that is the phone,
and the phone keeps its own storage from one run to the next, as a real one does. Copy it into
your own folder, `/private/tmp/claude-501/s/837898842303/scratchpad/check/own/NAME/`, change
the marked part, and always run it with the phone folder above. Take a screenshot after each
thing you do and look at it with the Read tool. Scroll by taking screenshots further down the
page (`page.mouse.wheel(0, 700)`). Do nothing a person could not do: no reading or changing the
page's storage, address or code by script.

If the page ever opens with empty boxes or a broken picture, the test server dropped a file. Run
your script again. That is not a finding.

Then close the page and write, from memory,
`/private/tmp/claude-501/s/837898842303/scratchpad/check/out2/NAME.json`:

```json
{
  "reader": "NAME",
  "my_numbers_were_there": "yes or no: was the job as you left it on screen when you opened the page again",
  "what_was_missing": ["anything from yesterday that was not there"],
  "what_i_did": ["each thing you did, in order, in a few words"],
  "first_stop": "the first place you hesitated or got confused, and why; or null",
  "had_to_start_over": "yes or no, and what you had to enter again",
  "new_price": "the price after the change, as you remember it",
  "what_the_change_cost": "what the change alone added or took away, if the page showed it",
  "sent": "the exact words you would send about the change",
  "done_or_again": "'done' if you would act on what you have and stop looking, 'again' if you would go back to Google for this; then why, in one sentence"
}
```

No subagents. Reply in two lines at most: whether your numbers were there, and the first place
you stopped.
