#!/usr/bin/env python3
"""Collect what Google suggests when a person starts typing an ordinary question.

    python3 collect.py suggestions-YYYY-MM-DD.json

Each opening is looked up alone and then followed by each letter a to z, in English for the
United States, 0.4 seconds apart. The file is saved after every opening, so a run that stops
can be started again and picks up where it left off. It gives up after 25 minutes or ten
failed lookups in a row.
"""
import json
import sys
import time
import urllib.parse
import urllib.request

OPENINGS = """how much |how many |how much do i need |how much should i |how many should i |how much should i charge for |how much does it cost to |how much is it to |how much to tip |how much can i |how much will i |how long |how long does it take to |how long should i |how long until |when should i |when is the best time to |when to |what day |how often should i |how soon |what size |what size do i need |will it fit |how big |how tall |how wide |how far |is it worth |should i |is it better to |which is better |is it cheaper to |can i afford |do i need |what is the best way to |can i |am i allowed to |is it legal to |is it safe to |do i have to |am i eligible |how do i know if |how to tell if |why is my |why does my |what does it mean when |how to figure out |how to calculate |how to split |how to plan |how to choose |how to compare |how to keep track of |how to organize |how to schedule |how to convert |how to measure |how to estimate |how to make a |how to write a |how to fill out |what to do when |what to do after |what to do before |what do i need to |what do i need for |what to bring to |what to ask |what should i |what can i |where can i |who do i call |how to start a |how to get rid of |how to fix a |how to save |how to pay |how to teach |how to help """.split("|")
OPENINGS = [o for o in OPENINGS if o.strip()]
ENDINGS = [""] + list("abcdefghijklmnopqrstuvwxyz")
URL = "https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q="


def main():
    out_path = sys.argv[1]
    deadline = time.time() + 25 * 60
    try:
        out = json.load(open(out_path, encoding="utf-8"))
    except (OSError, ValueError):
        out = {}
    failures = lookups = 0
    for opening in OPENINGS:
        if out.get(opening, {}).get("done"):
            continue
        seen = out.get(opening, {}).get("items", [])
        finished = True
        for ending in ENDINGS:
            if time.time() > deadline or failures >= 10:
                finished = False
                break
            try:
                request = urllib.request.Request(URL + urllib.parse.quote(opening + ending), headers={"User-Agent": "Mozilla/5.0"})
                reply = json.loads(urllib.request.urlopen(request, timeout=10).read().decode("utf-8", "replace"))
                for suggestion in reply[1]:
                    if suggestion not in seen and not suggestion.startswith("="):
                        seen.append(suggestion)
                failures = 0
            except Exception:
                failures += 1
                time.sleep(5)
            lookups += 1
            time.sleep(0.4)
        out[opening] = {"items": seen, "done": finished}
        json.dump(out, open(out_path, "w", encoding="utf-8"))
        if not finished:
            break
    different = len({s for v in out.values() for s in v["items"]})
    print("openings finished %d of %d, lookups this run %d, different searches %d" % (
        sum(1 for v in out.values() if v.get("done")), len(OPENINGS), lookups, different))


if __name__ == "__main__":
    main()
