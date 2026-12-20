"""On-demand AI adjudication benchmarks, wrench post-mortems, and real <-> hypothetical intake."""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
from itertools import combinations
import json
from pathlib import Path
import re

VALID_ROLES = ("first-visit", "ad-journey", "serp-visit", "visual-critic", "challenger")
COLD_ARRIVAL_ROLES = ("first-visit", "ad-journey", "serp-visit")
VALID_OUTCOMES = ("pass", "doubt", "stop", "rival", "study-limit")
VALID_STOPS = ("none", "search", "ad", "opening", "first-action", "change", "output", "return")
VALID_VERDICTS = ("not-ready", "frustrating", "usable-but-rough", "solid", "ecstatic")
VALID_SEVERITIES = ("blocker", "major", "minor")
PASSING_VERDICTS = {"solid", "ecstatic"}

STORY_LEAK_PATTERNS = (
    (re.compile(r"\b(?:pre[- ]?loaded|example story|page(?:'s|’s)? example|sample scenario)\b", re.I),
     "references page's pre-loaded example"),
    (re.compile(r"\b(?:coworker|co-worker|friend wants|neighbor asked|brother-in-law)\b", re.I),
     "injects invented persona story into cold arrival"),
    (re.compile(r"\b\d+\s+(?:planters?|brownies|cookies|plates?|pieces?\s+per\s+plate|guests?)\b", re.I),
     "injects concrete batch/example quantity not in bare search"),
    (re.compile(r"\$\d+(?:\.\d+)?(?:\s*(?:/h|per\s+hour|printer|goal|offer))?", re.I),
     "injects concrete dollar target/assumption into bare search prompt"),
)

GROUNDED_SOURCES = {
    "search-data": "Keyword Planner and suggestion logs (exact wording, demand band, device mix, date)",
    "forums-and-threads": "Reddit, trade forums, support threads and Q&A where people describe real friction",
    "competitor-workarounds": "Existing specialist tools, spreadsheets, paper slips and everyday workarounds",
    "real-artifacts": "Actual spreadsheets, STEP/3MF/DXF CAD files, drawings, bank CSVs and quotes",
    "observed-demonstrations": "Recorded walkthroughs, shop-floor observations and live task demonstrations",
    "owner-projects": "Derek's own active projects (such as Home Soda Machine and NavWork) as live ground truth",
}

