#!/usr/bin/env python3
"""Split a collection of suggestions into 16 batches for readers to sort.

    python3 sorting/prep.py suggestions-YYYY-MM-DD.json sorting

Writes in/batch-NN.txt (five openings each, one search per line as index<TAB>text) and
index.json (which opening is in which batch and how many searches it has).
"""
import json
import os
import sys

BATCHES = 16


def main():
    src, dst = sys.argv[1], sys.argv[2]
    collection = json.load(open(src, encoding="utf-8"))
    openings = list(collection.keys())
    os.makedirs(os.path.join(dst, "in"), exist_ok=True)
    os.makedirs(os.path.join(dst, "out"), exist_ok=True)
    index = {}
    for batch in range(BATCHES):
        lines = []
        for opening in openings[batch::BATCHES]:
            oid = "o%02d" % openings.index(opening)
            items = collection[opening]["items"]
            index[oid] = {"opening": opening.strip(), "batch": batch, "n": len(items)}
            lines.append("### %s | %s" % (oid, opening.strip()))
            lines.extend("%d\t%s" % (i, search) for i, search in enumerate(items))
            lines.append("")
        open(os.path.join(dst, "in", "batch-%02d.txt" % batch), "w", encoding="utf-8").write("\n".join(lines))
    json.dump(index, open(os.path.join(dst, "index.json"), "w", encoding="utf-8"), indent=1)
    print("%d openings in %d batches, %d searches" % (len(openings), BATCHES, sum(v["n"] for v in index.values())))


if __name__ == "__main__":
    main()
