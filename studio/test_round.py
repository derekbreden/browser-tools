"""Run on demand with python3 -B studio/test_round.py from browser-tools."""
from copy import deepcopy
import json
import subprocess
import sys
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch
from urllib.parse import urlsplit

if __package__:
    from . import round as studio
else:
    import round as studio


def openings(web, families=None):
    """Exercise the actual hash router and opening copy without loading the tools."""
    script = """
    const fs = require('node:fs')
    const fixture = JSON.parse(fs.readFileSync(0, 'utf8'))
    if (fixture) global.round = {families: fixture}
    else require('node:vm').runInThisContext(fs.readFileSync('round.js', 'utf8'))
    const main = {}, notes = {close(){}}, events = {}, pages = {}
    global.document = {body:{}, getElementById:id=>({main,notes})[id], querySelectorAll:()=>[]}
    global.window = {addEventListener:(event,fn)=>events[event]=fn}
    global.scrollTo = ()=>{}
    global.location = {}
    for (const family of round.families) for (const row of family.rows) {
      const key = family.id + '/' + row.id
      location.hash = '#' + key
      if (events.hashchange) events.hashchange()
      else require('./studio.js')
      pages[key] = main.innerHTML
    }
    process.stdout.write(JSON.stringify(pages))
    """
    return json.loads(subprocess.check_output(
        ["node", "-e", script], input=json.dumps(families), text=True, cwd=web))


