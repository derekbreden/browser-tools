"""A bounded search sample, its proposed theme and every route back out."""
from collections import defaultdict
from html import escape
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
QUESTIONS = ("need", "alternative", "promise", "scan", "change", "leave", "swap", "next")


def sample(path, pattern):
    return select_words(path.read_text(), pattern)


def observations(out, plan):
    merged = {}
    if plan.get("pattern"):
        if revision := plan.get("archiveRevision"):
            if not re.fullmatch("[0-9a-f]{40}", revision):
                raise ValueError("Use a full notebook revision")
            html = subprocess.check_output(["git", "-C", ROOT, "show", revision + ":research/index.html"], text=True)
            found = select_words(html, plan["pattern"])
        else:
            found = sample(out / "browser/research/index.html", plan["pattern"])
        for words, entries in found.items():
            merged[words] = list(entries)
    if family_sources := plan.get("sources_data"):
        for words, entries in family_sources.items():
            bucket = merged.setdefault(words, [])
            for entry in entries:
                if entry not in bucket:
                    bucket.append(entry)
    return dict(sorted(merged.items()))


def select_words(html, pattern):
    book = json.loads(html.split('<script type="application/json" id="data">', 1)[1].split('</script>', 1)[0])
    match = re.compile(pattern, re.I).search
    rows = defaultdict(list)
    for words, _, band, key, *_ in book["words"]:
        if match(words):
            src = book["sets"][key]
            rows[words].append(dict(source=src["label"], date=src["collected"], market=src["market"],
                                    band=band, collection=key))
    return dict(sorted(rows.items()))


def seed(pattern, dest):
    revision = subprocess.check_output(["git","-C",ROOT,"rev-parse","HEAD"], text=True).strip()
    found = observations(None, dict(pattern=pattern,archiveRevision=revision))
    if not found:
        raise ValueError("No indexed phrases. Broaden the wording or investigate a non-search entry.")
    dest.mkdir(parents=True, exist_ok=False)
    def save(name, value):
        (dest / name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n")
    save("sources.json", found)
    save("theme.json", dict(title="", pattern=pattern, archiveRevision=revision, scope="", shared="", split="", rival="",
                            groups={}, outside={}, terms="terms.json"))
    save("terms.json", [dict(words=w, group="", id="", **{k:[] if k=="scan" else "" for k in QUESTIONS})
                        for w in found])
    return len(found)


def attach(family, plan, source_rows):
    searches = {r["id"]:r for r in family["rows"] if r["kind"] == "search"}
    by_id = set()
    used = set()
    theme = {k:v for k,v in plan.items() if k not in ("terms", "sources", "sources_data")}
    for field in ("title","scope","shared","split","rival","groups"):
        if not theme.get(field):
            raise ValueError(f"Missing {field} for {family['id']}")
    for term in plan["terms"]:
        key, words = term["id"], term["words"]
        if key not in searches or searches[key]["words"] != words:
            raise ValueError(f"Wrong search or destination for {family['id']}/{key}: {words}")
        if key in by_id or words in used:
            raise ValueError(f"Duplicate search assignment for {words}")
        if term["group"] not in theme["groups"]:
            raise ValueError(f"Unexplained group for {words}")
        for name in QUESTIONS:
            value = term.get(name)
            values = value if name == "scan" else [value]
            if not values or not isinstance(values, list) or not all(isinstance(v,str) and v.strip() for v in values):
                raise ValueError(f"Missing {name} for {words}")
        by_id.add(key)
        used.add(words)
        searches[key]["brief"] = term
    if set(searches) != by_id:
        raise ValueError(f"Missing term briefs: {sorted(set(searches) - by_id)}")
    for words, (decision, why) in theme["outside"].items():
        if words in used or decision not in ("Hold","Pass","Redirect") or not why.strip():
            raise ValueError(f"Conflicting or unreasoned disposition for {words}")
        used.add(words)
    if set(source_rows) != used:
        raise ValueError(f"Account for the complete sample. Undecided: {sorted(set(source_rows)-used)}. Outside sample: {sorted(used-set(source_rows))}")
    if not by_id or set(theme["groups"]) != {t["group"] for t in plan["terms"]}:
        raise ValueError(f"Each active group needs an exact search in {family['id']}")
    family["theme"] = dict(**theme, sources=source_rows)


def entrances(out, family, row):
    """Only the visitor's words, the proposed result and a direct link to the chosen build."""
    def clean(value):
        return escape(str(value), quote=True)
    headline, body, path = map(clean, row["ad"])
    words = clean(row["words"])
    stem = "visits/"+family["id"]+"/"+row["id"]
    folder = out / stem
    folder.mkdir(parents=True, exist_ok=True)
    row["visits"] = []
    for i, target in enumerate(row["views"].values()):
        if not (out / target.split("#")[0].split("?")[0]).resolve().is_relative_to(out.resolve()):
            raise ValueError(target)
        file = f"{i}.html"
        row["visits"].append(stem+"/"+file)
        (folder / file).write_text(f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{words}</title>
<link rel="stylesheet" href="../../../visit.css">
<main>
<h1><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>{words}</h1>
<article>
<b>Sponsored</b>
<div>{clean(family["brand"])}</div>
<small>{clean(family["host"])} › {path.replace('/', ' › ')}</small>
<a href="../../../{clean(target)}">{headline}</a>
<p>{body}</p>
</article>
</main></html>""")


def report(families):
    for f in families:
        routes = [r for r in f["rows"] if r["kind"] == "search"]
        if not routes:
            continue
        print(f"\n{f['title']} · {len(routes)} searches")
        if "theme" not in f:
            print("  No research split recorded. Start from the exact searches.")
            continue
        t = f["theme"]
        print(f"  {len(t['sources'])} distinct phrases · {len(t['outside'])} set aside")
        for group in t["groups"]:
            print(" ", group)
            for row in routes:
                b = row["brief"]
                if b["group"] == group:
                    print("   ", row["words"], "→", row["ad"][0], "→", list(row["views"].values())[row["entry"]])
                    print("      Next ·", b["next"])
        for word, (state, why) in t["outside"].items():
            print(" ", state, "·", word, "·", why)
