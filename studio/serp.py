"""Competing-SERP previews, offer matching, and blind-visitor replay for any studio family."""
import argparse
from datetime import datetime, timezone
from html import escape
import json
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
SERP_CAPTURE_MJS = HERE / "serp_capture.mjs"


def to_local_url(path):
    """Map a local file path to a live http://localhost:4777/... URL via local-url (never file://)."""
    resolved = Path(path).resolve()
    if shutil.which("local-url"):
        proc = subprocess.run(["local-url", "--no-check", str(resolved)], capture_output=True, text=True)
        if proc.returncode == 0 and proc.stdout.strip():
            return proc.stdout.strip().splitlines()[0]
    dev_root = (Path.home() / "Developer").resolve()
    if resolved.is_relative_to(dev_root):
        return "http://localhost:4777/dev/" + resolved.relative_to(dev_root).as_posix()
    return str(resolved)

WORD_RE = re.compile(r"[^\W_]+", re.UNICODE)


def _clean_text(value, field):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"Missing or invalid {field}")
    return value.strip()


def validate_result(result):
    if not isinstance(result, dict):
        raise ValueError("Each search result must be an object")
    title = _clean_text(result.get("title"), "result title")
    description = result.get("description", "")
    if not isinstance(description, str):
        raise ValueError("Result description must be a string")
    address = _clean_text(result.get("url"), "result url")
    parsed = urlsplit(address)
    if parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError(f"Search results need public web URLs: {address}")
    sponsored = result.get("sponsored", False)
    if not isinstance(sponsored, bool):
        raise ValueError("Use a boolean to mark a sponsored result")
    clean = {"title": title, "description": description.strip(), "url": address}
    if sponsored:
        clean["sponsored"] = True
    return clean


def validate_capture(capture):
    if not isinstance(capture, dict):
        raise ValueError("Search capture must be an object")
    query = _clean_text(capture.get("query"), "query")
    captured_at = _clean_text(capture.get("capturedAt"), "capturedAt")
    try:
        datetime.fromisoformat(captured_at.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"Invalid ISO timestamp for capturedAt: {captured_at}") from exc
    raw_list = capture.get("list")
    if not isinstance(raw_list, list) or not raw_list:
        raise ValueError("Search capture needs a non-empty ordered result list")
    items = [validate_result(item) for item in raw_list]
    pos = capture.get("proposedPosition")
    if pos is not None:
        if isinstance(pos, bool) or not isinstance(pos, int) or pos < 1 or pos > len(items):
            raise ValueError("proposedPosition must be a 1-based index within list")
    device = capture.get("device", "phone")
    if device not in ("phone", "desktop"):
        raise ValueError(f"Unsupported device: {device}")
    out = {
        "query": query,
        "capturedAt": captured_at,
        "device": device,
        "list": items,
    }
    if pos is not None:
        out["proposedPosition"] = pos
    if source := capture.get("source"):
        out["source"] = str(source).strip()
    if captured_query := capture.get("capturedQuery"):
        out["capturedQuery"] = str(captured_query).strip()
    if note := capture.get("note"):
        out["note"] = str(note).strip()
    return out


def validate_offer(offer):
    if not isinstance(offer, dict):
        raise ValueError("Sponsored offer must be an object")
    raw_terms = offer.get("queryTerms")
    if not isinstance(raw_terms, list) or not raw_terms:
        raise ValueError("A sponsored offer needs queryTerms")
    query_terms = []
    for group in raw_terms:
        alts = group if isinstance(group, list) else [group]
        if not alts or not all(isinstance(w, str) and WORD_RE.fullmatch(w) for w in alts):
            raise ValueError("Each query term must be a whole word or list of whole words")
        query_terms.append([w.lower() for w in alts])
    raw_excl = offer.get("excludeTerms", [])
    if not isinstance(raw_excl, list) or not all(isinstance(w, str) and WORD_RE.fullmatch(w) for w in raw_excl):
        raise ValueError("excludeTerms must be a list of whole words")
    result = validate_result({**offer, "sponsored": True})
    out = {"queryTerms": query_terms, "result": result}
    if raw_excl:
        out["excludeTerms"] = [w.lower() for w in raw_excl]
    return out


