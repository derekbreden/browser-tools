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
            if pack.get("studies") and pack.get("revision"):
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

    def test_live_print_pack_promotes_direction_a_and_no_frozen_catalog_shas(self):
        catalog = studio.load(studio.HERE / "catalog.json")
        for ref in catalog:
            self.assertNotIn("revision", ref, f"catalog entry should read live sibling checkout: {ref}")
        studio.build(self.out)
        revised_cost = (self.out / "print/revised/live/3d-printing-cost-calculator.html").read_text(encoding="utf-8")
        self.assertIn("What do you have for your print?", revised_cost)
        self.assertIn('id="door-file"', revised_cost)
        self.assertIn('id="door-slicer"', revised_cost)
        self.assertIn('id="door-idea"', revised_cost)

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
                    parser.feed(page.read_text(encoding="utf-8"))
                    for link in parser.paths:
                        if link.startswith("data:"):
                            continue
                        asset = (page.parent / parser.base / urlsplit(link).path).resolve()
                        self.assertTrue(
                            asset.is_relative_to(page.parent) and asset.is_file(),
                            f"Missing offline asset {link} in {entry}",
                        )

    def test_research_starter_reads_structured_sources_directly(self):
        dest = self.out / "proposal"
        count = studio.intake.seed("how much should i charge for .*brownies$", dest)
        theme = studio.load(dest / "theme.json")
        self.assertNotIn("archiveRevision", theme)
        observations = studio.load(dest / "sources.json")
        self.assertEqual(count, len(observations))
        self.assertEqual(studio.intake.observations(None, theme), observations)
        self.assertGreater(len(observations["how much should i charge for brownies"]), 1)
        self.assertEqual([row["words"] for row in studio.load(dest / "terms.json")], list(observations))
        with self.assertRaises(FileExistsError):
            studio.intake.seed("brownies$", dest)

    def test_three_stage_method_and_clean_visits_without_codex_subagent_rules(self):
        data = studio.build(self.out)
        self.assertEqual(len(data["method"]), 3)
        for js_name in ("studio.js", "flow.js"):
            src = (studio.HERE / "web" / js_name).read_text(encoding="utf-8")
            self.assertNotIn("Only the main agent spawns subagents", src)
        for f in data["families"]:
            rows = [r for r in f["rows"] if r["kind"] == "search"]
            if not rows:
                continue
            for r in rows:
                self.assertIn(r["entry"], range(len(r["views"])))
                for visit, target in zip(r["visits"], r["views"].values(), strict=True):
                    file = self.out / visit
                    text = unescape(file.read_text(encoding="utf-8"))
                    for phrase in (f["brand"], f["host"], r["words"], *r["ad"][:2]):
                        self.assertIn(phrase, text)
                    self.assertEqual(text.count("<a "), 1)
                    self.assertIn(f'href="../../../{target}"', text)
                    self.assertNotIn(r["challenge"], text)
                    self.assertNotIn("<script", text)

    def test_intake_allows_optional_metadata_and_unassigned_phrases_but_blocks_conflicts(self):
        # Minimal theme with zero optional prose fields and unassigned source phrases must NOT crash
        family = {
            "id": "demo",
            "title": "Demo",
            "rows": [
                {"id": "cost", "kind": "search", "words": "demo cost calculator"},
                {"id": "extra", "kind": "search", "words": "demo quick estimate"},
            ],
        }
        sources = {
            "demo cost calculator": [{"source": "test", "date": "2026-12-20", "market": "US", "band": "1K-10K"}],
            "demo quick estimate": [{"source": "test", "date": "2026-12-20", "market": "US", "band": "100-1K"}],
            "demo untouched phrase": [{"source": "test", "date": "2026-12-20", "market": "US", "band": "10-100"}],
        }
        minimal_plan = {"terms": [{"id": "cost", "words": "demo cost calculator"}]}
        studio.intake.attach(family, minimal_plan, sources)
        self.assertEqual(family["theme"]["unassigned"], ["demo quick estimate", "demo untouched phrase"])
        self.assertEqual(family["rows"][0]["brief"]["scan"], [])
        self.assertEqual(family["rows"][0]["brief"]["need"], "")

        # Real conflicts still fail fast
        for bad_plan in (
            {"terms": [{"id": "cost", "words": "demo cost calculator"}, {"id": "cost", "words": "demo cost calculator"}]},
            {"terms": [{"id": "cost", "words": "wrong phrase"}]},
            {
                "terms": [{"id": "cost", "words": "demo cost calculator"}],
                "outside": {"demo cost calculator": ["Hold", "Conflict with active term"]},
            },
        ):
            with self.subTest(bad_plan=bad_plan), self.assertRaises(ValueError):
                studio.intake.attach(deepcopy(family), bad_plan, sources)

    def test_each_end_of_a_connection_has_its_own_clean_visit(self):
        data = studio.build(self.out)
        routes = {f["id"] + "/" + r["id"]: r for f in data["families"] for r in f["rows"]}
        for source, dest in [("host", "turkey"), ("turkey", "host")]:
            first, other = (routes["dinner/" + r] for r in (source, dest))
            trip = next(c for c in first["connections"] if c["key"] == "dinner/" + dest)
            self.assertEqual(trip["visit"], other["visits"][other["entry"]])
            self.assertNotIn(trip["carry"], (self.out / trip["visit"]).read_text(encoding="utf-8"))
            self.assertTrue((self.out / trip["study"]).is_file())
        for directions in [{"dinner/host": "Seats"}, {"dinner/host": "Seats", "dinner/oven": "Time"}]:
            with self.assertRaises(ValueError):
                studio.connect(routes, dict(study="together.html", directions=directions))

    def test_working_replay_isolated_from_the_normal_page(self):
        studio.build(self.out, working=True)
        self.assertNotIn("replay.js", (self.out / "pricing/live/brownies.html").read_text(encoding="utf-8"))
        self.assertIn("replay.js", (self.out / "pricing/live/trial.html").read_text(encoding="utf-8"))

    def test_fresh_only_contains_checkpoint_files(self):
        for repo, pack in studio.packs():
            if not pack.get("checkpoint"):
                continue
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
        self.assertIn(case["title"], (base / "brief.md").read_text(encoding="utf-8"))
        row = studio.load(base / "arrival.json")
        self.assertEqual(row["kind"], "field")
        self.assertEqual(row["discovery"], case["id"])
        row.update(action="Try the next stripe", label="Crochet trial")
        (base / row["page"]).write_text("<title>Yarn</title>", encoding="utf-8")
        pack = dict(id="crochet", title="Crochet", source=row["evidence"], arrivals=[row])
        groups = list(studio.families(base, pack))
        page = unescape(openings(studio.HERE / "web", groups)["crochet/" + row["id"]])
        for field in ("words", "context", "action", "label"):
            self.assertIn(row[field], page)
        self.assertNotIn("Sponsored", page)

    def test_local_url_helper_never_emits_file_uri(self):
        sample_file = studio.HERE / "README.md"
        url = studio.serp.to_local_url(sample_file)
        self.assertTrue(url.startswith("http://localhost:4777/dev/browser-tools/studio/README.md"), url)
        self.assertFalse(url.startswith("file://"))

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
                pack = dict(id="demo", title="Demo", source="index.html", arrivals=[row])
                if field == "view":
                    pack["experiments"] = {"sample": {"evidence": "index.html", "views": {"Trial": path}}}
                elif field == "source":
                    pack[field] = path
                else:
                    row[field] = path
                with self.assertRaisesRegex(ValueError, "Missing or external file"):
                    list(studio.families(base, pack))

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
                html = unescape((self.out / serp_visit).read_text(encoding="utf-8"))
                self.assertIn(row["words"], html)
                self.assertIn(row["ad"][0], html)
                self.assertIn(f'href="../../../{target}"', html)
                self.assertIn('data-kind="rival"', html)
                self.assertNotIn(row["challenge"], html)
        self.assertTrue((self.out / "serp.css").is_file())

    def test_serp_offer_matching_placement_and_replay(self):
        offer = studio.serp.validate_offer({
            "title": "Free Printable Electrical Estimate",
            "description": "Fill in labor and materials and save a PDF.",
            "url": "https://bomcad.com/quoting-software/",
            "queryTerms": [["electrical", "electrician"], ["estimate", "quote"], ["template", "printable", "pdf"]],
            "excludeTerms": ["square"],
        })
        self.assertTrue(studio.serp.matches_offer(offer, "electrician estimate template"))
        self.assertFalse(studio.serp.matches_offer(offer, "square electrician estimate template"))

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
            },
        }, self.out / "replay.html")
        self.assertIn("Chose another result (www.meshy.ai)", unescape(replay_html.read_text(encoding="utf-8")))

    def test_structural_bare_query_brief_and_wrench_records(self):
        adj = studio.adjudicate
        # Structural isolation: ONLY {'query', 'url'} allowed
        brief = adj.build_bare_query_brief(
            "3d printing cost calculator",
            "http://localhost:4777/dev/howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html",
        )
        self.assertEqual(set(brief.keys()), {"query", "url"})
        prompt = adj.render_bare_query_prompt(brief)
        self.assertIn("3d printing cost calculator", prompt)
        self.assertIn("http://localhost:4777/", prompt)

        # Reject any attempt to smuggle story/scenario/persona/checklist fields
        for bad in (
            {"query": "3d printing cost calculator", "url": "http://localhost:4777/a", "story": "8 planters for a coworker"},
            {"query": "3d printing cost calculator", "url": "http://localhost:4777/a", "prompt_context": "pre-loaded example"},
            {"query": "3d printing cost calculator\nA coworker wants 8 planters", "url": "http://localhost:4777/a"},
            {"query": "3d printing cost calculator", "url": "file:///tmp/page.html"},
        ):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                adj.validate_bare_query_brief(bad)

        # Every wrench JSON in studio/wrenches/ validates and maps to real executable checks
        wrenches = adj.load_wrenches()
        ids = {w["id"] for w in wrenches}
        self.assertIn("wrench-001-screen1-bloat", ids)
        self.assertIn("wrench-002-sequence-input-first", ids)
        for w in wrenches:
            self.assertTrue(w["executable_checks"])
            for chk in w["executable_checks"]:
                self.assertIn(chk, adj.EXECUTABLE_CHECKS)


