"""Look for the same activity under different questions. The sample is not a demand estimate."""
import argparse
import json
from pathlib import Path
import re
from collections import defaultdict
from random import Random

from build import assemble

# Only a starting mix. A direct lookup searches all subjects and all collections.
AREAS = {"Food and cooking", "Home and repairs", "Work and side business", "Celebrations and holidays",
         "Yard and garden", "Kids and school", "Travel", "Tech and devices", "Hobbies and making",
         "Sports and fitness", "Shopping and clothes", "Games and entertainment", "Pets and animals"}
GENERIC = set("""after again average baby best better before between big bottom bring charge cheap cheaper
city choose company compare cost costs country daily different does doing down every extra find first free
from getting give going good have help high home into keep know large last left like list long make making
many mean measure more most much near need number often only over part people person plan price right same
second should size small some start take tell than that them these they thing this time today under using
very want what when where which will with without work working worth write year years your""".split())
SPECIALIST = re.compile(r"\b(booster|dosage|diagnos\w*|laws?|tax(?:es)?|wiring|medicine|pregnan\w*|safety|"
                        r"medical|health|password|injur\w*|loan|mortgage|electrical|insurance|surgery|sick)\b")


def words(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def stems(text):
    return {term[:-1] if term.endswith("s") and not term.endswith(("ss", "us", "is", "ies")) else term
            for term in words(text) if len(term) >= 4 and term.isalpha()}


def group_archive(data, terms):
    groups = defaultdict(dict)
    for q, group, _, sample, *rest in data["words"]:
        if not any(re.search(r"\b" + re.escape(term) + r"s?\b", q) for term in terms):
            continue
        label = data["sets"][sample]["label"]
        if sample == "plain":
            family = data["families"][rest[0]]
            label += " · " + data["openings"][family["o"]] + " …"
        groups[label][q] = group
    return groups


def opportunities(data, rng):
    """Find common subjects across openings, weighting breadth over repetition of one prompt."""
    phrases = defaultdict(lambda: defaultdict(list))
    exclude = stems(" ".join(data["openings"].values())) | GENERIC
    studied = {term for r in data["discoveries"] for term in (r.get("study") or {}).get("subjects", [])}
    passed = {p["phrase"] for r in data["discoveries"] for p in r["passes"]}
    for q, _, _, sample, *rest in data["words"]:
        if sample != "plain" or q in passed or SPECIALIST.search(q):
            continue
        family = data["families"][rest[0]]
        if family["a"] not in AREAS:
            continue
        for stem in sorted(stems(q) - exclude):
            if stem in studied:
                continue
            phrases[family["a"], stem][family["o"]].append(q)
    by_area = defaultdict(list)
    for (area, term), groups in phrases.items():
        if len(groups) >= 3:
            by_area[area].append(term)
    areas = sorted(by_area)
    rng.shuffle(areas)
    for area in areas:
        terms = sorted(by_area[area])
        term = rng.choices(terms, weights=[min(len(phrases[area, t]), 8) for t in terms])[0]
        groups = phrases[area, term]
        yield area, term, [rng.choice(groups[o]) for o in rng.sample(sorted(groups), min(5, len(groups)))]


def show_topic(data, terms):
    groups = group_archive(data, terms)
    distinct = set().union(*(set(g) for g in groups.values()))
    print(f"{len(distinct)} distinct phrases across {len(groups)} source or opening groups. Check meanings.")
    for label, rows in groups.items():
        print("\n" + label)
        for q in rows:
            print("  ", q)
    print("\nRelated cases")
    for j in data["jobs"]:
        if distinct.intersection(j.get("phrases", [])) or any(
            re.search(r"\b" + re.escape(t) + r"s?\b", j["title"].lower()) for t in terms
        ):
            print(" ", j["title"], "·", j["id"], "·", data["states"][j["state"]])
    for r in data["discoveries"]:
        study = r.get("study")
        if not study:
            continue
        if any(distinct.intersection(qs) for _, qs, _ in study["stages"]):
            print("  Study ·", r["title"], "· index.html#discoveries/" + r["id"])
        for i, (title, qs, _) in enumerate(study.get("directions", [])):
            if distinct.intersection(qs):
                print("  Proposed ·", title, f"· index.html#discoveries/{r['id']}/ideas/{i}")
    print("Check personal accounts, adjacent terms and excluded samples by hand. Group by a shared decision.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("topics", nargs="*", help="Search across collections, e.g. curtain drape or 'picture frame'")
    parser.add_argument("--studio", action="store_true", help="Follow leads returned by design teams")
    args = parser.parse_args()
    data = assemble()
    if args.studio:
        jobs = {j["id"]: j for j in data["jobs"]}
        lessons = Path(__file__).resolve().parents[1] / "studio/lessons.json"
        for item in json.loads(lessons.read_text()):
            if not (lead := item.get("discovery")):
                continue
            job = jobs[lead["job"]]
            if args.topics and not any(t.lower() in str((job, item)).lower() for t in args.topics):
                continue
            print(f"\n{job['title']} · {job['state']} · index.html#job/{job['id']}")
            print(" ", item["question"], lead["task"])
            print(f"  python3 studio/round.py start {job['id']} /tmp/{job['id']}-brief")
        return
    if args.topics:
        show_topic(data, [x.lower().strip() for x in args.topics if x.strip()])
        return
    history = data["discoveries"]
    rng = Random("|".join(r["id"] for r in history))
    print("Which questions belong to one person's unfinished job? These word matches are leads.")
    for area, term, questions in list(opportunities(data, rng))[:5]:
        print(f"\n{area}  /  {term}")
        print("\n".join("  " + q for q in questions))
        context = stems(" ".join(questions)) - GENERIC - {term}
        others = [(group, q) for group, rows in group_archive(data, [term]).items()
                  if not group.startswith(data["sets"]["plain"]["label"])
                  for q in rows if q not in questions and not SPECIALIST.search(q) and stems(q) & context]
        if others:
            group, q = rng.choice(others)
            print(f"  Other collection · {group} · {q}")
    extra = defaultdict(list)
    passed = {p["phrase"] for r in history for p in r["passes"]}
    for q, _, band, sample, *_ in data["words"]:
        if q in passed or SPECIALIST.search(q):
            continue
        if sample.startswith("suggestions-") or (band and len(q.split()) >= 5):
            extra[sample].append(q)
    if extra:
        sample = rng.choice(sorted(extra))
        print("\nAnother starting point ·", data["sets"][sample]["label"], "·", rng.choice(extra[sample]))
    print("\nRun python3 research/discovery.py SUBJECT to see its other openings, including pricing and service work.")
    print("Follow another route outside this list. Find what gets handed from one person to the next.")
    studies = [r for r in history if r.get("study")]
    if studies:
        covered = {q for r in studies for _, qs, _ in r["study"]["stages"] for q in qs}
        directions = [row for r in studies for row in r["study"].get("directions", [])
                      if not covered.intersection(row[1])]
        for title, questions, idea in rng.sample(directions, min(2, len(directions))):
            print("\nProposed connection ·", title)
            print("  " + " → ".join(questions))
            print(" ", idea)
        prior = rng.choice(studies)
        print("\nChallenge or transfer an earlier idea:", prior["title"], "—", prior["study"]["experiment"])
    print("Choose a direction. Show the experience and the usable result. See research/DISCOVERY.md.")


if __name__ == "__main__":
    main()
