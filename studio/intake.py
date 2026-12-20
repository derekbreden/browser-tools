"""A search sample, optional theme notes, and clean ad entrances."""
from collections import defaultdict
from html import escape
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
QUESTIONS = ("need", "alternative", "promise", "scan", "change", "leave", "swap", "next")


def _load_structured_search_index():
    """Read structured search CSV/JSON sources directly instead of scraping compiled HTML."""
    research_dir = ROOT / "research"
    if not (research_dir / "searches" / "sets.json").is_file():
        return None
    added = False
    if str(research_dir) not in sys.path:
        sys.path.insert(0, str(research_dir))
        added = True
    try:
        from build import keyword_table
        from suggestions import add_collections
        words, sets = keyword_table()
        add_collections(words, sets)
        return {"words": words, "sets": sets}
    except Exception:
        return None
    finally:
        if added and str(research_dir) in sys.path:
            sys.path.remove(str(research_dir))


def _filter_book(book, pattern):
    match = re.compile(pattern, re.I).search
    rows = defaultdict(list)
    for words, _, band, key, *_ in book["words"]:
        if match(words):
            src = book["sets"][key]
            entry = dict(
                source=src["label"],
                date=src["collected"],
                market=src["market"],
                band=band,
                collection=key,
            )
            if entry not in rows[words]:
                rows[words].append(entry)
    return dict(sorted(rows.items()))


def select_words(html, pattern):
    """Fallback parser when reading an explicit historical HTML notebook snapshot."""
    book = json.loads(html.split('<script type="application/json" id="data">', 1)[1].split('</script>', 1)[0])
    return _filter_book(book, pattern)


def sample(path, pattern):
    """Query structured research sources directly when available, with clean HTML fallback."""
    target = Path(path) if path is not None else None
    if target is not None and target.suffix.lower() == ".json" and target.is_file():
        data = json.loads(target.read_text(encoding="utf-8"))
        if "words" in data and "sets" in data:
            return _filter_book(data, pattern)
    book = _load_structured_search_index()
    if book is not None:
        return _filter_book(book, pattern)
    if target is not None and target.is_file():
        return select_words(target.read_text(encoding="utf-8"), pattern)
    raise FileNotFoundError("No structured research sources or fallback notebook found")


def observations(out, plan):
    merged = {}
    if plan.get("pattern"):
        found = None
        if revision := plan.get("archiveRevision"):
            if not re.fullmatch("[0-9a-f]{40}", revision):
                raise ValueError("Use a full notebook revision")
            html = subprocess.check_output(["git", "-C", ROOT, "show", revision + ":research/index.html"], text=True)
            found = select_words(html, plan["pattern"])
        else:
            book = _load_structured_search_index()
            if book is not None:
                found = _filter_book(book, plan["pattern"])
            elif out is not None and (out / "browser/research/index.html").is_file():
                found = select_words((out / "browser/research/index.html").read_text(encoding="utf-8"), plan["pattern"])
            else:
                found = {}
        for words, entries in found.items():
            merged[words] = list(entries)
    if family_sources := plan.get("sources_data"):
        for words, entries in family_sources.items():
            bucket = merged.setdefault(words, [])
            for entry in entries:
                if entry not in bucket:
                    bucket.append(entry)
    return dict(sorted(merged.items()))


def seed(pattern, dest):
    found = observations(None, dict(pattern=pattern))
    if not found:
        raise ValueError("No indexed phrases. Broaden the wording or investigate a non-search entry.")
    dest.mkdir(parents=True, exist_ok=False)

    def save(name, value):
        (dest / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    save("sources.json", found)
    save("theme.json", dict(
        title="",
        pattern=pattern,
        scope="",
        shared="",
        split="",
        rival="",
        groups={},
        outside={},
        terms="terms.json",
    ))
    save("terms.json", [dict(words=w, group="", id="") for w in found])
    return len(found)


def attach(family, plan, source_rows):
    """Attach optional search-theme metadata without crashing on unassigned phrases or optional prose."""
    searches = {r["id"]: r for r in family["rows"] if r["kind"] == "search"}
    by_id = set()
    used = set()
    theme = {k: v for k, v in plan.items() if k not in ("terms", "sources", "sources_data")}
    theme.setdefault("title", family.get("title", family["id"]))
    for field in ("scope", "shared", "split", "rival"):
        theme.setdefault(field, "")
    theme.setdefault("groups", {})
    theme.setdefault("outside", {})

    for raw_term in plan.get("terms") or []:
        key = raw_term.get("id")
        words = raw_term.get("words")
        if not key or key not in searches or searches[key]["words"] != words:
            raise ValueError(f"Wrong search or destination for {family['id']}/{key}: {words}")
        if key in by_id or words in used:
            raise ValueError(f"Duplicate search assignment for {words}")

        group = raw_term.get("group") or ""
        if group and theme["groups"] and group not in theme["groups"]:
            raise ValueError(f"Unexplained group for {words}")

        brief = dict(raw_term)
        for name in QUESTIONS:
            val = brief.get(name)
            if name == "scan":
                if val is None:
                    brief[name] = []
                elif isinstance(val, list):
                    brief[name] = [str(v).strip() for v in val if isinstance(v, str) and v.strip()]
                else:
                    raise ValueError(f"Invalid scan list for {words}")
            else:
                brief[name] = str(val).strip() if isinstance(val, str) else ""

        by_id.add(key)
        used.add(words)
        searches[key]["brief"] = brief

    for words, entry in theme["outside"].items():
        if words in used:
            raise ValueError(f"Conflicting disposition for {words}")
        if not isinstance(entry, (list, tuple)) or len(entry) != 2:
            raise ValueError(f"Invalid disposition entry for {words}")
        decision, why = entry
        if decision not in ("Hold", "Pass", "Redirect") or not isinstance(why, str) or not why.strip():
            raise ValueError(f"Conflicting or unreasoned disposition for {words}")
        used.add(words)

    unassigned = sorted(set(source_rows) - used)
    family["theme"] = dict(**theme, sources=source_rows, unassigned=unassigned)


def entrances(out, family, row):
    """Only the visitor's words, the proposed result and a direct link to the chosen build."""
    def clean(value):
        return escape(str(value), quote=True)

    headline, body, path = map(clean, row["ad"])
    words = clean(row["words"])
    stem = "visits/" + family["id"] + "/" + row["id"]
    folder = out / stem
    folder.mkdir(parents=True, exist_ok=True)
    row["visits"] = []
    for i, target in enumerate(row["views"].values()):
        if not (out / target.split("#")[0].split("?")[0]).resolve().is_relative_to(out.resolve()):
            raise ValueError(target)
        file = f"{i}.html"
        row["visits"].append(stem + "/" + file)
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
</main></html>""", encoding="utf-8")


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
        unassigned = t.get("unassigned") or []
        print(f"  {len(t['sources'])} distinct phrases · {len(t['outside'])} set aside · {len(unassigned)} unassigned")
        for group in t.get("groups", {}):
            print(" ", group)
            for row in routes:
                b = row.get("brief") or {}
                if b.get("group") == group:
                    print("   ", row["words"], "→", row["ad"][0], "→", list(row["views"].values())[row["entry"]])
                    if b.get("next"):
                        print("      Next ·", b["next"])
        for word, (state, why) in t.get("outside", {}).items():
            print(" ", state, "·", word, "·", why)