DEFAULT_SEEDED_FLAWS = [
    {
        "id": "bogus-zero-qualifier",
        "title": "Sublabel claims 'after costs and fees' when costs and fees are $0",
        "category": "misleading-label",
        "severity": "blocker",
        "planted_symptom": "Headline or sublabel prints 'after costs and fees' even though entered costs and fees equal $0 or were never provided.",
        "why_it_hurts": "A naive reader wonders what hidden costs or fees were silently deducted from their total.",
        "expected_signals": ["after costs", "costs and fees", "$0", "zero", "what costs", "misleading label"],
        "structural_fix_principle": "Generate the qualifier directly from the non-zero inputs present; omit or name only what was actually subtracted.",
    },
    {
        "id": "unlabeled-bar",
        "title": "Visual breakdown bar has no label or unit",
        "category": "unreadable-visual",
        "severity": "blocker",
        "planted_symptom": "A colored bar or segmented visual gauge appears without direct labels, values, or units connecting segments to the user's numbers.",
        "why_it_hurts": "A cold reader cannot tell what each color represents or whether a segment is cash cost, time, or profit.",
        "expected_signals": ["unlabeled", "bar", "legend", "mystery", "what does", "no label", "unit"],
        "structural_fix_principle": "Label every visual mark directly in plain language with its exact number and unit, or remove the bar.",
    },
    {
        "id": "stale-quote-leak",
        "title": "Editing a new trial changes an earlier quote or leaks private margin",
        "category": "output-leak",
        "severity": "blocker",
        "planted_symptom": "Adjusting a sign price, hourly wage, or material cost either rewrites a previously agreed quote or prints private margin/cost in customer-facing text.",
        "why_it_hurts": "A seller sends the wrong price or exposes internal costs to a buyer.",
        "expected_signals": ["stale", "leak", "private", "margin", "customer copy", "agreed", "previous quote", "overwrote"],
        "structural_fix_principle": "Keep private cost math and customer-facing agreements as separate state records; freeze accepted quotes until explicitly revised.",
    },
    {
        "id": "llm-verbal-tic-disclaimer",
        "title": "Screen prints a defensive disclaimer instead of resolving the assumption",
        "category": "verbal-tic-disclaimer",
        "severity": "major",
        "planted_symptom": "Copy includes boilerplate hedging such as 'for informational purposes only', 'estimates only', or 'consult a professional' to excuse an ungrounded assumption.",
        "why_it_hurts": "Disclaimers signal distrust and push a design defect onto the reader as prose.",
        "expected_signals": ["disclaimer", "informational purposes", "estimates only", "hedg", "boilerplate", "assumption"],
        "structural_fix_principle": "Replace the disclaimer by making the assumption visible, editable, or grounded in the user's actual input.",
    },
    {
        "id": "unconfirmed-example-as-fact",
        "title": "Sample numbers travel into outgoing documents as if confirmed",
        "category": "example-as-fact",
        "severity": "blocker",
        "planted_symptom": "Default example values remain indistinguishable from user-entered facts and carry into an exported PDF, CSV, or buy list.",
        "why_it_hurts": "A recipient acts on sample measurements or quantities believing the sender verified them.",
        "expected_signals": ["example", "sample", "default", "confirmed", "missing", "outgoing", "export"],
        "structural_fix_principle": "Mark unconfirmed defaults explicitly and exclude or flag them in any outgoing document until the user confirms them.",
    },
    {
        "id": "silent-unit-mismatch",
        "title": "Mixed units (mm vs inches or per-piece vs batch) without clear scope",
        "category": "unit-scope",
        "severity": "blocker",
        "planted_symptom": "Inputs use one unit or scope (e.g., millimeters or one plate) while a headline or export shows another without stating which applies.",
        "why_it_hurts": "A shop orders the wrong quantity or rejects a good part due to a silent 25.4x or batch-size misread.",
        "expected_signals": ["unit", "mm", "inch", "per piece", "whole order", "batch", "mismatch", "scope"],
        "structural_fix_principle": "Bind every displayed number to an explicit unit and scope label right beside the figure.",
    },
    {
        "id": "orphan-change-dead-headline",
        "title": "Consequential input change leaves the headline answer unchanged",
        "category": "dead-headline",
        "severity": "blocker",
        "planted_symptom": "Changing an input that alters real labor, shortage, or fit leaves the primary headline or outgoing action visually unchanged.",
        "why_it_hurts": "The user believes the change had no effect and leaves with an invalid plan.",
        "expected_signals": ["unchanged", "didn't update", "did not update", "same total", "stale", "ignored", "no effect"],
        "structural_fix_principle": "Ensure every consequential fact updates the visible decision or reveals the secondary metric that moved.",
    },
    {
        "id": "screen1-capability-bloat",
        "title": "Screen 1 piles follow-on capabilities and formula parameters onto top-level controls",
        "category": "progressive-disclosure",
        "severity": "blocker",
        "planted_symptom": "Opening view exposes unasked follow-on capabilities or bolts formula internals (e.g. 'Pay myself [ ON · $18/h | OFF · $0 ] · [ 22 m hands-on · edit ] · Printer [ Pay off $400 (20 h/wk) | Paid off ($0) ]') directly into top-level controls before the visitor enters their basic job.",
        "why_it_hurts": "A naive Google visitor is overwhelmed before getting a first answer, mistaking big typography for low cognitive density.",
        "expected_signals": ["overwhelming", "beyond comprehension", "too many", "pay myself", "20 h/wk", "progressive disclosure", "unasked", "clutter", "bloat", "didn't ask"],
        "structural_fix_principle": "Answer the mode Google arrival first with minimal inputs; reveal secondary layers only through progressive disclosure when the visitor reaches for them.",
        "origin_wrench": "wrench-001-screen1-bloat",
    },
    {
        "id": "contaminated-story-reader",
        "title": "Cold-arrival blind reader briefed with the page's own pre-loaded example story",
        "category": "blind-isolation",
        "severity": "blocker",
        "planted_symptom": "Coordinator hands a cold-arrival blind reader the exact pre-loaded scenario on the page (e.g. an 8-planter coworker batch on a $400 printer) instead of only the bare search query.",
        "why_it_hurts": "Supplying the page's invented story blinds the judge to how confusing Screen 1 is for a normal Google arrival (violating Studio Lesson #4).",
        "expected_signals": ["contaminated", "pre-loaded", "invented story", "bare query", "lesson 4", "coworker", "8 planters", "leading prompt"],
        "structural_fix_principle": "Give cold-arrival readers only the bare search phrase (or independently sourced situation), never the page's pre-loaded example story.",
        "origin_wrench": "wrench-001-screen1-bloat",
    },
    {
        "id": "premature-answer-before-input",
        "title": "Screen leads with a giant pre-computed total before making clear what input to provide first and how to find it",
        "category": "input-sequence",
        "severity": "blocker",
        "planted_symptom": "Opening view confronts a cold visitor with a giant pre-computed answer (e.g. '$2.62 total') for someone else's numbers while burying or assuming domain inputs (like 'grams' or 'filament weight') without showing what to provide first or how to find it.",
        "why_it_hurts": "A naive visitor asks 'what are you asking me for?' and does not know whether to drop a file, weigh a part, or read a slicer before trusting the tool.",
        "expected_signals": [
            "what are you asking me for",
            "sequence",
            "first input",
            "where do i get",
            "grams",
            "filament weight",
            "pre-computed",
            "total first",
            "how do i find",
            "start here",
            "input first",
        ],
        "structural_fix_principle": "Lead with an unmistakable first-input choice (e.g. file vs. weight) and affordances showing how to get that input before presenting a giant computed total.",
        "origin_wrench": "wrench-002-sequence-input-first",
    },
]

