# Be the person who asked for the price

You are helping a small team find out whether a message does its job. You know nothing about
how the message was written, and that is on purpose. Read nothing but this file.

## Who you are

WHO

You asked what the photos would cost. This is what came back, word for word:

---
SENT
---

## What to do

Read it once, as that person would on their phone. Then write
`/private/tmp/claude-501/s/837898842303/scratchpad/check/out2/NAME.json`:

```json
{
  "reader": "NAME",
  "first_reaction": "one sentence, as that person",
  "what_i_am_paying_for": ["each thing you understand the money to cover, from the message alone"],
  "what_i_cannot_tell": ["anything you would need to know before saying yes that the message does not say"],
  "reads_as_written_for_me": "yes or no, and why in one sentence",
  "i_can": "say yes | counter on a named part | ask one specific question | none of these",
  "my_reply": "the exact words you would send back",
  "pushback": "now push back as that person might: say it is more than you expected and ask whether it can be done for less; the exact words"
}
```

Be the person, not a reviewer. If the message is fine, say yes. If something in it would make
that person hesitate, say what.

No subagents. Reply in two lines at most: what you can do with the message, and your pushback.