def matches_offer(offer, query):
    """Whole-word case-insensitive matching matching Bomcad's visit/search.mjs rules."""
    if not offer or not isinstance(query, str):
        return False
    valid = offer if "result" in offer and "queryTerms" in offer else validate_offer(offer)
    words = set(WORD_RE.findall(query.lower()))
    if any(term in words for term in valid.get("excludeTerms", [])):
        return False
    return all(any(alt in words for alt in group) for group in valid["queryTerms"])


def place_ad(capture, family, row, target_href=None, position=None):
    """Return a copy of capture with the family's proposed ad placed among captured rivals."""
    clean = validate_capture(capture)
    headline, body, display_path = row["ad"]
    host = family["host"]
    brand = family["brand"]
    ad_item = {
        "title": headline,
        "description": body,
        "url": f"https://{host}/{display_path.lstrip('/')}",
        "display": f"{host} › {display_path.replace('/', ' › ')}",
        "brand": brand,
        "sponsored": True,
        "proposed": True,
    }
    if target_href is not None:
        ad_item["href"] = target_href
    items = [dict(item) for item in clean["list"]]
    existing_pos = clean.get("proposedPosition")
    if existing_pos is not None and items[existing_pos - 1].get("sponsored"):
        items.pop(existing_pos - 1)
    slot = position if position is not None else (existing_pos or 1)
    if slot < 1 or slot > len(items) + 1:
        raise ValueError(f"Ad position {slot} out of range for {len(items)} competing results")
    items.insert(slot - 1, ad_item)
    return {
        **clean,
        "query": row["words"],
        "proposedPosition": slot,
        "list": items,
    }


def _display_host(item):
    if item.get("display"):
        return item["display"]
    parsed = urlsplit(item["url"])
    path = " › ".join(part for part in parsed.path.split("/") if part)[:48]
    return f"{parsed.hostname} › {path}" if path else (parsed.hostname or item["url"])