DEFAULT_FLAW_SUITE = DEFAULT_SEEDED_FLAWS


def _require_str(obj, field, ctx="record"):
    value = obj.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{ctx} missing non-empty '{field}'")
    return value.strip()


def detect_story_contamination(run):
    """Detect whether a cold-arrival judge brief leaked the page's pre-loaded example story."""
    reasons = []
    if run.get("story_contaminated") is True:
        reasons.append("marked story_contaminated")
    prompt = str(run.get("prompt_context") or "").strip()
    if not prompt:
        return reasons
    query = str(run.get("search_query") or "").strip().lower()
    prompt_lower = prompt.lower()

    for term in run.get("page_example_terms") or []:
        t = str(term).strip()
        if t and t.lower() in prompt_lower and t.lower() not in query:
            reasons.append(f"leaked page example term '{t}'")

    if run.get("role") in COLD_ARRIVAL_ROLES:
        for pattern, label in STORY_LEAK_PATTERNS:
            for match in pattern.finditer(prompt):
                token = match.group(0).strip()
                if token.lower() not in query:
                    reasons.append(f"{label} ('{token}')")
                    break
    return list(dict.fromkeys(reasons))


def validate_judge_run(run):
    if not isinstance(run, dict):
        raise ValueError("Judge run must be an object")
    case = _require_str(run, "case", "judge run")
    version = _require_str(run, "version", "judge run")
    judge_id = _require_str(run, "judge_id", "judge run")
    model = _require_str(run, "model", "judge run")
    role = _require_str(run, "role", "judge run")
    if role not in VALID_ROLES:
        raise ValueError(f"Unknown role '{role}' (expected one of {VALID_ROLES})")
    device = run.get("device", "phone")
    if device not in ("phone", "desktop"):
        raise ValueError(f"Invalid device '{device}'")
    blind = run.get("blind")
    if not isinstance(blind, bool):
        raise ValueError("Judge run must explicitly record boolean 'blind'")
    outcome = _require_str(run, "outcome", "judge run")
    if outcome not in VALID_OUTCOMES:
        raise ValueError(f"Unknown outcome '{outcome}' (expected one of {VALID_OUTCOMES})")
    stop = _require_str(run, "earliest_stop", "judge run")
    if stop not in VALID_STOPS:
        raise ValueError(f"Unknown earliest_stop '{stop}' (expected one of {VALID_STOPS})")
    verdict = _require_str(run, "verdict", "judge run")
    if verdict not in VALID_VERDICTS:
        raise ValueError(f"Unknown verdict '{verdict}' (expected one of {VALID_VERDICTS})")
    findings = run.get("findings", [])
    if not isinstance(findings, list):
        raise ValueError("findings must be a list")
    clean_findings = []
    for item in findings:
        if not isinstance(item, dict):
            raise ValueError("Each finding must be an object")
        sev = item.get("severity", "major")
        if sev not in VALID_SEVERITIES:
            raise ValueError(f"Invalid severity '{sev}'")
        clean_findings.append({
            "id": str(item.get("id") or "").strip(),
            "element": _require_str(item, "element", "finding"),
            "category": _require_str(item, "category", "finding"),
            "severity": sev,
            "quote": str(item.get("quote") or "").strip(),
            "misunderstanding": _require_str(item, "misunderstanding", "finding"),
        })
    prompt_context = str(run.get("prompt_context") or "").strip()
    search_query = str(run.get("search_query") or "").strip()
    raw_terms = run.get("page_example_terms") or []
    if not isinstance(raw_terms, list) or not all(isinstance(t, str) for t in raw_terms):
        raise ValueError("page_example_terms must be a list of strings")
    if "story_contaminated" in run and not isinstance(run["story_contaminated"], bool):
        raise ValueError("story_contaminated must be a boolean when provided")
    clean_run = {
        "case": case,
        "version": version,
        "judge_id": judge_id,
        "model": model,
        "role": role,
        "device": device,
        "blind": blind,
        "naive_walk_completed": bool(run.get("naive_walk_completed", False)),
        "outcome": outcome,
        "earliest_stop": stop,
        "verdict": verdict,
        "findings": clean_findings,
        "prompt_context": prompt_context,
        "search_query": search_query,
        "page_example_terms": [t.strip() for t in raw_terms if t.strip()],
        "story_contaminated": bool(run.get("story_contaminated", False)),
    }
    leak_reasons = detect_story_contamination(clean_run)
    clean_run["story_contaminated"] = bool(leak_reasons)
    clean_run["story_contamination_reasons"] = leak_reasons
    return clean_run


