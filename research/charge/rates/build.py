#!/usr/bin/env python3
"""Turn the collected prices for one door into the figures its page shows.

    python3 research/charge/rates/build.py family-photos

Reads rates/<door>/published-*.json (what sellers publish on their own pages) and, when it is
there, rates/<door>/beginners.json (what people starting out say they charge). Writes
site/charge/<door>/rates.js. Every figure in that file is a count, a quartile or a record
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


def build(door):
    records, states = [], {}
    for f in sorted(glob.glob(str(HERE / door / "published-*.json"))):
        d = json.load(open(f))
        records += d["records"]
        states.update(d.get("states", {}))
    if not records:
        sys.exit(f"no published-*.json for {door}")
    whole = [r for r in records if r["model"] == "all_in"]
    fee = [r for r in records if r["model"] == "session_fee_plus_products"]
    out = {
        "read": max(r["read"] for r in records),
        "published": {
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
        },
    }
    for r in sorted(records, key=lambda r: (r["state"], r["price"])):
        out["published"]["by_state"].setdefault(r["state"], []).append({
            "price": r["price"], "from": r["price_is"] == "starting_at", "city": r["city"],
            "metro": r["metro"], "minutes": r.get("minutes"), "images": r.get("images"),
            "whole": r["model"] == "all_in", "fee_only": r["model"] == "session_fee_plus_products",
            "mini": r.get("mini"), "url": r["url"],
        })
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
    dest = SITE / door / "rates.js"
    body = json.dumps(out, separators=(",", ":"))
    dest.write_text(
        "// Built by research/charge/rates/build.py from the pages and posts named inside. Never edit a number by hand.\n"
        f"globalThis.ChargeRates = {body};\n")
    p = out["published"]
    print(dest, len(body), "bytes")
    print("published", p["n"], "in", p["states"], "states; all", p["all"], "; whole", p["whole"])
    if "beginners" in out:
        print("beginners", out["beginners"]["n"], out["beginners"]["all"])


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build(sys.argv[1])