class RoundTests(TestCase):
    def setUp(self):
        self.out = Path(self.enterContext(TemporaryDirectory()))

    def assert_snapshot(self, root, repo, commit, paths):
        listing = subprocess.check_output([
            "git", "-C", repo, "ls-tree", "-rz", "--format=%(objectname) %(path)", commit, "--", *paths
        ], text=True)
        files = [record.split(" ", 1) for record in listing.split("\0") if record]
        self.assertTrue(files)
        hashes, names = zip(*files)
        actual = subprocess.check_output(["git", "hash-object", "--no-filters", "--", *names], cwd=root, text=True)
        for name, expected, observed in zip(names, hashes, actual.splitlines(), strict=True):
            self.assertEqual(expected, observed, name)
        return names

    def test_every_arrival_and_study(self):
        data = studio.build(self.out)
        for repo, pack in studio.packs():
            if pack.get("studies"):
                self.assert_snapshot(self.out / pack["id"], repo, pack["revision"], pack["studies"])
        pages = openings(self.out)
        counts = {f["id"]: len(f["rows"]) for f in data["families"]}
        self.assertEqual(len(counts), len(data["families"]))
        for name, minimum in {"curtains": 20, "dinner": 9, "pricing": 10, "coaching": 1, "print": 3, "bomcad": 5}.items():
            self.assertGreaterEqual(counts[name], minimum)
        self.assertEqual(len(pages), sum(counts.values()))
        versions = {f["id"] + "/" + r["id"]: len(r["views"]) for f in data["families"] for r in f["rows"]}
        for term in ("measure", "measure-a", "measure-b", "measure-c"):
            self.assertGreaterEqual(versions["curtains/" + term], 4)
        self.assertGreaterEqual(versions["pricing/brownies"], 3)
        for f in data["families"]:
            for r in f["rows"]:
                key = f["id"] + "/" + r["id"]
                with self.subTest(route=key):
                    page = unescape(pages[key])
                    self.assertIn(r["words"], page)
                    self.assertIn(f'href="#{key}/page/{r.get("entry",0)}"', page)
                    if r["kind"] == "search":
                        for text in r["ad"][:2]:
                            self.assertIn(text, page)
                    else:
                        self.assertNotIn("ad", r)
                        for field in ("context", "action", "label"):
                            self.assertIn(r[field], page)
                    links = [f["source"], r["evidence"], *r["views"].values()]
                    self.assertEqual(next(iter(r["views"].values())), r["page"])
                    if "trial" in r:
                        self.assertGreater(len(r["views"]), 1)
                        links.append(r["trial"]["evidence"])
                    for link in links:
                        self.assertNotIn("{id}", link)
                        self.assertTrue((self.out / urlsplit(link).path).is_file(), link)

    def test_pricing_host_assets_open_offline(self):
        class Assets(HTMLParser):
            def __init__(self):
                super().__init__()
                self.base = ""
                self.paths = []

            def handle_starttag(self, tag, attrs):
                attr = dict(attrs)
                if tag == "base":
                    self.base = attr.get("href", "")
                elif tag == "link" and attr.get("rel") in ("stylesheet", "icon"):
                    self.paths.append(attr["href"])
                elif tag in ("img", "script") and "src" in attr:
                    self.paths.append(attr["src"])

        for group in studio.build(self.out)["families"]:
            if group["host"] != "howmuchshouldichargefor.com":
                continue
            for row in group["rows"]:
                for entry in row["views"].values():
                    if "/live/" not in entry:
                        continue
                    page = (self.out / entry).resolve()
                    parser = Assets()
                    parser.feed(page.read_text())
                    for link in parser.paths:
                        if link.startswith("data:"):
                            continue
                        asset = (page.parent / parser.base / urlsplit(link).path).resolve()
                        self.assertTrue(asset.is_relative_to(page.parent) and asset.is_file(),
                                        f"Missing offline asset {link} in {entry}")

    def test_research_starter_preserves_distinct_observations(self):
        dest = self.out / "proposal"
        count = studio.intake.seed("how much should i charge for .*brownies$", dest)
        theme = studio.load(dest / "theme.json")
        observations = studio.load(dest / "sources.json")
        self.assertEqual(count, len(observations))
        self.assertEqual(studio.intake.observations(None,theme), observations)
        self.assertGreater(len(observations["how much should i charge for brownies"]), 1)
        self.assertEqual([row["words"] for row in studio.load(dest / "terms.json")], list(observations))
        with self.assertRaises(FileExistsError):
            studio.intake.seed("brownies$", dest)

    def test_every_phrase_has_a_decision_and_each_click_has_one_target(self):
        data = studio.build(self.out)
        self.assertEqual(len(data["method"]), 14)
        for f in data["families"]:
            rows = [r for r in f["rows"] if r["kind"]=="search"]
            if not rows:
                continue
            theme = f["theme"]
            words = {r["words"] for r in rows}
            self.assertFalse(words.intersection(theme["outside"]))
            self.assertEqual(words.union(theme["outside"]), set(theme["sources"]))
            for r in rows:
                self.assertEqual(r["brief"]["words"], r["words"])
                self.assertIn(r["entry"], range(len(r["views"])))
                for visit, target in zip(r["visits"], r["views"].values(), strict=True):
                    file = self.out / visit
                    text = unescape(file.read_text())
                    for phrase in (f["brand"], f["host"], r["words"], *r["ad"][:2]):
                        self.assertIn(phrase, text)
                    self.assertEqual(text.count("<a "), 1)
                    self.assertIn(f'href="../../../{target}"', text)
                    self.assertNotIn(r["challenge"], text)
                    self.assertNotIn(r["brief"]["next"], text)
                    self.assertNotIn("<script", text)
        for repo, pack in studio.packs():
            for target, src in pack.get("copies", {}).items():
                rev = pack["revision"]
                if isinstance(src, dict):
                    rev, src = src["revision"], src["path"]
                expected = subprocess.check_output(["git", "-C", repo, "show", rev+":"+src])
                self.assertEqual((self.out / pack["id"] / target).read_bytes(), expected)

    def test_each_end_of_a_connection_has_its_own_clean_visit(self):
        data = studio.build(self.out)
        routes = {f["id"]+"/"+r["id"]:r for f in data["families"] for r in f["rows"]}
        for source, dest in [("host","turkey"), ("turkey","host")]:
            first, other = (routes["dinner/"+r] for r in (source, dest))
            trip = next(c for c in first["connections"] if c["key"] == "dinner/"+dest)
            self.assertEqual(trip["visit"], other["visits"][other["entry"]])
            self.assertNotIn(trip["carry"], (self.out / trip["visit"]).read_text())
            self.assertTrue((self.out / trip["study"]).is_file())
        for directions in [{"dinner/host":"Seats"}, {"dinner/host":"Seats","dinner/oven":"Time"}]:
            with self.assertRaises(ValueError):
                studio.connect(routes, dict(study="together.html", directions=directions))

    def test_dispositions_cannot_hide_a_gap_or_wrong_search(self):
        data = studio.build(self.out)
        family = next(f for f in data["families"] if f["id"]=="dinner")
        plan = deepcopy(family["theme"])
        sources = plan.pop("sources")
        plan["terms"] = [r["brief"] for r in family["rows"] if "brief" in r]
        for edit in ("missing", "duplicate", "mismatch", "omitted", "conflict", "blank"):
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                test = deepcopy(plan)
                first = test["terms"][0]
                if edit == "missing":
                    test["terms"].pop()
                elif edit == "duplicate":
                    test["terms"].append(first)
                elif edit == "mismatch":
                    first["words"] = test["terms"][1]["words"]
                elif edit == "omitted":
                    test["outside"].popitem()
                elif edit == "conflict":
                    test["outside"][first["words"]] = ["Hold","Further evidence"]
                else:
                    first["scan"] = [" "]
                studio.intake.attach(family, test, sources)

    def test_working_replay_isolated_from_the_normal_page(self):
        studio.build(self.out, working=True)
        self.assertNotIn("replay.js", (self.out / "pricing/live/brownies.html").read_text())
        self.assertIn("replay.js", (self.out / "pricing/live/trial.html").read_text())

    def test_fresh_only_contains_checkpoint_files(self):
        for repo, pack in studio.packs():
            with self.subTest(pack=pack["id"]):
                dest = self.out / pack["id"]
                subprocess.check_output([sys.executable, "-B", studio.__file__, "fresh", pack["id"], dest])
                files = self.assert_snapshot(dest, repo, pack["checkpoint"], pack["paths"])
                actual = [str(p.relative_to(dest)) for p in dest.rglob("*") if p.is_file()]
                self.assertCountEqual(actual, files)
                for study in pack.get("studies", []):
                    self.assertFalse((dest / study).exists())

    def test_new_field_visit_from_a_discovery(self):
        base = self.out / "crochet"
        studio.start("blanket-rounds", base)
        case = studio.load(base / "evidence.json")
        self.assertIn(case["title"], (base / "brief.md").read_text())
        row = studio.load(base / "arrival.json")
        self.assertEqual(row["kind"], "field")
        self.assertEqual(row["discovery"], case["id"])
        self.assertEqual(row["words"], case["title"])
        self.assertEqual(row["context"], case["who"])
        self.assertTrue(row["challenge"])
        row.update(action="Try the next stripe", label="Crochet trial")
        (base / row["page"]).write_text("<title>Yarn</title>")
        pack = dict(id="crochet", title="Crochet", source=row["evidence"], checkpoint="a" * 40, arrivals=[row])
        groups = list(studio.families(base, pack))
        page = unescape(openings(studio.HERE / "web", groups)["crochet/" + row["id"]])
        for field in ("words", "context", "action", "label"):
            self.assertIn(row[field], page)
        self.assertNotIn("Sponsored", page)

    def test_design_finding_reaches_the_next_brief(self):
        destination = self.out / "handoff"
        studio.start("late-goalkeeper", destination)
        brief = (destination / "brief.md").read_text()
        self.assertIn("Follow-up from design review", brief)
        self.assertIn("only the card at 15′", brief)
        self.assertIn(studio.load(destination / "evidence.json")["check"]["trial"], brief)

    def test_reject_missing_and_external_files(self):
        base = self.out / "work"
        base.mkdir()
        (base / "index.html").touch()
        (self.out / "outside.html").touch()
        for field, path in (("page", "missing.html#example"), ("evidence", "../outside.html"),
                            ("source", "missing.html"), ("view", "missing.html?trial=1")):
            with self.subTest(field=field, path=path):
                row = dict(id="sample", kind="field", context="Trial", action="Try it", label="Sample",
                           page="index.html", evidence="index.html")
                pack = dict(id="demo", title="Demo", source="index.html", checkpoint="a" * 40, arrivals=[row])
                if field == "view":
                    pack["experiments"] = {"sample": {"evidence": "index.html", "views": {"Trial": path}}}
                elif field == "source":
                    pack[field] = path
                else:
                    row[field] = path
                with self.assertRaisesRegex(ValueError, "Missing or external file"):
                    list(studio.families(base, pack))

    def test_reject_lesson_pointing_to_unknown_case(self):
        (self.out / "lessons.json").write_text(json.dumps([{"cases": [["missing/case", "Trial", "Text"]]}]))
        (self.out / "review").mkdir()
        with patch.object(studio, "HERE", self.out), patch.object(studio, "packs", return_value=[]):
            with self.assertRaisesRegex(ValueError, "missing/case"):
                studio.build(self.out / "review")

    def test_bomcad_competing_serp_entrances_and_rivals(self):
        data = studio.build(self.out, working=True)
        bomcad = next(f for f in data["families"] if f["id"] == "bomcad")
        by_id = {r["id"]: r for r in bomcad["rows"]}
        self.assertEqual(by_id["step-viewer"]["device"], "desktop")
        self.assertEqual(by_id["electrician-estimate"]["device"], "phone")
        for key in ("step-viewer", "electrician-estimate", "bom-calculator"):
            row = by_id[key]
            self.assertIn("serp", row)
            self.assertGreaterEqual(row["serp"]["rivalCount"], 5)
            self.assertGreaterEqual(len(row["blindVisits"]), 2)
            for serp_visit, target in zip(row["serpVisits"], row["views"].values(), strict=True):
                html = unescape((self.out / serp_visit).read_text())
                self.assertIn(row["words"], html)
                self.assertIn(row["ad"][0], html)
                self.assertIn(f'href="../../../{target}"', html)
                self.assertIn('data-kind="rival"', html)
                self.assertNotIn(row["challenge"], html)
                self.assertNotIn(row["brief"]["next"], html)
        self.assertTrue((self.out / "serp.css").is_file())

    def test_serp_offer_matching_placement_and_replay(self):
        offer = studio.serp.validate_offer({
            "title": "Free Printable Electrical Estimate",
            "description": "Fill in labor and materials and save a PDF.",
            "url": "https://bomcad.com/quoting-software/",
            "queryTerms": [
                ["electrical", "electrician"],
                ["estimate", "quote"],
                ["template", "printable", "pdf"],
            ],
            "excludeTerms": ["square"],
        })
        self.assertTrue(studio.serp.matches_offer(offer, "electrician estimate template"))
        self.assertTrue(studio.serp.matches_offer(offer, "free electrical quote pdf"))
        self.assertFalse(studio.serp.matches_offer(offer, "square electrician estimate template"))
        self.assertFalse(studio.serp.matches_offer(offer, "oee calculator"))

        capture = {
            "query": "step viewer online",
            "capturedAt": "2026-12-17T17:44:29Z",
            "device": "desktop",
            "list": [
                {"title": "Meshy STEP Viewer", "description": "Online 3D viewer", "url": "https://www.meshy.ai/step"},
                {"title": "Autodesk Viewer", "description": "Cloud viewer", "url": "https://viewer.autodesk.com/"},
            ],
        }
        family = {"id": "bomcad", "brand": "Bomcad", "host": "bomcad.com"}
        row = {"id": "step-viewer", "words": "step viewer online",
               "ad": ["Online STEP Viewer", "Local in browser.", "step-viewer"]}
        placed = studio.serp.place_ad(capture, family, row, target_href="../../../bomcad/docs/step-viewer/index.html", position=2)
        self.assertEqual(placed["proposedPosition"], 2)
        self.assertEqual([item["title"] for item in placed["list"]],
                         ["Meshy STEP Viewer", "Online STEP Viewer", "Autodesk Viewer"])
        self.assertTrue(placed["list"][1]["proposed"])
        self.assertEqual(len(capture["list"]), 2)

        replay_html = studio.serp.render_replay({
            "capture": placed,
            "visit": {
                "person": "Max",
                "device": "desktop",
                "outcome": "rival",
                "verdict": "not ready",
                "selected": {"position": 1, "host": "www.meshy.ai", "title": "Meshy STEP Viewer"},
                "selectedRival": {"position": 1, "host": "www.meshy.ai", "title": "Meshy STEP Viewer"},
                "reformulations": ["step viewer measure face distance"],
                "doubt": "Picked the first organic result instead of the sponsored ad.",
            },
        }, self.out / "replay.html")
        text = unescape(replay_html.read_text())
        self.assertIn("Chose another result (www.meshy.ai)", text)
        self.assertIn("step viewer measure face distance", text)
        self.assertIn("Reader clicked", text)

        with self.assertRaises(ValueError):
            studio.serp.validate_capture({**capture, "list": [{"title": "Bad", "url": "ftp://example.com/a"}]})
        with self.assertRaises(ValueError):
            studio.serp.validate_capture({**capture, "proposedPosition": 9})

    def test_adjudicate_agreement_seeded_flaws_wrench_and_loop(self):
        adj = studio.adjudicate
        runs = [
            {
                "case": "bomcad/step-viewer", "version": "Checkpoint", "judge_id": "reader-a",
                "model": "codex-gpt5", "role": "serp-visit", "device": "desktop", "blind": True,
                "naive_walk_completed": True, "outcome": "stop", "earliest_stop": "first-action",
                "verdict": "frustrating",
                "findings": [{"element": "Measure tool", "category": "unit-scope", "severity": "blocker",
                              "misunderstanding": "Could not measure inner face gap."}],
            },
            {
                "case": "bomcad/step-viewer", "version": "Checkpoint", "judge_id": "reader-b",
                "model": "claude-opus", "role": "visual-critic", "device": "desktop", "blind": True,
                "naive_walk_completed": True, "outcome": "stop", "earliest_stop": "first-action",
                "verdict": "usable-but-rough",
                "findings": [{"element": "Measure tool", "category": "unit-scope", "severity": "blocker",
                              "misunderstanding": "Inner wall distance missing from readout."}],
            },
            {
                "case": "pricing/brownies", "version": "Draft", "judge_id": "reader-c",
                "model": "codex-gpt5", "role": "first-visit", "device": "phone", "blind": False,
                "outcome": "pass", "earliest_stop": "none", "verdict": "solid", "findings": [],
            },
        ]
        ag = adj.evaluate_agreement(runs)
        by_case = {c["case"]: c for c in ag["cases"]}
        self.assertEqual(by_case["bomcad/step-viewer"]["status"], "aligned")
        self.assertEqual(by_case["bomcad/step-viewer"]["cross_model_outcome_agreement"], 1.0)
        self.assertEqual(by_case["bomcad/step-viewer"]["cross_model_stop_agreement"], 1.0)
        self.assertEqual(by_case["pricing/brownies"]["status"], "contaminated")

        reports = [
            {"judge_id": "sharp-1", "model": "claude-opus", "flaw_id": "bogus-zero-qualifier",
             "outcome": "stop", "verdict": "frustrating",
             "findings": [{"category": "misleading-label", "misunderstanding": "Says after costs and fees when $0."}]},
            {"judge_id": "sharp-1", "model": "claude-opus", "flaw_id": "unlabeled-bar",
             "outcome": "doubt", "verdict": "usable-but-rough",
             "findings": [{"category": "unreadable-visual", "misunderstanding": "Colored bar has no label or unit."}]},
            {"judge_id": "sharp-1", "model": "claude-opus", "flaw_id": "stale-quote-leak",
             "outcome": "stop", "verdict": "not-ready",
             "findings": [{"category": "output-leak", "misunderstanding": "Private margin leaked into customer copy."}]},
            {"judge_id": "sharp-1", "model": "claude-opus", "is_clean": True,
             "outcome": "pass", "verdict": "solid", "findings": []},
            {"judge_id": "rubber-stamp", "model": "weak-judge", "flaw_id": "bogus-zero-qualifier",
             "outcome": "pass", "verdict": "solid", "findings": []},
        ]
        bench = adj.evaluate_seeded_flaws(reports)
        self.assertTrue(bench["judges"]["sharp-1"]["ready"])
        self.assertEqual(bench["judges"]["sharp-1"]["recall"], 1.0)
        self.assertFalse(bench["judges"]["rubber-stamp"]["ready"])
        self.assertEqual(bench["judges"]["rubber-stamp"]["false_passes"], ["bogus-zero-qualifier"])

        wrench = {
            "id": "wrench-2026-12-19-after-costs-zero",
            "date": "2026-12-19",
            "source": "Derek",
            "family": "pricing",
            "route": "pricing/family-photos",
            "what_caught": "Headline said 'after costs and fees' when no costs or fees were entered.",
            "earliest_stage_missed": "designer-naive-walk",
            "why_judges_missed": "Judges checked arithmetic correctness without asking what each sublabel phrase meant at $0.",
            "structural_product_fix": "Render deduction wording only for non-zero entered deductions.",
            "permanent_test_case": {
                "flaw_id": "zero-deduction-sublabel",
                "category": "misleading-label",
                "severity": "blocker",
                "fixture_setup": "Open calculator with $0 costs and $0 fees and read the headline qualifier.",
                "expected_signals": ["after costs", "what costs", "$0"],
                "check_question": "Does every word in the headline qualifier correspond to a non-zero input?",
            },
            "lesson_candidate": "What label silently assumes a field is non-zero?",
        }
        suite_path = self.out / "flaws.json"
        promoted, count = adj.promote_into_suite(wrench, suite_path)
        self.assertEqual(promoted["id"], "zero-deduction-sublabel")
        self.assertEqual(count, len(adj.DEFAULT_SEEDED_FLAWS) + 1)

        loop_summary = adj.summarize_loop([
            {
                "id": "hsm-3mf-drop",
                "direction": "real-to-hypothetical",
                "family": "print",
                "status": "open",
                "observations": [
                    {"source": "owner-projects", "reference": "Home Soda Machine Bambu plate", "fact": "Manual gram entry missed purge tower waste."},
                    {"source": "real-artifacts", "reference": "manifold.gcode.3mf", "fact": "Bambu .gcode.3mf embeds exact filament grams and duration."},
                ],
                "hypothetical": {
                    "person": "Weekend maker quoting 8 planters from Bambu Studio",
                    "trigger": "Friend asks for 10 instead of 8 after seeing a sample",
                    "in_hand": "Sliced .gcode.3mf file on phone or laptop",
                    "decision": "Whether $32 covers filament, purge waste and hands-on time",
                    "prediction": "Dropping the .gcode.3mf avoids transcription mistakes and exposes extra-plate jumps.",
                    "workaround_rival": "Reading grams in Bambu Studio and multiplying on a phone calculator.",
                },
                "next_trial": "Blind desktop + phone visit with real .gcode.3mf drop.",
            },
            {
                "id": "rev-step-tolerance",
                "direction": "hypothetical-to-real",
                "family": "bomcad",
                "status": "open",
                "origin_hypothetical": "hsm-clip-clearance",
                "research_question": "How often do buyers reject supplier STEP parts over inner-wall clearances rather than outer bounding box?",
                "target_sources": ["forums-and-threads", "competitor-workarounds"],
                "confirmation_signal": "Multiple threads asking how to measure face-to-face clearance without installing SolidWorks.",
                "disproof_signal": "Buyers only check outer shipping dimensions and never measure internal gaps.",
            },
        ])
        self.assertEqual(loop_summary["source_coverage"]["owner-projects"]["grounded_observations"], 1)
        self.assertEqual(loop_summary["source_coverage"]["real-artifacts"]["grounded_observations"], 1)
        self.assertEqual(len(loop_summary["open_reverse_triggers"]), 1)
        self.assertIn("search-data", loop_summary["untapped_sources"])
        with self.assertRaises(ValueError):
            adj.validate_intake_record({"id": "bad", "direction": "real-to-hypothetical", "family": "bomcad",
                                        "observations": [{"source": "made-up", "reference": "x", "fact": "y"}],
                                        "hypothetical": {}, "next_trial": "t"})

    def test_wrench_001_default_flaw_suite_and_story_contamination(self):
        adj = studio.adjudicate
        self.assertEqual(len(adj.DEFAULT_FLAW_SUITE), 10)
        flaw_ids = {f["id"] for f in adj.DEFAULT_FLAW_SUITE}
        self.assertIn("screen1-capability-bloat", flaw_ids)
        self.assertIn("contaminated-story-reader", flaw_ids)
        self.assertIn("premature-answer-before-input", flaw_ids)

        wrench_path = studio.HERE / "wrenches" / "wrench-001-screen1-bloat.json"
        self.assertTrue(wrench_path.is_file())
        cli_out = subprocess.check_output(
            [sys.executable, "-B", str(studio.HERE / "adjudicate.py"), "wrench", str(wrench_path)],
            text=True,
        )
        promoted = json.loads(cli_out)
        self.assertEqual([item["id"] for item in promoted],
                         ["screen1-capability-bloat", "contaminated-story-reader"])
        self.assertEqual(promoted[0]["origin_wrench"], "wrench-001-screen1-bloat")

        bench = adj.evaluate_seeded_flaws([
            {
                "judge_id": "sharp-1", "model": "claude-opus", "flaw_id": "screen1-capability-bloat",
                "outcome": "stop", "verdict": "frustrating",
                "findings": [{"category": "progressive-disclosure",
                              "misunderstanding": "Pay myself and (20 h/wk) row is overwhelming and beyond comprehension."}],
            },
            {
                "judge_id": "sharp-1", "model": "claude-opus", "flaw_id": "contaminated-story-reader",
                "outcome": "stop", "verdict": "not-ready",
                "findings": [{"category": "blind-isolation",
                              "misunderstanding": "Prompt fed the pre-loaded 8 planters coworker story instead of bare query."}],
            },
            {
                "judge_id": "rubber-stamp", "model": "weak-judge", "flaw_id": "screen1-capability-bloat",
                "outcome": "pass", "verdict": "solid", "findings": [],
            },
        ])
        self.assertEqual(bench["suite_size"], 10)
        self.assertTrue(bench["judges"]["sharp-1"]["ready"])
        self.assertEqual(bench["judges"]["rubber-stamp"]["false_passes"], ["screen1-capability-bloat"])

        agreement = adj.evaluate_agreement([
            {
                "case": "print/cost", "version": "Round2", "judge_id": "leaked-a",
                "model": "codex-gpt5", "role": "first-visit", "device": "phone", "blind": True,
                "naive_walk_completed": False, "outcome": "pass", "earliest_stop": "none", "verdict": "solid",
                "search_query": "3d printing cost calculator",
                "prompt_context": "A coworker asked for 8 planters (3 per plate) on your $400 printer. Search '3d printing cost calculator'.",
                "findings": [],
            },
            {
                "case": "print/cost", "version": "Round2", "judge_id": "leaked-b",
                "model": "claude-opus", "role": "first-visit", "device": "phone", "blind": True,
                "naive_walk_completed": False, "outcome": "pass", "earliest_stop": "none", "verdict": "solid",
                "search_query": "3d printing cost calculator",
                "page_example_terms": ["Planter Pot"],
                "prompt_context": "You searched '3d printing cost calculator' to price your Planter Pot.",
                "findings": [],
            },
            {
                "case": "print/cost", "version": "Round3", "judge_id": "clean-a",
                "model": "codex-gpt5", "role": "first-visit", "device": "phone", "blind": True,
                "naive_walk_completed": True, "outcome": "pass", "earliest_stop": "none", "verdict": "solid",
                "search_query": "3d printing cost calculator",
                "prompt_context": "You searched Google on your phone for '3d printing cost calculator' and opened this result.",
                "findings": [],
            },
            {
                "case": "print/cost", "version": "Round3", "judge_id": "clean-b",
                "model": "claude-opus", "role": "first-visit", "device": "phone", "blind": True,
                "naive_walk_completed": True, "outcome": "pass", "earliest_stop": "none", "verdict": "solid",
                "search_query": "3d printing cost calculator",
                "prompt_context": "You searched Google on your phone for '3d printing cost calculator' and opened this result.",
                "findings": [],
            },
        ])
        self.assertEqual(agreement["story_contaminated_runs"], 2)
        by_ver = {c["version"]: c for c in agreement["cases"]}
        self.assertEqual(by_ver["Round2"]["status"], "contaminated")
        self.assertTrue(by_ver["Round2"]["story_contaminated"])
        self.assertEqual(len(by_ver["Round2"]["story_contaminated_judges"]), 2)
        self.assertEqual(by_ver["Round3"]["status"], "aligned")
        self.assertFalse(by_ver["Round3"]["story_contaminated"])

    def test_wrench_002_premature_answer_before_input(self):
        adj = studio.adjudicate
        wrench_path = studio.HERE / "wrenches" / "wrench-002-sequence-input-first.json"
        self.assertTrue(wrench_path.is_file())
        cli_out = subprocess.check_output(
            [sys.executable, "-B", str(studio.HERE / "adjudicate.py"), "wrench", str(wrench_path)],
            text=True,
        )
        promoted = json.loads(cli_out)
        self.assertEqual(promoted["id"], "premature-answer-before-input")
        self.assertEqual(promoted["origin_wrench"], "wrench-002-sequence-input-first")
        self.assertEqual(promoted["category"], "input-sequence")

        bench = adj.evaluate_seeded_flaws([
            {
                "judge_id": "sharp-seq", "model": "claude-opus", "flaw_id": "premature-answer-before-input",
                "outcome": "stop", "verdict": "frustrating",
                "findings": [{"category": "input-sequence",
                              "misunderstanding": "Saw $2.62 total first and asked what are you asking me for; no guidance on where to get filament weight in grams."}],
            },
            {
                "judge_id": "rubber-seq", "model": "weak-judge", "flaw_id": "premature-answer-before-input",
                "outcome": "pass", "verdict": "solid", "findings": [],
            },
        ])
        self.assertEqual(bench["suite_size"], 10)
        self.assertTrue(bench["judges"]["sharp-seq"]["ready"])
        self.assertFalse(bench["judges"]["rubber-seq"]["ready"])
        self.assertEqual(bench["judges"]["rubber-seq"]["false_passes"], ["premature-answer-before-input"])


if __name__ == "__main__":
    main()