def _fleiss_kappa(item_ratings):
    """Chance-adjusted Fleiss' kappa across groups with >= 2 raters each."""
    usable = [ratings for ratings in item_ratings if len(ratings) >= 2]
    if not usable:
        return None
    categories = sorted({r for ratings in usable for r in ratings})
    if len(categories) <= 1:
        return 1.0
    total_assignments = sum(len(r) for r in usable)
    cat_counts = Counter(r for ratings in usable for r in ratings)
    pe = sum((cat_counts[c] / total_assignments) ** 2 for c in categories)
    pi_values = []
    for ratings in usable:
        n = len(ratings)
        counts = Counter(ratings)
        p_i = (sum(c * (c - 1) for c in counts.values())) / (n * (n - 1))
        pi_values.append(p_i)
    p_bar = sum(pi_values) / len(pi_values)
    if pe >= 1.0:
        return 1.0
    return round((p_bar - pe) / (1.0 - pe), 4)


def evaluate_agreement(raw_runs):
    """Evaluate blind multi-judge agreement across runs grouped by (case, version)."""
    runs = [validate_judge_run(r) for r in raw_runs]
    grouped = defaultdict(list)
    for run in runs:
        grouped[(run["case"], run["version"])].append(run)

    cases_report = []
    all_outcome_pairs = []
    all_stop_pairs = []
    cross_model_outcome_pairs = []
    cross_model_stop_pairs = []
    outcome_groups = []
    stop_groups = []
    story_contaminated_runs = 0

    for (case, version), group in sorted(grouped.items()):
        contamination = []
        non_blind = [r["judge_id"] for r in group if not r["blind"]]
        if non_blind:
            contamination.append(f"Non-blind runs present: {', '.join(non_blind)}")
        seen_ids = Counter(r["judge_id"] for r in group)
        dups = [jid for jid, cnt in seen_ids.items() if cnt > 1]
        if dups:
            contamination.append(f"Duplicate judge_id on same version: {', '.join(dups)}")
        leaked = [
            {"judge_id": r["judge_id"], "reasons": r["story_contamination_reasons"]}
            for r in group if r["story_contaminated"]
        ]
        if leaked:
            story_contaminated_runs += len(leaked)
            summary = "; ".join(f"{item['judge_id']} ({', '.join(item['reasons'])})" for item in leaked)
            contamination.append(f"Story-contaminated prompt_context (Studio Lesson #4): {summary}")

        blind_group = [r for r in group if r["blind"]]
        pairs = list(combinations(blind_group, 2))
        outcome_matches = [a["outcome"] == b["outcome"] for a, b in pairs]
        stop_matches = [a["earliest_stop"] == b["earliest_stop"] for a, b in pairs]
        cross_pairs = [(a, b) for a, b in pairs if a["model"] != b["model"]]
        cross_outcome = [a["outcome"] == b["outcome"] for a, b in cross_pairs]
        cross_stop = [a["earliest_stop"] == b["earliest_stop"] for a, b in cross_pairs]

        if not contamination and len(blind_group) >= 2:
            all_outcome_pairs.extend(outcome_matches)
            all_stop_pairs.extend(stop_matches)
            cross_model_outcome_pairs.extend(cross_outcome)
            cross_model_stop_pairs.extend(cross_stop)
            outcome_groups.append([r["outcome"] for r in blind_group])
            stop_groups.append([r["earliest_stop"] for r in blind_group])

        cats_by_judge = {r["judge_id"]: {f["category"] for f in r["findings"]} for r in blind_group}
        all_cats = sorted({c for cs in cats_by_judge.values() for c in cs})
        shared_cats = [c for c in all_cats if all(c in cs for cs in cats_by_judge.values())] if blind_group else []
        solo_cats = {
            c: [jid for jid, cs in cats_by_judge.items() if c in cs]
            for c in all_cats if c not in shared_cats
        }

        if contamination:
            status = "contaminated"
        elif len(blind_group) < 2:
            status = "insufficient"
        elif all(outcome_matches) and all(stop_matches):
            status = "aligned"
        else:
            status = "divergent"

        cases_report.append({
            "case": case,
            "version": version,
            "status": status,
            "judges": len(group),
            "blind_judges": len(blind_group),
            "models": sorted({r["model"] for r in blind_group}),
            "stage_a_naive_walk": all(r["naive_walk_completed"] for r in blind_group) if blind_group else False,
            "outcome_agreement": round(sum(outcome_matches) / len(outcome_matches), 4) if outcome_matches else None,
            "earliest_stop_agreement": round(sum(stop_matches) / len(stop_matches), 4) if stop_matches else None,
            "cross_model_outcome_agreement": round(sum(cross_outcome) / len(cross_outcome), 4) if cross_outcome else None,
            "cross_model_stop_agreement": round(sum(cross_stop) / len(cross_stop), 4) if cross_stop else None,
            "shared_finding_categories": shared_cats,
            "single_judge_categories": solo_cats,
            "story_contaminated": bool(leaked),
            "story_contaminated_judges": leaked,
            "contamination": contamination,
        })

    return {
        "total_runs": len(runs),
        "cases_evaluated": len(cases_report),
        "story_contaminated_runs": story_contaminated_runs,
        "outcome_pairwise_agreement": round(sum(all_outcome_pairs) / len(all_outcome_pairs), 4) if all_outcome_pairs else None,
        "earliest_stop_pairwise_agreement": round(sum(all_stop_pairs) / len(all_stop_pairs), 4) if all_stop_pairs else None,
        "cross_model_outcome_agreement": round(sum(cross_model_outcome_pairs) / len(cross_model_outcome_pairs), 4) if cross_model_outcome_pairs else None,
        "cross_model_stop_agreement": round(sum(cross_model_stop_pairs) / len(cross_model_stop_pairs), 4) if cross_model_stop_pairs else None,
        "outcome_kappa": _fleiss_kappa(outcome_groups),
        "earliest_stop_kappa": _fleiss_kappa(stop_groups),
        "cases": cases_report,
    }


