"""Offer unclaimed leads for one discovery round. Reading the queue never consumes a lead."""
from collections import Counter, defaultdict
from random import Random
import re

from build import assemble

# This rotation surfaces low-stakes examples. Other paths into the research stay open.
AREAS = {
    "Food and cooking", "Home and repairs", "Work and side business", "Celebrations and holidays",
    "Yard and garden", "Kids and school", "Travel", "Tech and devices", "Hobbies and making",
    "Sports and fitness", "Shopping and clothes", "Games and entertainment",
}
ARTIFACT = re.compile(r"\b(csv|pdf|jpeg|jpg|images?|photos?|pictures?|videos?|audio|sheets?|"
                      r"excel|files?|lists?|texts?|print(?:ed|ing|able|s)?|booklets?|labels?|receipts?|invitations?|"
                      r"captions?|schedule\w*|calendars?|reports?|logos?|posters?|maps?|cards?|tickets?|"
                      r"grades?|shifts?|hours?|boxes?|curtains?|tablecloths?|frames?|banners?|books?|"
                      r"binder|patterns?|buttonholes?|stitches|yarn|seats?|pack(?:ing)?|charts?|tables?)\b")
ACTION = re.compile(r"\b(fit|size|split|measure|track|organize|plan|compare|convert|send|calculate|"
                    r"how many|how wide|how long|how tall|how far|how big|what to bring|when to)\b")


SPECIALIST = re.compile(r"\b(front seat|booster|dosage|diagnos\w*|plasma|laws?|tax(?:es)?|wiring|"
                        r"medicine|pregnan\w*|safety|medical|repair|health|password|injur\w*|loan|mortgage|electrical)\b")


def contrast(pool, rng):
    """Pair an observed question with a longer version that might change the task."""
    variants = defaultdict(list)
    for q in sorted(pool):
        if not ARTIFACT.search(q):
            continue
        words = q.split()
        for i in range(len(words) - 1, 3, -1):
            shorter = " ".join(words[:i])
            if shorter in pool and words[i-1] not in {"a", "the", "i", "to", "for", "my", "in", "of", "with"}:
                variants[shorter].append(q)
                break
    if variants:
        base = rng.choice(sorted(variants))
        return base, rng.choice(variants[base])


def candidates(data):
    history = data["discoveries"]
    rng = Random("|".join(r["id"] for r in history))
    recent = {row["id"] for r in history[:4] for row in r["findings"]}
    linked = {q for job in data["jobs"] for q in job.get("phrases", [])}
    passed = {row["phrase"] for r in history for row in r["passes"]}
    taken = linked | passed
    plain = {r[0]: r[4] for r in data["words"] if r[3] == "plain"}
    families = data["families"]
    seen = Counter(plain[q] for q in taken if q in plain)
    areas = Counter(families[i]["a"] for i in seen)
    openings = Counter(families[i]["o"] for i in seen)
    by_family = defaultdict(list)
    for q, i in plain.items():
        if (q not in taken and families[i]["a"] in AREAS and families[i]["k"] not in ("fact", "other")
                and not SPECIALIST.search(q + " " + families[i]["n"].lower())):
            by_family[i].append(q)

    # Vary the field before choosing a family. A family with 70 variants gets one chance.
    kinds = ["yours", "decide", "steps", "any"]
    rng.shuffle(kinds)
    picks, used_areas, used_openings = [], set(), set()
    for kind in [*kinds, None]:
        eligible = [i for i in by_family if families[i]["a"] not in used_areas
                    and families[i]["o"] not in used_openings and (kind in (None,"any") or families[i]["k"] == kind)]
        if not eligible:
            continue

        def concrete(q):
            return int(bool(ARTIFACT.search(q))) + int(bool(ACTION.search(q)))

        def order(i):
            f = families[i]
            signal = max(map(concrete, by_family[i])) if kind else int(any(ACTION.search(q) for q in by_family[i]))
            return (seen[i], -signal, areas[f["a"]], openings[f["o"]], rng.random())

        i = min(eligible, key=order)
        f = families[i]
        used_areas.add(f["a"])
        used_openings.add(f["o"])
        pool = by_family[i]
        strongest = max(map(concrete, pool))
        target = [q for q in pool if concrete(q) == strongest] if kind else [q for q in pool if ACTION.search(q)]
        phrase = rng.choice(sorted(target or pool))
        picks.append((f["a"], phrase, f["n"], data["openings"][f["o"]]))

    groups = defaultdict(list)
    new_samples = defaultdict(list)
    for q, group, band, sample, *_ in data["words"]:
        if q in taken or SPECIALIST.search(q):
            continue
        if sample.startswith("suggestions-"):
            new_samples[sample].append((q, group))
        if (band and q not in plain and sample != "pricing-ads"
                and len(q.split()) >= 4 and ARTIFACT.search(q)):
            groups[group].append(q)
    if groups:
        group = rng.choice(sorted(groups))
        picks.append(("Planner", rng.choice(sorted(groups[group])), group, ""))
    chosen = {phrase for _, phrase, _, _ in picks}
    for sample in sorted(new_samples, reverse=True):
        pool = [(q, g) for q, g in new_samples[sample] if q not in chosen]
        if pool:
            q, group = rng.choice(pool)
            picks.append((data["sets"][sample]["label"], q, group, ""))
            break
    older = [j for j in data["jobs"] if j["id"] not in recent and j["state"] in ("try", "look")]
    retry = rng.choice(older) if older else None
    pool = {q for group in by_family.values() for q in group}
    pool.update(q for sample in new_samples.values() for q, _ in sample)
    pair = contrast(pool.difference(q for _, q, _, _ in picks), rng)
    if pair:
        picks.extend([("Compare A", pair[0], "What is the person trying to do?", ""),
                      ("Compare B", pair[1], "Do the extra words change the input, rule or output?", "")])
    return picks, retry


def main():
    data = assemble()
    previous = data["discoveries"]
    print(f"{len(data['jobs'])} cases. Last round {previous[0]['id'] if previous else 'none'}.")
    for report in previous[:2]:
        print(report["title"], "—", report["lesson"])
    picks, retry = candidates(data)
    print("\nExamples to investigate. Read the actual words before relying on the family label.")
    for area, phrase, family, opening in picks:
        print(f"  {area}  /  {phrase}\n    {family}" + (f"  /  {opening} …" if opening else ""))
    print("\nOutside the archive — follow a new workaround, rule, lost command or real request.")
    if retry:
        print("Challenge an earlier conclusion —", retry["id"], "/", retry.get("check", {}).get("next", retry["test"]))
    print("Published cases and reasoned passes advance the rotation. See DISCOVERY.md.")


if __name__ == "__main__":
    main()
