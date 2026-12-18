"""Join the Google suggestion captures to the notebook without assigning them volumes."""
from collections import defaultdict
import csv
import json
from pathlib import Path
import sys

HOME = Path(__file__).resolve().parent
SNAPSHOT = HOME / "searches" / "pricing-2026-12-18.json"
PREFIX = "how much should i charge for "


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_pricing(atlas):
    """Copy only returned phrases, published group labels and Planner observations."""
    probes = read(atlas / "suggest-2026-12-18.json")
    groups = defaultdict(dict)
    for probe in probes.values():
        for q in probe["items"]:
            groups[q][probe["group"]] = None
    families = [b["title"] for b in read(atlas / "briefs.json")]
    labels = {j["q"]: j["family"] for j in read(atlas / "jobs.json") if j["q"].startswith(PREFIX)}
    with (atlas / "bands.csv").open(encoding="utf-8", newline="") as stream:
        planner = {r["query"]: r["reported"] for r in csv.DictReader(stream)}
    rows = []
    for q in sorted(set(groups) | set(labels) | set(planner)):
        rows.append([q, list(groups.get(q, {})), labels.get(q), planner.get(q)])
    with SNAPSHOT.open("w", encoding="utf-8") as output:
        output.write('{"probes": ' + str(len(probes)) + ',\n"families": ' + json.dumps(families, ensure_ascii=False))
        output.write(',\n"rows": [\n' + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]}\n')


def capture(label, date, desc):
    return {"label": label, "collected": date, "desc": desc, "period": date,
            "market": "Google suggestions · US · English", "suggestions": True}


def add_collections(words, sets):
    plain = HOME / "plain-questions"
    raw = read(plain / "suggestions-2026-12-17.json")
    mapped = (plain / "needs.js").read_text(encoding="utf-8")
    data = json.loads(mapped.split(" = ", 1)[1].strip().rstrip(";"))
    openings = {item["id"]: item["text"] for item in data["openings"]}
    sources = defaultdict(list)
    for opening, result in raw.items():
        for phrase in result["items"]:
            sources[phrase].append(opening.strip())
    families, assigned = [], set()
    for family in data["families"]:
        opening = openings[family["o"]]
        for q in family.pop("s"):
            if q in assigned or not sources.get(q) or opening != sources[q][0]:
                raise ValueError(f"Check the first recorded opening for {q!r}")
            assigned.add(q)
            words.append([q, family["n"], "", "plain", len(families)])
        families.append(family)
    if assigned != sources.keys():
        raise ValueError("The first question map and the saved suggestions disagree")
    repeats = {q: origins[1:] for q, origins in sources.items() if len(origins) > 1}
    sets["plain"] = capture("First batch", "2026-12-17",
        f"{len(openings)} openings, {len(families):,} families. Google sometimes changed the wording. "
        "The first opening gets each phrase. A model grouped the suggestions and wrote the notes.")

    pricing = read(HOME / "charge/evidence/census.json")["items"]
    received = defaultdict(list)
    for opening, replies in pricing.items():
        for q in replies:
            received[q].append(opening.strip())
    words.extend([q, " • ".join(stems), "", "charge"] for q, stems in received.items())
    sets["charge"] = capture("Pricing study", "2026-12-17",
        f"{len(pricing)} openings about pricing. Includes other answers Google returned to those prompts.")
    trades = read(HOME / "field-service/searches.json")
    for row in trades["evidence"]:
        group = " · ".join(filter(None, [row["seed"], row["tier"], row["step"]]))
        words.append([row["search"], group, "", "service"])
    sets["service"] = capture("Field service", trades["date"],
        "All returned phrases, including those classified as off-topic. Word rules assigned the trade and step.")

    snapshot = read(SNAPSHOT)
    labels = {}
    for q, groups, family, reported in snapshot["rows"]:
        if groups:
            words.append([q, " • ".join(groups), "", "expansion"])
        if family is not None:
            labels[q] = family
        if reported:
            band = "Unreported" if reported == "Unknown" else reported
            words.append([q, "Pricing" if q.startswith(PREFIX) else "Comparison term", band, "pricing-ads"])
    sets["expansion"] = capture("Pricing follow-up", "2026-12-18",
        f"All suggestions from {snapshot['probes']} prompts, including unexpected wording. "
        "The pricing families span multiple collections.")
    sets["pricing-ads"] = dict(label="Pricing Planner", collected="2026-12-18",
        market="Google Ads · US · All languages", period="Dec 2025 – Nov 2026",
        desc="Pricing questions and comparison terms. Unreported means Google returned a dash. "
             "A missing separate row is recorded separately.")
    for path in sorted((HOME / "searches/suggestions").glob("*.json")):
        source = read(path)
        key = "suggestions-" + path.stem
        sets[key] = capture(source["label"], source["collected"], source["description"])
        groups = defaultdict(list)
        for stem, items in source["openings"].items():
            for q in items:
                phrase = " ".join(q.lower().split())
                if phrase and stem not in groups[phrase]:
                    groups[phrase].append(stem)
        if not groups:
            raise ValueError(f"Empty suggestion sample {path.name}")
        words.extend([q, " • ".join(stems), "", key] for q, stems in groups.items())
    return dict(openings=openings, families=families, repeats=repeats,
                pricingNames=snapshot["families"], pricingLabels=labels)


if __name__ == "__main__":
    save_pricing(Path(sys.argv[1]))