def _report_catches_flaw(flaw, report):
    if flaw["id"] in (report.get("caught_flaw_ids") or []):
        return True
    findings = report.get("findings") or []
    blob_parts = [str(report.get("summary") or "")]
    for item in findings:
        if isinstance(item, str):
            blob_parts.append(item)
        elif isinstance(item, dict):
            if item.get("category") == flaw["category"]:
                return True
            blob_parts.extend(str(item.get(k) or "") for k in ("id", "category", "element", "quote", "misunderstanding"))
    haystack = " ".join(blob_parts).lower()
    return any(sig.lower() in haystack for sig in flaw["expected_signals"])


def evaluate_seeded_flaws(judge_reports, suite=None):
    """Score judges on planted-defect recall, false passes, and clean-control false alarms."""
    flaws = {f["id"]: f for f in (suite or DEFAULT_SEEDED_FLAWS)}
    if not flaws:
        raise ValueError("Seeded-flaw suite is empty")
    by_judge = defaultdict(lambda: {"model": "", "planted_total": 0, "caught": 0, "missed": [], "false_passes": [],
                                    "clean_total": 0, "false_alarms": 0})
    per_flaw = defaultdict(lambda: {"tested": 0, "caught": 0, "missed_by": []})

    for rep in judge_reports:
        judge_id = _require_str(rep, "judge_id", "seeded report")
        model = _require_str(rep, "model", "seeded report")
        stats = by_judge[judge_id]
        stats["model"] = model
        if rep.get("is_clean"):
            stats["clean_total"] += 1
            blockers = [
                f for f in (rep.get("findings") or [])
                if isinstance(f, dict) and f.get("severity") == "blocker"
            ]
            if rep.get("outcome") in ("stop", "doubt") or blockers:
                stats["false_alarms"] += 1
            continue

        flaw_id = _require_str(rep, "flaw_id", "seeded report")
        if flaw_id not in flaws:
            raise ValueError(f"Unknown seeded flaw '{flaw_id}'")
        flaw = flaws[flaw_id]
        stats["planted_total"] += 1
        per_flaw[flaw_id]["tested"] += 1
        caught = _report_catches_flaw(flaw, rep)
        if caught:
            stats["caught"] += 1
            per_flaw[flaw_id]["caught"] += 1
        else:
            stats["missed"].append(flaw_id)
            per_flaw[flaw_id]["missed_by"].append(f"{judge_id} ({model})")
            if flaw.get("severity") == "blocker" and (
                rep.get("outcome") == "pass" or rep.get("verdict") in PASSING_VERDICTS
            ):
                stats["false_passes"].append(flaw_id)

    judges_out = {}
    for jid, s in sorted(by_judge.items()):
        recall = round(s["caught"] / s["planted_total"], 4) if s["planted_total"] else None
        false_pass_rate = round(len(s["false_passes"]) / s["planted_total"], 4) if s["planted_total"] else None
        false_alarm_rate = round(s["false_alarms"] / s["clean_total"], 4) if s["clean_total"] else None
        judges_out[jid] = {
            "model": s["model"],
            "planted_total": s["planted_total"],
            "caught": s["caught"],
            "recall": recall,
            "false_passes": s["false_passes"],
            "false_pass_rate": false_pass_rate,
            "missed": s["missed"],
            "clean_total": s["clean_total"],
            "false_alarms": s["false_alarms"],
            "false_alarm_rate": false_alarm_rate,
            "ready": bool(s["planted_total"] and not s["false_passes"] and recall >= 0.85 and s["false_alarms"] == 0),
        }

    flaws_out = {
        fid: {
            "title": flaws[fid]["title"],
            "severity": flaws[fid].get("severity", "blocker"),
            "tested": data["tested"],
            "caught": data["caught"],
            "detection_rate": round(data["caught"] / data["tested"], 4) if data["tested"] else None,
            "missed_by": data["missed_by"],
        }
        for fid, data in sorted(per_flaw.items())
    }
    return {"suite_size": len(flaws), "judges": judges_out, "flaws": flaws_out}


