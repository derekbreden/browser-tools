#!/usr/bin/env python3
"""Write data.js, which index.html reads, from the evidence gathered on 17 December 2026.

    python3 build.py
"""
import collections
import csv
import glob
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
EV = os.path.join(HERE, "evidence")

# What Google's own AI answer did at the top of each first page, read from the captured pages.
# lincoln: it named Lincoln, Nebraska. asks: it asked the person to share details for a tighter
# number. calc: it named someone else's calculator. None means that part was not captured.
AI = {
    "Q01": (True, True, False), "Q02": (False, True, None), "Q03": (False, False, True),
    "Q04": (True, True, None), "Q05": (True, False, None), "Q06": (True, True, False),
    "Q07": (False, True, True), "Q08": (True, True, True), "Q09": (False, False, True),
    "Q10": (False, True, True), "Q11": (False, True, False), "Q12": (False, False, True),
    "Q13": (False, True, False), "Q14": (False, True, True), "Q15": (False, True, True),
    "Q16": (False, False, True), "Q17": (False, True, False), "Q18": (False, True, True),
    "Q19": (False, False, True), "Q20": (True, False, True), "Q21": (True, True, False),
    "Q22": (True, False, False), "Q23": (False, True, False), "Q24": (False, True, True),
    "Q25": (False, False, True),
}
GROUPS = {"creative": "Photos, design, video", "goods": "Things made to sell", "jobs": "Yard, home and trade jobs",
          "care": "Sitting, lessons, beauty", "rates": "Rates, rent, delivery"}


def load(name):
    return json.load(open(os.path.join(EV, name), encoding="utf-8"))


