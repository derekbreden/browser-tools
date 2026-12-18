"""Who asks what to charge for photos, from the evidence one folder up.

Run from the repository root: python3 research/charge/first-screens/who.py
"""
import collections
import csv
import json
import re
from pathlib import Path

EVIDENCE = Path(__file__).resolve().parent.parent / "evidence"

rows = [r for r in csv.reader(open(EVIDENCE / "askers-creative.tsv"), delimiter="\t") if len(r) >= 13 and r[1] == "yes"]
photos = [
    r for r in rows
    if re.search(r"photo|shoot|portrait|session|headshot|wedding|camera|senior pictures|gig photographer", r[12], re.I)
    and not re.search(r"video editor|illustrat|logo|coloring book|watercolor|perfume|painter|scanning", r[12], re.I)
]
portraits = [r for r in photos if re.search(r"family|portrait|maternity|newborn|senior|couple|engagement|mini|pregnan|headshot", r[12], re.I)]

print(f"{len(rows)} posts about creative work, {len(photos)} about taking photos, {len(portraits)} about a portrait session")
for name, group in (("photos", photos), ("portrait sessions", portraits)):
    print(name)
    for label, column in (("stage", 3), ("who asked", 2), ("asks for", 4)):
        print("  ", label, dict(collections.Counter(r[column] for r in group).most_common()))

strings = set()


def walk(value):
    if isinstance(value, str):
        strings.add(value.lower())
    elif isinstance(value, dict):
        for inner in value.values():
            walk(inner)
    elif isinstance(value, list):
        for inner in value:
            walk(inner)


walk(json.load(open(EVIDENCE / "census.json")))
endings = [s for s in strings if re.search(r"photo|portrait|headshot|shoot|pictures|wedding photog|senior pic", s)]
stage = r"professional|experienced|\bpro\b|established|expert|years|business|full.?time|part.?time|student|hobby|amateur"
print(f"{len(endings)} of Google's endings are about photos; {sum('beginner' in s for s in endings)} say beginner; "
      f"{sum(bool(re.search(stage, s)) for s in endings)} name any other stage")