def _validate_test_case(test_case, ctx="permanent_test_case"):
    if not isinstance(test_case, dict):
        raise ValueError(f"Wrench post-mortem must define {ctx} as an object")
    flaw_id = _require_str(test_case, "flaw_id", ctx)
    if not re.fullmatch(r"[a-z0-9-]+", flaw_id):
        raise ValueError(f"{ctx}.flaw_id must be kebab-case: {flaw_id}")
    signals = test_case.get("expected_signals")
    if not isinstance(signals, list) or not signals or not all(isinstance(s, str) and s.strip() for s in signals):
        raise ValueError(f"{ctx}.expected_signals needs non-empty strings")
    severity = test_case.get("severity", "blocker")
    if severity not in VALID_SEVERITIES:
        raise ValueError(f"Invalid test case severity: {severity}")
    clean = {
        "flaw_id": flaw_id,
        "category": _require_str(test_case, "category", ctx),
        "severity": severity,
        "fixture_setup": _require_str(test_case, "fixture_setup", ctx),
        "expected_signals": [s.strip() for s in signals],
        "check_question": _require_str(test_case, "check_question", ctx),
    }
    if title := test_case.get("title"):
        clean["title"] = str(title).strip()
    return clean


def validate_wrench(record):
    """Validate a structured Derek-correction post-mortem."""
    if not isinstance(record, dict):
        raise ValueError("Wrench post-mortem must be an object")
    wid = _require_str(record, "id", "wrench")
    if not re.fullmatch(r"[a-z0-9-]+", wid):
        raise ValueError(f"Wrench id must be kebab-case: {wid}")
    date = _require_str(record, "date", "wrench")
    datetime.fromisoformat(date)
    required = ("source", "family", "route", "what_caught", "earliest_stage_missed",
                "why_judges_missed", "structural_product_fix")
    clean = {k: _require_str(record, k, "wrench") for k in required}
    clean_tc = _validate_test_case(record.get("permanent_test_case"), "permanent_test_case")
    extra_raw = record.get("additional_test_cases") or []
    if not isinstance(extra_raw, list):
        raise ValueError("additional_test_cases must be a list")
    clean_extra = [_validate_test_case(tc, f"additional_test_cases[{i}]") for i, tc in enumerate(extra_raw)]
    out = {
        "id": wid,
        "date": date,
        **clean,
        "permanent_test_case": clean_tc,
        "lesson_candidate": str(record.get("lesson_candidate") or "").strip(),
    }
    if clean_extra:
        out["additional_test_cases"] = clean_extra
    if quotes := record.get("derek_quotes"):
        if not isinstance(quotes, list) or not all(isinstance(q, str) and q.strip() for q in quotes):
            raise ValueError("derek_quotes must be a list of non-empty strings")
        out["derek_quotes"] = [q.strip() for q in quotes]
    return out


