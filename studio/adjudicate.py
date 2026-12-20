"""Executable Playwright DOM/state invariant checks, structural bare-query briefs, and wrench records."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
CHECK_PAGE_MJS = HERE / "check_page.mjs"

VALID_MODES = ("working-tool", "door-first", "page")
BARE_QUERY_BRIEF_KEYS = frozenset({"query", "url"})
MAX_BARE_QUERY_LEN = 120

EXECUTABLE_CHECKS = {
    "no-runtime-errors": "Zero uncaught pageerror exceptions and zero HTTP >= 400 local asset failures.",
    "no-horizontal-overflow": "Zero horizontal overflow (scrollWidth <= clientWidth) at 375x812 and 1280x800.",
    "no-layout-collisions": "Zero overlapping visible labels/controls and zero occluded interactive controls.",
    "wcag-contrast": "Computed text-over-effective-background WCAG 2.1 contrast >= 4.5:1 (>= 3.0:1 large text).",
    "no-zero-cost-disclaimer": "Never show 'after costs', 'after fees', or 'after expenses' when cost/fee inputs are $0.",
    "screen1-clarity": "Zero dark-pattern gates, zero Screen-1 formula bloat (Wrench #1), and no giant premature total in door-first mode (Wrench #2).",
    "interactive-invariants": "Declarative Playwright state checks: headline updates on input change, private cost isolation, saved quote immutability.",
    "structural-bare-query-brief": "Gate 3 blind-visit brief schema strictly accepts/emits only {'query', 'url'} (zero scenario/story fields).",
}


def _require_str(obj, field, ctx="record"):
    value = obj.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{ctx} missing non-empty '{field}'")
    return value.strip()


def validate_bare_query_brief(brief):
    """Structurally enforce bare-query blind-visit isolation: ONLY {'query', 'url'} allowed."""
    if not isinstance(brief, dict):
        raise ValueError("Bare-query brief must be a JSON object")
    extra = sorted(set(brief.keys()) - BARE_QUERY_BRIEF_KEYS)
    if extra:
        raise ValueError(
            f"Bare-query brief forbids extra fields ({', '.join(extra)}); only 'query' and 'url' are allowed"
        )
    missing = sorted(BARE_QUERY_BRIEF_KEYS - set(brief.keys()))
    if missing:
        raise ValueError(f"Bare-query brief missing required field(s): {', '.join(missing)}")

    query = _require_str(brief, "query", "bare-query brief")
    if "\n" in query or "\r" in query:
        raise ValueError("Bare-query 'query' must be a single-line search phrase, not a multi-line story")
    if len(query) > MAX_BARE_QUERY_LEN:
        raise ValueError(f"Bare-query 'query' exceeds {MAX_BARE_QUERY_LEN} characters; pass only the bare search phrase")

    url = _require_str(brief, "url", "bare-query brief")
    parsed = urlsplit(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError(f"Bare-query 'url' must be an http:// or https:// URL: {url}")

    return {"query": query, "url": url}


def build_bare_query_brief(query, url):
    """Construct a structurally isolated Gate 3 blind-visit brief containing ONLY query and url."""
    return validate_bare_query_brief({"query": query, "url": url})


def render_bare_query_prompt(brief):
    """Render the Gate 3 blind-visit prompt strictly from validated {'query', 'url'}."""
    clean = validate_bare_query_brief(brief)
    return (
        f"You searched Google for \"{clean['query']}\" and opened this page:\n\n"
        f"    {clean['url']}\n\n"
        "Before you tap or scroll, tell me your first reaction in your own words, "
        "what you think the page is asking you to do first, and what you expect to happen. "
        "Then try using it as someone who just ran that search, stop wherever you would in real life, "
        "and tell me what you would do next or whether you would go back to Google."
    )


def validate_wrench(record):
    """Validate a structured Derek-correction post-mortem backed by executable/structural checks."""
    if not isinstance(record, dict):
        raise ValueError("Wrench post-mortem must be an object")
    wid = _require_str(record, "id", "wrench")
    if not re.fullmatch(r"[a-z0-9-]+", wid):
        raise ValueError(f"Wrench id must be kebab-case: {wid}")
    date = _require_str(record, "date", "wrench")
    datetime.fromisoformat(date)
    required = (
        "source",
        "family",
        "route",
        "what_caught",
        "earliest_stage_missed",
        "why_judges_missed",
        "structural_product_fix",
    )
    clean = {k: _require_str(record, k, "wrench") for k in required}

    checks = record.get("executable_checks")
    if not isinstance(checks, list) or not checks or not all(isinstance(c, str) and c in EXECUTABLE_CHECKS for c in checks):
        raise ValueError(
            f"Wrench '{wid}' must list non-empty valid 'executable_checks' from {sorted(EXECUTABLE_CHECKS)}"
        )

    out = {
        "id": wid,
        "date": date,
        **clean,
        "executable_checks": list(dict.fromkeys(checks)),
        "lesson_candidate": str(record.get("lesson_candidate") or "").strip(),
    }
    if quotes := record.get("derek_quotes"):
        if not isinstance(quotes, list) or not all(isinstance(q, str) and q.strip() for q in quotes):
            raise ValueError("derek_quotes must be a list of non-empty strings")
        out["derek_quotes"] = [q.strip() for q in quotes]
    return out


def load_wrenches(directory=None):
    """Load and validate all structured wrench records under studio/wrenches/."""
    folder = Path(directory) if directory else HERE / "wrenches"
    if not folder.is_dir():
        return []
    return [validate_wrench(json.loads(p.read_text(encoding="utf-8"))) for p in sorted(folder.glob("*.json"))]


def check_page(target, mode="working-tool", spec=None, viewports=None, root=None, timeout=60):
    """Run the real Playwright DOM/state checker (studio/check_page.mjs) and return its JSON report."""
    if mode not in VALID_MODES:
        raise ValueError(f"Invalid mode '{mode}' (expected one of {VALID_MODES})")
    cmd = ["node", str(CHECK_PAGE_MJS), str(target), "--mode", mode, "--json"]
    if root:
        cmd.extend(["--root", str(root)])
    if viewports:
        vp_str = ",".join(viewports) if isinstance(viewports, (list, tuple)) else str(viewports)
        cmd.extend(["--viewports", vp_str])

    tmp_spec = None
    try:
        if isinstance(spec, dict):
            tf = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8")
            json.dump(spec, tf, ensure_ascii=False, indent=2)
            tf.close()
            tmp_spec = Path(tf.name)
            cmd.extend(["--spec", str(tmp_spec)])
        elif spec is not None:
            cmd.extend(["--spec", str(spec)])

        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        if proc.returncode not in (0, 1):
            raise RuntimeError(f"check_page.mjs failed (exit {proc.returncode}): {proc.stderr.strip() or proc.stdout.strip()}")
        return json.loads(proc.stdout)
    finally:
        if tmp_spec and tmp_spec.exists():
            tmp_spec.unlink()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)

    chk = sub.add_parser("check", help="Run real Playwright DOM/state invariants on a local HTML file or URL")
    chk.add_argument("target", help="Local HTML file path or http(s) URL")
    chk.add_argument("--mode", choices=VALID_MODES, default="working-tool")
    chk.add_argument("--root", type=Path, help="Optional web root directory for local file serving")
    chk.add_argument("--spec", type=Path, help="Optional JSON spec for interactive state invariants")
    chk.add_argument("--viewports", help="Comma-separated WxH list (default: 375x812,1280x800)")

    br = sub.add_parser("brief", help="Build or validate a structurally isolated Gate 3 bare-query brief ({query, url} only)")
    br.add_argument("--query", help="Exact bare Google search phrase")
    br.add_argument("--url", help="Live http(s) URL to test")
    br.add_argument("--validate", type=Path, help="Validate an existing bare-query brief JSON file")
    br.add_argument("--prompt", action="store_true", help="Print the clean Gate 3 prompt text instead of JSON")

    wr = sub.add_parser("wrench", help="Validate a wrench post-mortem JSON file (or all files in studio/wrenches/)")
    wr.add_argument("record", type=Path, nargs="?")

    args = parser.parse_args(argv)

    if args.cmd == "check":
        report = check_page(args.target, mode=args.mode, spec=args.spec, viewports=args.viewports, root=args.root)
        print(json.dumps(report, ensure_ascii=False, indent=2))
        raise SystemExit(0 if report["passed"] else 1)

    if args.cmd == "brief":
        if args.validate:
            brief = validate_bare_query_brief(json.loads(args.validate.read_text(encoding="utf-8")))
        else:
            if not args.query or not args.url:
                parser.error("brief requires either --validate <file> or both --query and --url")
            brief = build_bare_query_brief(args.query, args.url)
        if args.prompt:
            print(render_bare_query_prompt(brief))
        else:
            print(json.dumps(brief, ensure_ascii=False, indent=2))
        return

    if args.cmd == "wrench":
        if args.record:
            validated = validate_wrench(json.loads(args.record.read_text(encoding="utf-8")))
            print(json.dumps(validated, ensure_ascii=False, indent=2))
        else:
            all_wrenches = load_wrenches()
            print(json.dumps(all_wrenches, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