def render_serp_html(placed, family, row):
    """Render an offline competing-SERP blind-visitor page with zero team spoilers."""
    q = escape(placed["query"], quote=True)
    device = escape(placed.get("device", row.get("device", "phone")), quote=True)
    cards = []
    payload = []
    for idx, item in enumerate(placed["list"], 1):
        is_proposed = bool(item.get("proposed"))
        is_sponsored = bool(item.get("sponsored"))
        title = escape(item["title"], quote=True)
        desc = escape(item.get("description", ""), quote=True)
        host_line = escape(_display_host(item), quote=True)
        brand_html = f'<div class="brand">{escape(item["brand"], quote=True)}</div>' if item.get("brand") else ""
        badge = '<b class="sponsored">Sponsored</b>' if is_sponsored else ""
        href = escape(item["href"], quote=True) if is_proposed and item.get("href") else escape(item["url"], quote=True)
        kind = "proposed" if is_proposed else "rival"
        cards.append(
            f'<article data-position="{idx}" data-kind="{kind}">'
            f'{badge}{brand_html}<small>{host_line}</small>'
            f'<a href="{href}" data-position="{idx}" data-kind="{kind}">{title}</a>'
            f'<p>{desc}</p></article>'
        )
        payload.append({
            "position": idx,
            "kind": kind,
            "sponsored": is_sponsored,
            "title": item["title"],
            "url": item["url"],
            "host": urlsplit(item["url"]).hostname or "",
            "description": item.get("description", ""),
        })
    meta_json = json.dumps({
        "family": family["id"],
        "route": row["id"],
        "query": placed["query"],
        "capturedAt": placed["capturedAt"],
        "capturedQuery": placed.get("capturedQuery", placed["query"]),
        "device": placed.get("device", row.get("device", "phone")),
        "proposedPosition": placed["proposedPosition"],
        "results": payload,
    }, ensure_ascii=False).replace("<", r"\u003c")
    return f"""<!doctype html>
<html lang="en" data-device="{device}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{q} · Search</title>
<link rel="stylesheet" href="../../../serp.css">
<body>
<header>
  <form id="search-form" autocomplete="off">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
    <input id="q" name="q" type="search" value="{q}" aria-label="Search">
    <button type="submit">Search</button>
  </form>
</header>
<main id="results" data-proposed-position="{placed['proposedPosition']}">
{chr(10).join(cards)}
</main>
<section id="exit" hidden aria-live="polite"></section>
<script id="serp-data" type="application/json">{meta_json}</script>
<script>
(function(){{
  const meta = JSON.parse(document.getElementById('serp-data').textContent);
  const resultsEl = document.getElementById('results');
  const exitEl = document.getElementById('exit');
  const input = document.getElementById('q');
  const trace = {{
    startedAt: new Date().toISOString(),
    family: meta.family,
    route: meta.route,
    query: meta.query,
    device: meta.device,
    proposedPosition: meta.proposedPosition,
    events: []
  }};
  function downloadTrace() {{
    const blob = new Blob([JSON.stringify(trace, null, 2) + '\\n'], {{type: 'application/json'}});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = meta.family + '-' + meta.route + '-serp-visit.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }}
  function showStop(heading, detail, liveUrl) {{
    resultsEl.hidden = true;
    exitEl.hidden = false;
    exitEl.innerHTML = '';
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    const p = document.createElement('p');
    p.textContent = detail;
    const bar = document.createElement('div');
    bar.className = 'actions';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'primary';
    save.textContent = 'Download visit record';
    save.onclick = downloadTrace;
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'Back to results';
    back.onclick = () => {{ exitEl.hidden = true; resultsEl.hidden = false; input.value = meta.query; }};
    bar.append(save, back);
    if (liveUrl) {{
      const ext = document.createElement('a');
      ext.href = liveUrl;
      ext.target = '_blank';
      ext.rel = 'noopener noreferrer';
      ext.textContent = 'Open live result ↗';
      bar.append(ext);
    }}
    exitEl.append(h2, p, bar);
  }}
  resultsEl.addEventListener('click', (event) => {{
    const link = event.target.closest('a[data-kind]');
    if (!link) return;
    const pos = Number(link.dataset.position);
    const item = meta.results[pos - 1];
    if (link.dataset.kind === 'rival') {{
      event.preventDefault();
      trace.outcome = 'rival';
      trace.selectedPosition = pos;
      trace.selectedRival = {{title: item.title, url: item.url, host: item.host}};
      trace.events.push({{at: new Date().toISOString(), action: 'choose-rival', position: pos, host: item.host, title: item.title}});
      showStop('Chose another result (#' + pos + ' · ' + item.host + ')', item.title + (item.description ? ' — ' + item.description : ''), item.url);
    }} else {{
      trace.outcome = 'entered';
      trace.selectedPosition = pos;
      trace.events.push({{at: new Date().toISOString(), action: 'click-proposed', position: pos, title: item.title}});
    }}
  }});
  document.getElementById('search-form').addEventListener('submit', (event) => {{
    event.preventDefault();
    const next = input.value.trim();
    if (!next || next.toLowerCase() === meta.query.toLowerCase()) {{
      exitEl.hidden = true;
      resultsEl.hidden = false;
      return;
    }}
    trace.outcome = 'reformulated';
    trace.events.push({{at: new Date().toISOString(), action: 'reformulate', from: meta.query, to: next}});
    showStop('Searched again outside this placement', 'Recorded reformulation: “' + next + '”. This controlled page holds results for “' + meta.query + '”.');
  }});
}})();
</script>
</body></html>
"""


def entrances(out, family, row, capture):
    """Write one clean competing-SERP entrance per view in row['views']."""
    clean = validate_capture(capture)
    stem = f"visits/{family['id']}/{row['id']}"
    folder = out / stem
    folder.mkdir(parents=True, exist_ok=True)
    row["serpVisits"] = []
    placed_summary = None
    for idx, target in enumerate(row["views"].values()):
        if not (out / target.split("#")[0].split("?")[0]).resolve().is_relative_to(out.resolve()):
            raise ValueError(target)
        placed = place_ad(clean, family, row, target_href=f"../../../{target}")
        if idx == row.get("entry", 0):
            placed_summary = placed
        filename = f"serp-{idx}.html"
        (folder / filename).write_text(render_serp_html(placed, family, row), encoding="utf-8")
        row["serpVisits"].append(f"{stem}/{filename}")
    summary = placed_summary or place_ad(clean, family, row)
    row["serp"] = {
        "query": summary["query"],
        "capturedAt": summary["capturedAt"],
        "capturedQuery": summary.get("capturedQuery", clean["query"]),
        "device": summary["device"],
        "proposedPosition": summary["proposedPosition"],
        "source": summary.get("source", "Captured Google search results"),
        "note": summary.get("note", ""),
        "rivalCount": sum(1 for item in summary["list"] if not item.get("proposed")),
        "list": [
            {
                "position": i,
                "title": item["title"],
                "host": urlsplit(item["url"]).hostname or "",
                "url": item["url"],
                "description": item.get("description", ""),
                "sponsored": bool(item.get("sponsored")),
                "proposed": bool(item.get("proposed")),
            }
            for i, item in enumerate(summary["list"], 1)
        ],
    }
    return row["serpVisits"]