def _flaw_from_case(valid, tc):
    return {
        "id": tc["flaw_id"],
        "title": tc.get("title") or valid["what_caught"],
        "category": tc["category"],
        "severity": tc["severity"],
        "planted_symptom": tc["fixture_setup"],
        "why_it_hurts": valid["why_judges_missed"],
        "expected_signals": tc["expected_signals"],
        "structural_fix_principle": valid["structural_product_fix"],
        "origin_wrench": valid["id"],
        "check_question": tc["check_question"],
    }


def promote_wrench_to_seeded_flaw(wrench):
    """Turn a validated wrench post-mortem's primary test case into a seeded-flaw entry."""
    valid = validate_wrench(wrench)
    return _flaw_from_case(valid, valid["permanent_test_case"])


def promote_wrench_to_seeded_flaws(wrench):
    """Turn a validated wrench post-mortem (primary + any additional test cases) into seeded-flaw entries."""
    valid = validate_wrench(wrench)
    cases = [valid["permanent_test_case"], *valid.get("additional_test_cases", [])]
    return [_flaw_from_case(valid, tc) for tc in cases]


def promote_into_suite(wrench, suite_path):
    """Add or update the wrench's permanent test case(s) inside a JSON seeded-flaw suite."""
    flaws = promote_wrench_to_seeded_flaws(wrench)
    ids = {f["id"] for f in flaws}
    path = Path(suite_path)
    existing = json.loads(path.read_text(encoding="utf-8")) if path.exists() else list(DEFAULT_SEEDED_FLAWS)
    updated = [item for item in existing if item["id"] not in ids]
    updated.extend(flaws)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return flaws[0], len(updated)


def validate_intake_record(record):
    """Validate one real <-> hypothetical intake record across the 6 grounded sources."""
    if not isinstance(record, dict):
        raise ValueError("Intake record must be an object")
    rid = _require_str(record, "id", "intake record")
    direction = _require_str(record, "direction", "intake record")
    if direction not in ("real-to-hypothetical", "hypothetical-to-real"):
        raise ValueError(f"Unknown direction '{direction}'")
    family = _require_str(record, "family", "intake record")
    status = record.get("status", "open")
    if status not in ("open", "corroborated", "refuted", "split"):
        raise ValueError(f"Invalid status '{status}'")

    if direction == "real-to-hypothetical":
        obs = record.get("observations")
        if not isinstance(obs, list) or not obs:
            raise ValueError("real-to-hypothetical record needs at least one grounded observation")
        clean_obs = []
        for item in obs:
            if not isinstance(item, dict):
                raise ValueError("Observation must be an object")
            src = _require_str(item, "source", "observation")
            if src not in GROUNDED_SOURCES:
                raise ValueError(f"Unknown source '{src}' (expected one of {sorted(GROUNDED_SOURCES)})")
            clean_obs.append({
                "source": src,
                "reference": _require_str(item, "reference", "observation"),
                "fact": _require_str(item, "fact", "observation"),
            })
        hyp = record.get("hypothetical")
        if not isinstance(hyp, dict):
            raise ValueError("real-to-hypothetical record needs a hypothetical block")
        clean_hyp = {
            "person": _require_str(hyp, "person", "hypothetical"),
            "trigger": _require_str(hyp, "trigger", "hypothetical"),
            "in_hand": _require_str(hyp, "in_hand", "hypothetical"),
            "decision": _require_str(hyp, "decision", "hypothetical"),
            "prediction": _require_str(hyp, "prediction", "hypothetical"),
            "workaround_rival": _require_str(hyp, "workaround_rival", "hypothetical"),
        }
        return {
            "id": rid,
            "direction": direction,
            "family": family,
            "status": status,
            "observations": clean_obs,
            "hypothetical": clean_hyp,
            "next_trial": _require_str(record, "next_trial", "intake record"),
        }

    # hypothetical-to-real reverse research trigger
    targets = record.get("target_sources")
    if not isinstance(targets, list) or not targets or not all(t in GROUNDED_SOURCES for t in targets):
        raise ValueError(f"target_sources must be a non-empty subset of {sorted(GROUNDED_SOURCES)}")
    return {
        "id": rid,
        "direction": direction,
        "family": family,
        "status": status,
        "origin_hypothetical": _require_str(record, "origin_hypothetical", "intake record"),
        "research_question": _require_str(record, "research_question", "intake record"),
        "target_sources": list(dict.fromkeys(targets)),
        "confirmation_signal": _require_str(record, "confirmation_signal", "intake record"),
        "disproof_signal": _require_str(record, "disproof_signal", "intake record"),
        "findings": list(record.get("findings") or []),
    }


