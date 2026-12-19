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
        for name, minimum in {"curtains": 20, "dinner": 9, "pricing": 10, "coaching": 1, "print": 3}.items():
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


if __name__ == "__main__":
    main()