def main():
    searches = []
    for path in sorted(glob.glob(os.path.join(EV, "pageone-*.json"))):
        for qid, block in json.load(open(path, encoding="utf-8")).items():
            results = []
            for r in block["results"]:
                results.append({
                    "pos": r.get("pos"), "title": r.get("title", ""), "url": r.get("url", ""),
                    "step": r.get("step"), "side": r.get("side") or "", "maker": r.get("maker") or "",
                    "gate": r.get("gate") or "", "left": r.get("left_to_them") or "",
                    "how": r.get("how_checked") or "", "ins": r.get("inputs") or [], "outs": r.get("outputs") or [],
                })
            lincoln, asks, calc = AI[qid]
            searches.append({"id": qid, "q": block["query"], "ai": {"lincoln": lincoln, "asks": asks, "calc": calc}, "results": results})
    searches.sort(key=lambda s: s["id"])

    rivals = []
    missing = {}
    for g in GROUPS:
        d = load("rivals-%s.json" % g)
        missing[g] = d.get("missing_everywhere", [])
        for x in d["found"]:
            rivals.append({
                "group": g, "name": x.get("name", ""), "url": x.get("url", ""), "for": x.get("for", ""),
                "step": x.get("step"), "maker": x.get("maker", ""), "gate": x.get("gate", ""),
                "left": x.get("left_to_them", ""), "how": x.get("how_checked", ""),
                "ins": x.get("inputs") or [], "outs": x.get("outputs") or [],
            })

    askers = {"groups": {}, "posts": 0, "on_topic": 0, "customer": 0, "tally": {}}
    cols = ["id", "on_topic", "who_asked", "stage", "asks_for", "fear", "knows_costs", "details", "proposed", "unit", "deliverable", "next", "gist"]
    tally = {c: collections.Counter() for c in ["who_asked", "stage", "asks_for", "fear", "knows_costs", "details", "deliverable", "next"]}
    proposed = 0
    for g in GROUPS:
        tsv = os.path.join(EV, "askers-%s.tsv" % g)
        if not os.path.exists(tsv):
            continue
        summary = load("askers-%s.json" % g)
        rows = [dict(zip(cols, line.rstrip("\n").split("\t"))) for line in open(tsv, encoding="utf-8") if line.strip()]
        on = [r for r in rows if r.get("on_topic") == "yes"]
        askers["posts"] += len(rows)
        askers["on_topic"] += len(on)
        askers["customer"] += sum(1 for r in rows if r.get("on_topic") == "customer")
        for r in on:
            for c in tally:
                if c == "next":
                    for n in (r.get("next") or "").split(","):
                        n = n.strip()
                        if n and n != "-":
                            tally[c][n] += 1
                else:
                    tally[c][(r.get(c) or "unclear").strip()] += 1
            if (r.get("proposed") or "-").strip() not in ("-", ""):
                proposed += 1
        askers["groups"][g] = {"read": len(rows), "on_topic": len(on), **{k: summary.get(k) for k in [
            "five_minutes_before", "what_they_have", "what_they_want_to_leave_with", "answerable_on_the_spot",
            "not_answerable_on_the_spot", "what_replies_tell_them", "patterns"]}}
    askers["tally"] = {c: tally[c].most_common() for c in tally}
    askers["proposed"] = proposed

    census = load("census.json")["items"]
    opening = "how much should i charge for "
    exact = [x for x in census.get(opening, []) if x.startswith(opening)]
    strip = re.compile(r"\b(as a beginner|for beginners|beginner|per hour|hourly|an hour|calculator|reddit|uk|near me|in 20\d\d|20\d\d)\b")
    kinds = sorted({re.sub(r"\s+", " ", strip.sub("", x[len(opening):])).strip() for x in exact} - {""})
    different = len({x for v in census.values() for x in v})

    hands = {h["host"]: h for h in load("hands-on.json")}

    def host(u):
        return re.sub(r"^www\.", "", re.sub(r"^https?://", "", u).split("/")[0].lower())

    for s in searches:
        for r in s["results"]:
            r["hand"] = hands.get(host(r["url"]), {}).get("verdict", "")
    for r in rivals:
        h = hands.get(host(r["url"]), {})
        r["hand"], r["hand_note"] = h.get("verdict", ""), h.get("note", "")

    makers = []
    for path in sorted(glob.glob(os.path.join(EV, "makers-*.json"))):
        makers.extend(json.load(open(path, encoding="utf-8")))

    deep = [json.load(open(path, encoding="utf-8")) for path in sorted(glob.glob(os.path.join(EV, "deep-*.json")))]

    bar_path = os.path.join(HERE, "..", "..", "..", "howmuchshouldichargefor.com", "bars", "top-of-the-pole", "standard.json")
    bar = json.load(open(bar_path, encoding="utf-8"))
    standard = {"sentence": bar["sentence"], "url": "https://claude.ai/artifact/JQwcGtkTgkceZSmUP2wrp6",
                "ways": [{"name": w["name"], "claim": w["claim"], "needs": sum(len(n["from"].split(", ")) for n in w["needs"])} for w in bar["ways"]],
                "open": len(bar["unanswered"])}

    data = {
        "meta": {"date": "17 December 2026", "place": "Lincoln, Nebraska", "kinds": len(kinds), "suggestions": different,
                 "phrasings": len(census)},
        "standard": standard,
        "groups": GROUPS, "searches": searches, "rivals": rivals, "missing": missing, "askers": askers, "kinds": kinds, "makers": makers, "hands": list(hands.values()), "deep": deep,
    }
    out = os.path.join(HERE, "data.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("window.CHARGE = " + json.dumps(data, ensure_ascii=False, indent=0) + ";\n")
    scored = [r for s in searches for r in s["results"] if r["step"] is not None]
    by = collections.Counter(r["step"] for r in scored)
    print("%d searches, %d results (%d opened and scored)" % (len(searches), sum(len(s["results"]) for s in searches), len(scored)))
    print("by step:", dict(sorted(by.items())))
    print("customer side:", sum(1 for r in scored if r["side"] == "customer"), "| rivals:", len(rivals),
          "| askers read:", askers["posts"], "on topic:", askers["on_topic"], "| kinds:", len(kinds))
    print("wrote", out, "%.0f KB" % (os.path.getsize(out) / 1e3))


if __name__ == "__main__":
    main()