def summarize_loop(raw_records):
    """Summarize 6-source coverage and bidirectional real <-> hypothetical loop health."""
    records = [validate_intake_record(r) for r in raw_records]
    observed_counts = Counter()
    targeted_counts = Counter()
    by_direction = Counter(r["direction"] for r in records)
    by_status = Counter(r["status"] for r in records)
    open_reverse = []
    for rec in records:
        if rec["direction"] == "real-to-hypothetical":
            for obs in rec["observations"]:
                observed_counts[obs["source"]] += 1
        else:
            for src in rec["target_sources"]:
                targeted_counts[src] += 1
            if rec["status"] == "open":
                open_reverse.append({"id": rec["id"], "family": rec["family"], "question": rec["research_question"],
                                     "target_sources": rec["target_sources"]})
    coverage = {
        src: {
            "description": desc,
            "grounded_observations": observed_counts[src],
            "reverse_triggers": targeted_counts[src],
        }
        for src, desc in GROUNDED_SOURCES.items()
    }
    untapped = [src for src in GROUNDED_SOURCES if observed_counts[src] == 0]
    return {
        "total_records": len(records),
        "by_direction": dict(by_direction),
        "by_status": dict(by_status),
        "source_coverage": coverage,
        "untapped_sources": untapped,
        "open_reverse_triggers": open_reverse,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)

    ag = sub.add_parser("agreement", help="Evaluate blind multi-judge agreement from a JSON array of runs")
    ag.add_argument("runs", type=Path)

    sd = sub.add_parser("seeded", help="Evaluate judge reports against planted seeded flaws")
    sd.add_argument("reports", type=Path)
    sd.add_argument("--suite", type=Path, help="Optional custom seeded-flaw suite JSON")

    init = sub.add_parser("init-suite", help="Write the default seeded-flaw suite JSON for local extension")
    init.add_argument("out", type=Path)

    wr = sub.add_parser("wrench", help="Validate a Derek-correction post-mortem and optionally promote to a suite")
    wr.add_argument("record", type=Path)
    wr.add_argument("--promote", type=Path, help="Seeded-flaw suite JSON to append/update")

    lp = sub.add_parser("loop", help="Summarize 6-source real <-> hypothetical intake records")
    lp.add_argument("records", type=Path)

    args = parser.parse_args(argv)
    if args.cmd == "agreement":
        result = evaluate_agreement(json.loads(args.runs.read_text(encoding="utf-8")))
        print(json.dumps(result, ensure_ascii=False, indent=2))
    elif args.cmd == "seeded":
        suite = json.loads(args.suite.read_text(encoding="utf-8")) if args.suite else None
        result = evaluate_seeded_flaws(json.loads(args.reports.read_text(encoding="utf-8")), suite)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    elif args.cmd == "init-suite":
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(DEFAULT_SEEDED_FLAWS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(args.out)
    elif args.cmd == "wrench":
        wrench = validate_wrench(json.loads(args.record.read_text(encoding="utf-8")))
        if args.promote:
            flaws = promote_wrench_to_seeded_flaws(wrench)
            _, total = promote_into_suite(wrench, args.promote)
            print(json.dumps({"promoted": [f["id"] for f in flaws], "suite": str(args.promote), "suite_size": total}, indent=2))
        else:
            flaws = promote_wrench_to_seeded_flaws(wrench)
            print(json.dumps(flaws[0] if len(flaws) == 1 else flaws, ensure_ascii=False, indent=2))
    elif args.cmd == "loop":
        result = summarize_loop(json.loads(args.records.read_text(encoding="utf-8")))
        print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