def earliest_stop(visit):
    """Return the earliest unresolved stop stage for a blind SERP visit."""
    outcome = visit.get("outcome")
    if visit.get("outsidePlacement"):
        return ("search", "Query outside the tested placement")
    if visit.get("selectedRival") or outcome == "rival" or visit.get("exit") == "Chose a different result":
        rival = visit.get("selectedRival") or {}
        host = rival.get("host") or rival.get("title") or "another result"
        return ("search", f"Chose another result ({host})")
    if outcome == "reformulated":
        return ("search", "Reformulated query before entering")
    if outcome == "study limit":
        return ("study-limit", "Blocked by study limitation (untested)")
    if outcome == "left":
        return ("landing", "Left after entering")
    if outcome == "stuck":
        return ("first-action", "Stuck while operating the tool")
    if outcome == "sample only":
        return ("first-action", "Stopped at sample without own data")
    if outcome == "done":
        return ("none", "Completed target job")
    return ("unknown", "Incomplete visit")


def import_bomcad_visit(visit_path):
    """Import a Bomcad bars/ux visit.json into the shared studio SERP + blind-visit schema."""
    path = Path(visit_path)
    raw = json.loads(path.read_text(encoding="utf-8"))
    searches = [s for s in raw.get("searches") or [] if s.get("capturedAt") and s.get("list")]
    if not searches:
        raise ValueError(f"No captured search results in {path}")
    first = searches[0]
    mode = (raw.get("build") or {}).get("mode", "")
    device = "phone" if mode == "Browser" else "desktop"
    capture = validate_capture({
        "query": first["query"],
        "capturedAt": first["capturedAt"],
        "capturedQuery": first["query"],
        "device": device,
        "source": f"Bomcad visit capture ({path.parent.name})",
        "list": first["list"],
        **({"proposedPosition": first["proposedPosition"]} if first.get("proposedPosition") else {}),
    })
    choices = raw.get("searchChoices") or []
    selected = None
    selected_rival = None
    if choices:
        choice = choices[0]
        shown = (raw.get("searches") or [])[choice["search"] - 1]
        pos = choice["position"]
        picked = shown["list"][pos - 1]
        selected = {"search": choice["search"], "position": pos, "title": picked["title"], "url": picked["url"],
                    "host": urlsplit(picked["url"]).hostname or "", "sponsored": bool(picked.get("sponsored"))}
        is_proposed = pos == shown.get("proposedPosition") and picked.get("sponsored")
        if not is_proposed and raw.get("exit") == "Chose a different result":
            selected_rival = selected
    report = raw.get("report") or {}
    intent = raw.get("intent") or {}
    frames = raw.get("frames") or []
    visit = {
        "sourceVisit": path.parent.name,
        "person": raw.get("person", "Reader"),
        "device": device,
        "query": intent.get("query") or first["query"],
        "today": intent.get("today", ""),
        "enough": intent.get("enough", ""),
        "fallback": intent.get("fallback", ""),
        "outcome": "rival" if selected_rival else report.get("outcome", "incomplete"),
        "exit": raw.get("exit", ""),
        "verdict": report.get("verdict", ""),
        "result": report.get("result", ""),
        "draw": report.get("draw", ""),
        "doubt": report.get("doubt", ""),
        "delight": report.get("delight", ""),
        "selected": selected,
        "selectedRival": selected_rival,
        "reformulations": [s["query"] for s in searches[1:] if s["query"] != first["query"]],
        "framesCount": len(frames),
        "evidenceFrame": report.get("evidence", 0),
        "usefulFrame": report.get("useful", 0),
        "hesitationFrame": report.get("hesitation", 0),
    }
    stage, summary = earliest_stop(visit)
    visit["earliestStop"] = {"stage": stage, "summary": summary}
    return {"capture": capture, "visit": visit}


