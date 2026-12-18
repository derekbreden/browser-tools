#!/usr/bin/env python3
"""Put the judges' verdicts side by side and write ../checked.json for the page.

    python3 bars/top-of-the-pole/checks/tally.py checks/existing-tools [checks/family-photos/first-build]

Each judge-*.json in the first folder is one reader's verdicts on a list of tools, way by way,
made as judge.md asks. A tool several readers judged gets one row: a verdict where they agree,
"split" where they do not. Nothing is averaged. The second folder, when given, holds what
readers who each played one person wrote after using a build; rounds.json beside it says how
each build did, taken by hand from the reports.
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BAR = os.path.dirname(HERE)

# The same tool is named differently by each reader; the address settles it.
NAMES = [
    ("localhost", "Our first build", "family photos, before the standard"),
    ("fresh-eggs.com", "fresh-eggs.com", "egg prices"),
    ("chargewhat.app", "ChargeWhat", "freelance rates"),
    ("nuzzo.pet", "Nuzzo", "pet sitting"),
    ("absurd.design", "absurd.design", "illustration"),
    ("fotostudio.io", "Fotostudio", "photography"),
    ("thesoc.net", "The SOC", "wedding photography"),
    ("lawnly.com", "Lawnly", "mowing"),
    ("shiftflow.app", "ShiftFlow", "house cleaning"),
    ("thunderlightingsupply.com", "Thunder Lighting", "Christmas lights"),
    ("thenewfarmstand.com", "Farmstand", "egg prices"),
    ("recipepricer.com", "RecipePricer", "cookies"),
    ("prusa3d.com", "Prusa", "3D prints"),
]


def name(tool):
    url = (tool.get("url") or "").lower()
    for host, short, kind in NAMES:
        if host in url:
            return short, kind
    if "google" in tool.get("tool", "").lower():
        return "Google's own answer", "from the record of 25 result pages"
    return tool.get("tool", "?"), ""


def tally(folder):
    ways = [w["name"] for w in json.load(open(os.path.join(BAR, "standard.json")))["ways"]]
    rows, feedback, readers = {}, {}, []
    for f in sorted(glob.glob(os.path.join(folder, "judge-*.json"))):
        d = json.load(open(f))
        readers.append(d.get("reader", os.path.basename(f)))
        for k, v in (d.get("standard") or {}).items():
            feedback.setdefault(k, []).extend(v if isinstance(v, list) else [v])
        for t in d["tools"]:
            short, kind = name(t)
            row = rows.setdefault(short, {"tool": short, "kind": kind, "verdicts": [], "stopped": [], "act": []})
            got = {re.sub(r"\W+", " ", k).strip().lower(): v for k, v in t["ways"].items()}
            row["verdicts"].append([got.get(re.sub(r"\W+", " ", w).strip().lower(), {}).get("verdict", "cannot_tell") for w in ways])
            if t.get("stopped_at"):
                row["stopped"].append(t["stopped_at"])
            row["act"].append(t.get("could_act_today", ""))
    out = []
    for row in rows.values():
        cells = []
        for i in range(len(ways)):
            seen = {v[i] for v in row["verdicts"]}
            cells.append(seen.pop() if len(seen) == 1 else "split")
        n = len(row["verdicts"])
        out.append({"tool": row["tool"], "note": row["kind"] + (f", {n} readers" if n > 1 else ""),
                    "ways": cells, "readers": n, "stopped": row["stopped"], "act": row["act"]})
    score = lambda r: (r["tool"] == "Our first build", -sum(c == "met" for c in r["ways"]), -sum(c in ("partly", "split") for c in r["ways"]))
    out.sort(key=score)
    met = [sum(r["ways"][i] == "met" for r in out if r["tool"] != "Our first build") for i in range(len(ways))]
    return {"ways": ways, "rows": out, "readers": readers, "met_per_way": met, "feedback": feedback}


def listed(numbers):
    words = [str(n) for n in numbers]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def askers(folder):
    """What readers who played one person each wrote after using a build."""
    out = []
    for f in sorted(glob.glob(os.path.join(folder, "asker-*.json"))):
        d = json.load(open(f))
        who = re.sub(r"^asker\d*-", "", os.path.basename(f)).replace(".json", ".md")
        card = open(os.path.join(os.path.dirname(os.path.abspath(folder)), "cards", who)).read()
        title = re.search(r"### (.*?) \(", card).group(1)
        out.append({"case": title, "first_stop": d.get("first_stop"), "again": d.get("done_or_again") or d.get("would_search_again"),
                    "still": d.get("still_do_not_know", [])})
    return out


def checked(result, played, rounds=None):
    existing = [r for r in result["rows"] if r["tool"] != "Our first build"]
    operated = [r for r in existing if not r["tool"].startswith("Google")]
    none = [i + 1 for i, n in enumerate(result["met_per_way"]) if n == 0]
    some = [(i + 1, n) for i, n in enumerate(result["met_per_way"]) if n]
    gated = [r["tool"] for r in operated if any(re.search(r"email|login|sign", s, re.I) for s in r["stopped"])]
    notes = [
        f"No existing tool meets ways {listed(none).replace(' and ', ' or ')}. " + " ".join(f"{n} of the {len(existing)} {'meets' if n == 1 else 'meet'} way {i}." for i, n in some),
        f"{len(gated)} of the {len(operated)} that were opened asked for an email or a login before the whole result: {listed(gated)}." if gated else "",
        "Grading way by way from one visit is the generous reading. Our own first build looks strong in this table, and the three readers below, who each had to be one person with it, still found reasons to search again. The check that counts is theirs.",
    ]
    return {
        "sub": f"{len(result['readers'])} readers who had never seen this standard applied opened {len(operated)} existing tools on a phone, each as a real person from the situations below, used them to the end and judged them way by way. Google's own answer is judged from the record of 25 result pages.",
        "rows": [{"tool": r["tool"], "note": r["note"], "ways": r["ways"]} for r in result["rows"]],
        "notes": [n for n in notes if n],
        "askers": played,
        "rounds": rounds,
    }


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    result = tally(sys.argv[1])
    json.dump(result, open(os.path.join(sys.argv[1], "tally.json"), "w"), indent=1, ensure_ascii=False)
    played = askers(sys.argv[2]) if len(sys.argv) == 3 else []
    rounds = None
    if len(sys.argv) == 3:
        f = os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), "rounds.json")
        rounds = json.load(open(f)) if os.path.exists(f) else None
    json.dump(checked(result, played, rounds), open(os.path.join(BAR, "checked.json"), "w"), indent=1, ensure_ascii=False)
    key = {"met": "M", "partly": "p", "not": "-", "cannot_tell": "?", "split": "/"}
    for r in result["rows"]:
        print(r["tool"][:22].ljust(22), " ".join(key[c] for c in r["ways"]), f'({r["readers"]})', "; ".join(r["act"]))
    print("met per way, existing tools:", result["met_per_way"])