class PlaywrightDomInvariantTests(TestCase):
    """Real headless Chromium tests proving seeded DOM mutations FAIL RED and clean pages PASS GREEN."""

    def setUp(self):
        self.tmp = Path(self.enterContext(TemporaryDirectory()))

    def _write(self, name, html):
        p = self.tmp / name
        p.write_text(html, encoding="utf-8")
        return p

    def test_seeded_zero_cost_disclaimer_fails_red_then_passes_green(self):
        bad = self._write("bad-zero.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px/1.5 system-ui;margin:16px} label{display:block;margin:8px 0}</style>
        <h1>Quote</h1>
        <label>Price <input id="price" type="number" value="45"></label>
        <label>Costs <input id="costs" type="number" value="0"></label>
        <label>Fees <input id="fees" type="number" value="0"></label>
        <p id="sub">$45 after costs and fees</p></html>""")
        rep_bad = studio.adjudicate.check_page(bad, mode="working-tool")
        self.assertFalse(rep_bad["passed"])
        self.assertIn("desktop/no-zero-cost-disclaimer", rep_bad["failures"])

        good = self._write("good-zero.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px/1.5 system-ui;margin:16px} label{display:block;margin:8px 0}</style>
        <h1>Quote</h1>
        <label>Price <input id="price" type="number" value="45"></label>
        <label>Costs <input id="costs" type="number" value="0"></label>
        <p id="sub">$45 before costs (no costs entered)</p></html>""")
        rep_good = studio.adjudicate.check_page(good, mode="working-tool")
        self.assertTrue(rep_good["passed"], rep_good["failures"])

    def test_seeded_overflow_collision_and_contrast_fail_red(self):
        bad_overflow = self._write("bad-overflow.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px system-ui;margin:0} .wide{width:760px;background:#eee;padding:12px}</style>
        <div class="wide"><h1>Too wide for phone</h1><input value="10"><p>$20</p></div></html>""")
        rep_ov = studio.adjudicate.check_page(bad_overflow, mode="working-tool", viewports=["mobile:375x812"])
        self.assertFalse(rep_ov["passed"])
        self.assertIn("mobile/no-horizontal-overflow", rep_ov["failures"])

        bad_collision = self._write("bad-collision.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px system-ui;margin:16px;position:relative}
        #a{position:absolute;top:40px;left:20px;width:160px;height:40px}
        #b{position:absolute;top:44px;left:24px;width:160px;height:40px;background:#fff;z-index:2}</style>
        <h1>Overlap</h1><button id="a">Calculate</button><div id="b">Covering box</div></html>""")
        rep_col = studio.adjudicate.check_page(bad_collision, mode="working-tool", viewports=["desktop:1280x800"])
        self.assertFalse(rep_col["passed"])
        self.assertIn("desktop/no-layout-collisions", rep_col["failures"])

        bad_contrast = self._write("bad-contrast.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#ffffff;color:#cccccc;font:16px system-ui;margin:16px}</style>
        <h1>Unreadable pale heading</h1><label>Amount <input value="10"></label><p>$10</p></html>""")
        rep_con = studio.adjudicate.check_page(bad_contrast, mode="working-tool", viewports=["desktop:1280x800"])
        self.assertFalse(rep_con["passed"])
        self.assertIn("desktop/wcag-contrast", rep_con["failures"])

    def test_seeded_wrench1_bloat_and_wrench2_premature_total_fail_red(self):
        # Wrench #2: giant $2.62 pre-computed total on a door-first opening
        bad_w2 = self._write("bad-wrench2.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fbf9f4;color:#111315;font:16px system-ui;margin:20px}
        .giant{font-size:48px;font-weight:800}</style>
        <h1>3D Print Cost</h1><div class="giant">$2.62</div>
        <label>Filament grams <input value="127"></label></html>""")
        rep_w2 = studio.adjudicate.check_page(bad_w2, mode="door-first", viewports=["desktop:1280x800"])
        self.assertFalse(rep_w2["passed"])
        self.assertIn("desktop/screen1-clarity", rep_w2["failures"])

        # Wrench #1: Screen-1 formula bloat row
        bad_w1 = self._write("bad-wrench1.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fbf9f4;color:#111315;font:16px system-ui;margin:20px}</style>
        <h1>3D Print Cost</h1>
        <div>Pay myself ON · $18/h · 22 m hands-on · Printer Pay off $400 (20 h/wk) | Paid off ($0)</div>
        <label>Grams <input value="127"></label></html>""")
        rep_w1 = studio.adjudicate.check_page(bad_w1, mode="working-tool", viewports=["desktop:1280x800"])
        self.assertFalse(rep_w1["passed"])
        self.assertIn("desktop/screen1-clarity", rep_w1["failures"])

        # Dark-pattern email gate
        bad_gate = self._write("bad-gate.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px system-ui;margin:20px}</style>
        <h1>Get your quote</h1><p>Enter your email to see your full result.</p>
        <input type="email" placeholder="you@example.com"></html>""")
        rep_gate = studio.adjudicate.check_page(bad_gate, mode="working-tool", viewports=["desktop:1280x800"])
        self.assertFalse(rep_gate["passed"])
        self.assertIn("desktop/screen1-clarity", rep_gate["failures"])

    def test_seeded_interactive_invariants_fail_red_then_pass_green(self):
        broken_js_page = self._write("broken-interactive.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px system-ui;margin:20px} label{display:block;margin:8px 0}</style>
        <h1>Quote tool</h1>
        <label>Qty <input id="qty" type="number" value="4"></label>
        <label>Private wage <input id="wage" type="number" value="20"></label>
        <div id="headline">$40</div>
        <p id="buyer-quote">4 items for $40 (wage $20/h)</p>
        <button id="save-btn" type="button">Save quote</button>
        <p id="saved-quote"></p>
        <script>
          const qty = document.getElementById('qty');
          const wage = document.getElementById('wage');
          const quote = document.getElementById('buyer-quote');
          const saved = document.getElementById('saved-quote');
          // Bug 1: headline never updates. Bug 2: wage leaks into buyer quote. Bug 3: qty overwrites saved quote.
          function update() {
            quote.textContent = qty.value + ' items for $40 (wage $' + wage.value + '/h)';
            if (saved.textContent) saved.textContent = quote.textContent;
          }
          qty.addEventListener('input', update);
          wage.addEventListener('input', update);
          document.getElementById('save-btn').addEventListener('click', () => { saved.textContent = quote.textContent; });
        </script></html>""")
        spec = {
            "mode": "working-tool",
            "headlineUpdates": [{"name": "qty moves headline", "input": "#qty", "value": "8", "headline": "#headline"}],
            "privateCostIsolation": [{
                "name": "wage does not leak into buyer copy",
                "privateInput": "#wage",
                "value": "55",
                "buyerCopy": "#buyer-quote",
                "forbiddenSubstrings": ["55", "wage"],
            }],
            "savedQuoteImmutability": [{
                "name": "qty edit leaves saved quote untouched",
                "saveAction": {"action": "click", "selector": "#save-btn"},
                "savedSelector": "#saved-quote",
                "mutate": [{"action": "fill", "selector": "#qty", "value": "10"}],
            }],
        }
        rep_bad = studio.adjudicate.check_page(broken_js_page, mode="working-tool", spec=spec, viewports=["desktop:1280x800"])
        self.assertFalse(rep_bad["passed"])
        self.assertIn("interactive/headline-updates:qty moves headline", rep_bad["failures"])
        self.assertIn("interactive/private-cost-isolation:wage does not leak into buyer copy", rep_bad["failures"])
        self.assertIn("interactive/saved-quote-immutability:qty edit leaves saved quote untouched", rep_bad["failures"])

        fixed_js_page = self._write("fixed-interactive.html", """<!doctype html><html lang="en"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{background:#fff;color:#111;font:16px system-ui;margin:20px} label{display:block;margin:8px 0}</style>
        <h1>Quote tool</h1>
        <label>Qty <input id="qty" type="number" value="4"></label>
        <label>Private wage <input id="wage" type="number" value="20"></label>
        <div id="headline">$40</div>
        <p id="buyer-quote">4 items for $40</p>
        <button id="save-btn" type="button">Save quote</button>
        <p id="saved-quote"></p>
        <script>
          const qty = document.getElementById('qty');
          const headline = document.getElementById('headline');
          const quote = document.getElementById('buyer-quote');
          const saved = document.getElementById('saved-quote');
          function update() {
            const total = Number(qty.value) * 10;
            headline.textContent = '$' + total;
            quote.textContent = qty.value + ' items for $' + total;
          }
          qty.addEventListener('input', update);
          document.getElementById('save-btn').addEventListener('click', () => { saved.textContent = quote.textContent; });
        </script></html>""")
        rep_good = studio.adjudicate.check_page(fixed_js_page, mode="working-tool", spec=spec, viewports=["desktop:1280x800"])
        self.assertTrue(rep_good["passed"], rep_good["failures"])

    def test_live_howmuch_pages_pass_playwright_invariants(self):
        live_dir = (studio.ROOT / "../howmuchshouldichargefor.com/live").resolve()
        cost_page = live_dir / "3d-printing-cost-calculator.html"
        prints_page = live_dir / "3d-prints.html"

        cost_spec = {
            "mode": "door-first",
            "setup": [
                {"action": "click", "selector": "#door-slicer"},
                {"action": "fill", "selector": "#grams-input", "value": "127"},
                {"action": "fill", "selector": "#hours-input", "value": "5"},
                {"action": "fill", "selector": "#mins-input", "value": "20"},
            ],
            "postSetupAudit": True,
            "headlineUpdates": [
                {"name": "grams updates total", "input": "#grams-input", "value": "250", "headline": "#hero-amount", "expectContains": "$5.08"}
            ],
        }
        rep_cost = studio.adjudicate.check_page(cost_page, mode="door-first", spec=cost_spec)
        self.assertTrue(rep_cost["passed"], rep_cost["failures"])

        prints_spec = {
            "mode": "working-tool",
            "headlineUpdates": [
                {"name": "qty updates quote total", "input": '[data-val="qty"]', "value": "5", "headline": "#total"}
            ],
            "privateCostIsolation": [{
                "name": "private wage edit keeps buyer reply identical",
                "setup": [{"action": "fill", "selector": '[data-val="price"]', "value": "15"}],
                "privateInput": '[data-val="wage"]',
                "value": "42",
                "buyerCopy": "#message",
                "forbiddenSubstrings": ["42", "wage"],
            }],
            "savedQuoteImmutability": [{
                "name": "scope change leaves pinned earlier quote intact",
                "setup": [{"action": "fill", "selector": '[data-val="price"]', "value": "15"}],
                "saveAction": {"action": "click", "selector": "#pin"},
                "savedSelector": "#originalText",
                "mutate": [{"action": "fill", "selector": '[data-val="qty"]', "value": "6"}],
            }],
        }
        rep_prints = studio.adjudicate.check_page(prints_page, mode="working-tool", spec=prints_spec)
        self.assertTrue(rep_prints["passed"], rep_prints["failures"])


if __name__ == "__main__":
    main()
