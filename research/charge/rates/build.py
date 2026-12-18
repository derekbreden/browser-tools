#!/usr/bin/env python3
"""Turn the collected prices for one door into the figures its page shows.

    python3 research/charge/rates/build.py family-photos

Reads rates/<door>/published-*.json (what sellers publish on their own pages for the door's own
kind of job), kind-<kind>-*.json (the same for neighboring kinds), beginners.json (what people
starting out say they charge) and editing.json (what photographers wrote about the time a
session takes), whichever are there. Writes site/charge/<door>/rates.js. Every figure in that file is a count, a quartile or a record
from those files; nothing is estimated.
"""
import glob
import json
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent.parent / "site" / "charge"


def quarters(values):
    """Lowest, lower quarter, middle, upper quarter, highest and how many."""
    v = sorted(values)
    if len(v) < 8:
        return None
    q1, q2, q3 = statistics.quantiles(v, n=4, method="inclusive")
    return {"n": len(v), "low": v[0], "q1": round(q1), "mid": round(q2), "q3": round(q3), "high": v[-1]}


def published(records, states):
    """Counts, quartiles and each state's own records for one kind of session."""
    whole = [r for r in records if r["model"] == "all_in"]
    fee = [r for r in records if r["model"] == "session_fee_plus_products"]
    out = {
        "n": len(records),
        "states": len({r["state"] for r in records}),
        "no_price_shown": sum(s.get("no_price_shown", 0) for s in states.values()),
        "starting_at": sum(1 for r in records if r["price_is"] == "starting_at"),
        "all": quarters([r["price"] for r in records]),
        "whole": quarters([r["price"] for r in whole]),
        "fee_only": quarters([r["price"] for r in fee]),
        "largest_metro": quarters([r["price"] for r in records if r["metro"]]),
        "elsewhere": quarters([r["price"] for r in records if not r["metro"]]),
        "minutes": quarters([r["minutes"] for r in whole if r.get("minutes")]),
        "images": quarters([r["images"] for r in whole if r.get("images")]),
        "mini": quarters([r["mini"]["price"] for r in records if r.get("mini")]),
        "by_state": {},
    }
    for r in sorted(records, key=lambda r: (r["state"], r["price"])):
        out["by_state"].setdefault(r["state"], []).append({
            "price": r["price"], "from": r["price_is"] == "starting_at", "city": r["city"],
            "metro": r["metro"], "minutes": r.get("minutes"), "images": r.get("images"),
            "whole": r["model"] == "all_in", "fee_only": r["model"] == "session_fee_plus_products",
            "mini": r.get("mini"), "url": r["url"],
        })
    return out


def gathered(pattern):
    records, states = [], {}
    for f in sorted(glob.glob(pattern)):
        d = json.load(open(f))
        records += d["records"]
        states.update(d.get("states", {}))
    return records, states


def editing(door):
    """What photographers wrote about the time a session takes: for each thing, how many said so,
    the lowest, the middle of the low ends and the highest."""
    f = HERE / door / "editing.json"
    if not f.exists():
        return None
    d = json.load(open(f))
    names = {"editing_whole_session": "whole", "total_per_session": "total", "editing_per_photo": "per_photo",
             "culling": "culling", "turnaround": "turnaround", "photos_delivered": "delivered", "photos_shot": "shot"}
    groups = {}
    for r in d["records"]:
        key = r["unit"] if r["what"] == "shot_and_delivered" else r["what"]
        groups.setdefault(names[key], []).append(r)
    out = {"read": d["read"], "pages_read": d.get("pages_read"), "posts_read": d.get("posts_read")}
    for name, rows in groups.items():
        lows = [r["value"] for r in rows]
        out[name] = {"n": len(rows), "low": min(lows), "mid": statistics.median(lows),
                     "high": max(r.get("value_high") or r["value"] for r in rows), "unit": rows[0]["unit"],
                     "sources": sorted({str(r["source"]) for r in rows})}
    return out


def build(door):
    records, states = gathered(str(HERE / door / "published-*.json"))
    if not records:
        sys.exit(f"no published-*.json for {door}")
    out = {"read": max(r["read"] for r in records), "published": published(records, states), "kinds": {}}
    for kind in sorted({Path(f).name.split("-")[1] for f in glob.glob(str(HERE / door / "kind-*.json"))}):
        out["kinds"][kind] = published(*gathered(str(HERE / door / f"kind-{kind}-*.json")))
    b = HERE / door / "beginners.json"
    if b.exists():
        d = json.load(open(b))
        rec = [r for r in d["records"] if isinstance(r.get("price"), (int, float))]
        out["beginners"] = {
            "n": len(rec), "posts_read": d.get("read"), "posts_fetched": d.get("fetched"),
            "communities": d.get("communities"),
            "all": quarters([r["price"] for r in rec]),
            "first": quarters([r["price"] for r in rec if r.get("stage") == "first"]),
            "known": quarters([r["price"] for r in rec if r.get("who") == "friend_or_family"]),
            "free_or_token": sum(1 for r in rec if r["price"] <= 25),
            "posts": [{"id": r["id"], "month": r.get("month"), "price": r["price"], "price_high": r.get("price_high"),
                       "said": r.get("price_is"), "kind": r.get("kind"), "stage": r.get("stage"), "who": r.get("who"),
                       "minutes": r.get("minutes"), "images": r.get("images")} for r in sorted(rec, key=lambda r: r["price"])],
        }
    took = editing(door)
    if took:
        out["time"] = took
    dest = SITE / door / "rates.js"
    body = json.dumps(out, separators=(",", ":"))
    dest.write_text(
        "// Built by research/charge/rates/build.py from the pages and posts named inside. Never edit a number by hand.\n"
        f"globalThis.ChargeRates = {body};\n")
    p = out["published"]
    print(dest, len(body), "bytes")
    print("published", p["n"], "in", p["states"], "states; all", p["all"], "; whole", p["whole"])
    for kind, k in out["kinds"].items():
        print(kind, k["n"], "in", k["states"], "states; all", k["all"])
    if "beginners" in out:
        print("beginners", out["beginners"]["n"], out["beginners"]["all"])
    if took:
        print("time", {k: (v["n"], v["low"], v["mid"], v["high"]) for k, v in took.items() if isinstance(v, dict)})


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build(sys.argv[1])
