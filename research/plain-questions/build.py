#!/usr/bin/env python3
"""Write needs.js, the data index.html reads, from the collected suggestions and the sorted families.

    python3 build.py            every batch must be sorted
    python3 build.py --partial  build from the batches that exist so far
"""
import collections
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "suggestions-2026-12-17.json")
SORTING = os.path.join(HERE, "sorting")
COLLECTED = "17 December 2026"
LETTERS = 27  # the opening alone, then followed by each of a to z


def main():
    partial = "--partial" in sys.argv
    raw = json.load(open(RAW, encoding="utf-8"))
    keys = list(raw.keys())
    index = json.load(open(os.path.join(SORTING, "index.json"), encoding="utf-8"))

    fam_files, assign = {}, collections.defaultdict(dict)
    for batch in sorted({meta["batch"] for meta in index.values()}):
        fam_path = os.path.join(SORTING, "out", "fam-%02d.json" % batch)
        tsv_path = os.path.join(SORTING, "out", "assign-%02d.tsv" % batch)
        if not (os.path.exists(fam_path) and os.path.exists(tsv_path)):
            if partial:
                continue
            sys.exit("batch %02d is not sorted yet (run with --partial to build without it)" % batch)
        try:
            fam_files[batch] = json.load(open(fam_path, encoding="utf-8"))
        except ValueError:
            if partial:
                continue
            raise
        for line in open(tsv_path, encoding="utf-8"):
            parts = line.rstrip("\n").split("\t")
            if len(parts) == 3 and parts[1].isdigit():
                assign[parts[0]][int(parts[1])] = parts[2]

    # A search that Google offered under two openings is kept under the first.
    openings, families, skipped, seen = [], [], [], set()
    for oid in sorted(index):
        meta = index[oid]
        items = raw[keys[int(oid[1:])]]["items"]
        sorted_opening = fam_files.get(meta["batch"], {}).get(oid)
        placed = assign.get(oid, {})
        if not sorted_opening or len(placed) < len(items):
            if partial:
                skipped.append(oid)
                continue
            sys.exit("%s is not fully sorted: %d of %d searches placed" % (oid, len(placed), len(items)))
        openings.append({"id": oid, "text": meta["opening"], "n": len(items)})
        members = collections.defaultdict(list)
        for i, search in enumerate(items):
            if search not in seen:
                seen.add(search)
                members[placed[i]].append(search)
        for fam in sorted_opening["families"]:
            searches = members.get(fam["id"], [])
            if not searches:
                continue
            families.append({
                "o": oid,
                "n": fam["name"].strip(),
                "a": fam["area"],
                "k": fam["kind"],
                "r": bool(fam["recurs"]),
                "sit": fam.get("situation", "").strip(),
                "cb": fam.get("could_be", "").strip(),
                "nx": fam.get("next", "").strip(),
                "s": searches,
            })

    meta = {"collected": COLLECTED, "lookups": len(openings) * LETTERS}
    out = os.path.join(HERE, "needs.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("window.NEEDS = {\n")
        f.write('"meta": %s,\n' % json.dumps(meta))
        f.write('"openings": [\n%s\n],\n' % ",\n".join(json.dumps(o, ensure_ascii=False) for o in openings))
        f.write('"families": [\n%s\n]\n' % ",\n".join(json.dumps(x, ensure_ascii=False) for x in families))
        f.write("};\n")

    total = sum(len(x["s"]) for x in families)
    kinds = collections.Counter()
    for x in families:
        kinds[x["k"]] += len(x["s"])
    print("%d openings, %d families, %d searches" % (len(openings), len(families), total))
    print("by kind:", ", ".join("%s %d (%d%%)" % (k, n, round(100 * n / total)) for k, n in kinds.most_common()))
    if skipped:
        print("not sorted yet:", " ".join(skipped))
    print("wrote", out, "%.1f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    main()