def render_replay(record, out_html):
    """Write a standalone offline HTML replay of a competing-SERP blind visit."""
    capture = validate_capture(record["capture"])
    visit = record["visit"]
    stage, stop_summary = earliest_stop(visit)
    selected_pos = (visit.get("selected") or {}).get("position")
    proposed_pos = capture.get("proposedPosition")
    status_class = "ok" if stage == "none" else "stop"
    items_html = []
    for idx, item in enumerate(capture["list"], 1):
        tags = []
        if item.get("sponsored") or idx == proposed_pos:
            tags.append('<span class="tag ad">Proposed ad</span>')
        if idx == selected_pos:
            tags.append('<span class="tag chosen">Reader clicked</span>')
        host = escape(urlsplit(item["url"]).hostname or item["url"])
        items_html.append(
            f'<li class="{"picked" if idx == selected_pos else ""}">'
            f'<div class="pos">#{idx}</div><div>'
            f'<div class="meta">{host} {"".join(tags)}</div>'
            f'<strong>{escape(item["title"])}</strong>'
            f'<p>{escape(item.get("description", ""))}</p></div></li>'
        )
    ref_html = ""
    if visit.get("reformulations"):
        ref_html = "<p><b>Reformulated queries:</b> " + ", ".join(f"“{escape(q)}”" for q in visit["reformulations"]) + "</p>"
    notes = [
        ("Outcome", visit.get("result")),
        ("What drew them in", visit.get("draw")),
        ("First doubt or stop", visit.get("doubt")),
        ("What delighted them", visit.get("delight")),
    ]
    notes_html = "".join(f"<div><dt>{escape(k)}</dt><dd>{escape(v)}</dd></div>" for k, v in notes if v)
    html = f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(visit.get('person', 'Reader'))} · {escape(capture['query'])} · SERP replay</title>
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#f8f6ee;color:#182f29;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}}
main{{width:min(92%,880px);margin:32px auto 56px}}h1,h2{{font-family:Georgia,serif;font-weight:400;margin:0}}
h1{{font-size:clamp(30px,4vw,46px);margin:6px 0 14px}}small{{font:600 12px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.07em;color:#b33b21}}
.banner{{padding:16px 20px;border-radius:8px;margin:18px 0 24px;border:1px solid #d6d8c9;background:#fffcf5}}
.banner.stop{{border-left:5px solid #b33b21}}.banner.ok{{border-left:5px solid #1f6f54}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:16px 0 26px}}
.card{{background:#fffcf5;border:1px solid #d6d8c9;border-radius:7px;padding:14px 16px}}
ol.serp{{list-style:none;padding:0;margin:14px 0 28px;display:grid;gap:10px}}
ol.serp li{{display:grid;grid-template-columns:42px 1fr;gap:12px;background:#fff;border:1px solid #dadce0;border-radius:8px;padding:14px 16px}}
ol.serp li.picked{{border-color:#182f29;box-shadow:0 0 0 2px #182f2922}}
.pos{{font:700 15px ui-monospace,monospace;color:#50535a}}.meta{{font-size:13px;color:#50535a;margin-bottom:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}}
.tag{{font:600 11px ui-monospace,monospace;padding:2px 7px;border-radius:4px;text-transform:uppercase}}
.tag.ad{{background:#f6e6ce;color:#7a2e16}}.tag.chosen{{background:#182f29;color:#fffcf5}}
ol.serp p{{margin:5px 0 0;color:#474b51;font-size:15px}}
dl{{display:grid;gap:12px;margin:18px 0}}dt{{font:600 12px ui-monospace,monospace;text-transform:uppercase;color:#50535a}}dd{{margin:4px 0 0}}
</style>
<body><main>
<small>Competing SERP replay · {escape(visit.get('device', capture['device']))} · {escape(capture['capturedAt'][:16].replace('T', ' '))} UTC</small>
<h1>“{escape(capture['query'])}”</h1>
<div class="banner {status_class}"><small>Earliest unresolved stop · {escape(stage)}</small><p><strong>{escape(stop_summary)}</strong> — {escape(visit.get('person', 'Reader'))} ({escape(visit.get('verdict') or visit.get('outcome', ''))})</p></div>
<div class="grid">
  <div class="card"><small>What brought them</small><p>{escape(visit.get('today') or 'Standard scenario start')}</p></div>
  <div class="card"><small>Enough for today</small><p>{escape(visit.get('enough') or 'Not specified')}</p></div>
  <div class="card"><small>Fallback</small><p>{escape(visit.get('fallback') or 'Keep current workflow')}</p></div>
</div>
{ref_html}
<h2>Captured results shown ({len(capture['list'])})</h2>
<ol class="serp">{"".join(items_html)}</ol>
<h2>Reader’s own words</h2>
<dl>{notes_html}</dl>
</main></body></html>
"""
    dest = Path(out_html)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    return dest


VISIBLE_RESULTS_JS = """(() => {
  const entries = new Map();
  for (const heading of document.querySelectorAll('#search h3')) {
    const link = heading.closest('a[href]');
    const title = heading.innerText.trim();
    if (!link || !title || !link.href.startsWith('http') || entries.has(link.href)) continue;
    const result = heading.closest('.tF2Cxc, .MjjYud');
    const description = result?.querySelector('.VwiC3b, [data-sncf]')?.innerText.trim() ?? '';
    entries.set(link.href, { title, description, url: link.href });
  }
  return { list: [...entries.values()].slice(0, 10) };
})()"""


def capture_live(query, browser=None, device="desktop"):
    """Capture live Google results on demand via Playwright (never bypassing CAPTCHAs)."""
    del browser  # Legacy parameter kept optional for compatibility
    proc = subprocess.run(
        ["node", str(SERP_CAPTURE_MJS), query, "--device", device],
        capture_output=True,
        text=True,
        timeout=30,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"Playwright SERP capture failed: {proc.stderr.strip() or proc.stdout.strip()}")
    out = json.loads(proc.stdout)
    if out.get("challenge"):
        raise RuntimeError("Search engine returned a bot/CAPTCHA challenge; stopping without bypassing")
    items = out.get("list") or []
    if not items:
        raise RuntimeError("No visible organic results captured")
    return validate_capture({
        "query": query,
        "capturedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "device": device,
        "source": "Live Google capture via Playwright",
        "list": items,
    })


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)

    imp = sub.add_parser("import-bomcad", help="Convert a Bomcad visit.json into a studio SERP replay JSON")
    imp.add_argument("visit", type=Path)
    imp.add_argument("out", type=Path)

    rep = sub.add_parser("replay", help="Render an offline HTML blind-visitor replay from a SERP trace JSON")
    rep.add_argument("trace", type=Path)
    rep.add_argument("out", type=Path)

    chk = sub.add_parser("check-offer", help="Test whether a sponsored offer matches a reader's query")
    chk.add_argument("offer", type=Path)
    chk.add_argument("query")

    cap = sub.add_parser("capture", help="Capture live Google results via Playwright")
    cap.add_argument("query")
    cap.add_argument("--browser", default=None, help="Deprecated no-op flag kept for compatibility")
    cap.add_argument("--device", choices=("desktop", "phone"), default="desktop")
    cap.add_argument("--out", type=Path, required=True)

    args = parser.parse_args(argv)
    if args.cmd == "import-bomcad":
        record = import_bomcad_visit(args.visit)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(args.out)
    elif args.cmd == "replay":
        record = json.loads(args.trace.read_text(encoding="utf-8"))
        out = render_replay(record, args.out)
        print(to_local_url(out))
    elif args.cmd == "check-offer":
        offer = validate_offer(json.loads(args.offer.read_text(encoding="utf-8")))
        matched = matches_offer(offer, args.query)
        print("MATCH" if matched else "NO MATCH")
        raise SystemExit(0 if matched else 1)
    elif args.cmd == "capture":
        capture = capture_live(args.query, args.browser, args.device)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(capture, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(args.out)


if __name__ == "__main__":
    main()
