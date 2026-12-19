"""Prepare offline design rounds from saved checkpoints and family-owned studies."""
import argparse
import csv
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

if __package__:
    from . import adjudicate, intake, serp
else:
    import adjudicate
    import intake
    import serp

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def load(path):
    return json.loads(path.read_text())


def packs(working=False):
    for ref in load(HERE / "catalog.json"):
        repo = (ROOT / ref["repo"]).resolve()
        def read(relative):
            if ref.get("revision") and not working:
                saved = ref["revision"] + ":" + str(relative)
                return json.loads(subprocess.check_output(["git", "-C", repo, "show", saved]))
            return load(repo / relative)
        pack = read(ref["file"])
        for family in pack.get("families", [pack]):
            if name := family.get("theme"):
                path = Path(ref["file"]).parent / name
                plan = read(path)
                plan["terms"] = read(path.parent / plan["terms"])
                if isinstance(plan.get("sources"), str):
                    plan["sources_data"] = read(path.parent / plan["sources"])
                family["theme"] = plan
            if serp_file := family.get("serps"):
                family["serps"] = read(Path(ref["file"]).parent / serp_file)
        yield repo, pack


def extract(repo, target, rev, paths):
    if not re.fullmatch("[0-9a-f]{40}", rev):
        raise ValueError(f"Use a full saved commit for {repo.name}")
    data = subprocess.check_output(["git", "-C", repo, "archive", rev, "--", *paths])
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        tar.extractall(target, filter="data")


def local_assets(root):
    """The pricing host normally serves /job from live/job.html."""
    live = root / "live"
    for doc in live.glob("*.html"):
        def local(match):
            link = match[2] or "index"
            if (live / (link + ".html")).is_file():
                link += ".html"
            return match[1] + link + '"'
        html = re.sub(r'((?:href|src)=")/([^/"][^"]*|)"', local, doc.read_text())
        doc.write_text(html)
    for css in live.glob("*/*.css"):
        css.write_text(css.read_text().replace("url(/", "url(../"))
    # A replay drives the actual controls in a disposable page. The normal page keeps its own saves.
    if (root / "research/bake-sale/replay.js").exists():
        html = (live / "brownies.html").read_text()
        hook = '<script src="../research/bake-sale/replay.js"></script>'
        (live / "trial.html").write_text(html.replace('</head>', hook + '</head>'))

def archive_rows(base, family):
    name, key = family["archive"], family["id"]
    read = """global.window={};require('./searches.js');require('./ads.js')
    const k=process.argv[1];console.log(JSON.stringify([window[k+'Searches'],window[k+'Ads']]))"""
    terms, ads = json.loads(subprocess.check_output(["node", "-e", read, name], cwd=base / "research" / key))
    if terms.keys() != ads.keys():
        raise ValueError(f"Ad and search inventory differ for {key}")
    for route, (title, body, display, challenge) in ads.items():
        job = route.split('-')[0]
        yield dict(id=route, words=terms[route], kind="search", ad=[title,body,display], challenge=challenge,
                   page=f"research/{key}/index.html#{route}", evidence=f"research/{key}/review.html#{job}", job=job)


def pricing_rows(base, family):
    with (base / "research/atlas/labels.tsv").open() as f:
        terms = {word for row in csv.DictReader(f, delimiter="\t") for word in row["wordings"].split("|")}
    for key, title, body, question in family["entries"]:
        suffix = key.replace("-", " ")
        if suffix not in terms:
            raise ValueError(f"Missing pricing phrase: {suffix}")
        yield dict(id=key, words="how much should i charge for " + suffix, kind="search",
                   ad=[title, body, key], challenge=question, page=f"live/{key}.html",
                   evidence=f"research/review/index.html#{key}")


def families(base, pack):
    prefix = pack["id"]
    for f in pack.get("families", [pack]):
        rows = [dict(row) for row in f.get("arrivals", [])]
        if "archive" in f:
            rows = [*archive_rows(base, f), *rows]
        if "entries" in f and prefix == "pricing":
            rows.extend(pricing_rows(base, f))
        def url(path, route=""):
            path = path.replace("{id}", route)
            target = (base / re.split("[?#]", path)[0]).resolve()
            if not target.is_relative_to(base.resolve()) or not target.is_file():
                raise ValueError(f"Missing or external file: {path}")
            return prefix + "/" + path

        for row in rows:
            if row["kind"] == "search":
                if not (f.get("brand") and f.get("host") and len(row.get("ad", [])) == 3
                        and all(isinstance(v, str) and v.strip() for v in row["ad"])):
                    raise ValueError(f"Missing ad for {row['id']}")
            elif not all(row.get(field) for field in ("context", "action", "label")):
                raise ValueError(f"Missing situation, action or evidence label for {row['id']}")
            trial = f.get("experiments", {}).get(row.get("job", row["id"]))
            def route_url(path):
                return url(path, row["id"])
            row["page"], row["evidence"] = route_url(row["page"]), route_url(row["evidence"])
            row["views"] = {row.get("state","Checkpoint"):row["page"]}
            if trial:
                row["trial"] = {**trial,"evidence":route_url(trial["evidence"])}
                row["views"].update({label:route_url(path) for label,path in row["trial"].pop("views").items()})
            if row["kind"] == "search":
                entry = (trial or {}).get("entry", next(iter(row["views"])))
                row["entry"] = list(row["views"]).index(entry)
            row["related"] = {name:route_url(path) for name,path in f.get("related", {}).get(row["id"], {}).items()}
            row["replays"] = []
            replays = f.get("replays", {})
            for title, hint, routes in replays.get(row["id"], replays.get(row.get("job"), [])):
                targets = []
                for name, original in row["views"].items():
                    route = routes.get(name) or routes.get("*")
                    if not route:
                        raise ValueError(f"No matching replay for {name} in {title}")
                    targets.append(original + route if route.startswith(("?", "#")) else route_url(route))
                row["replays"].append([title, hint, targets])
        if not rows or len({row["id"] for row in rows}) != len(rows):
            raise ValueError(f"Check routes in {f['id']}")
        yield dict(id=f["id"], title=f["title"], rows=rows, source=url(f["source"]), first=f.get("first"),
                   brand=f.get("brand"),host=f.get("host"),checkpoint=pack["checkpoint"],revision=pack.get("revision",pack["checkpoint"]))


def connect(routes, pair):
    study, directions = pair["study"], pair["directions"]
    if Path(study).name != study or not (HERE / "web" / study).is_file():
        raise ValueError(f"Missing study: {study}")
    if len(directions) != 2 or not all(key in routes and routes[key].get("visits") and
                                       text.strip() for key, text in directions.items()):
        raise ValueError("A connection needs two searches and a reason to travel each way")
    for key, carry in directions.items():
        other, = directions.keys() - {key}
        destination = routes[other]
        routes[key].setdefault("connections", []).append(dict(
            key=other, words=destination["words"], carry=carry, study=study,
            visit=destination["visits"][destination["entry"]]))


def build(out, working=False):
    groups = []
    for repo, pack in packs(working):
        base = out / pack["id"]
        extract(repo, base, pack["checkpoint"], pack["paths"])
        if working:
            for item in pack.get("studies", []):
                if (repo / item).is_dir():
                    shutil.copytree(repo / item, base / item, ignore=shutil.ignore_patterns("__pycache__"))
                else:
                    (base / item).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(repo / item, base / item)
        elif pack.get("studies"):
            extract(repo, base, pack["revision"], pack["studies"])
        for target, src in pack.get("copies", {}).items():
            dest = base / target
            if dest.exists() or not dest.resolve().is_relative_to(base.resolve()):
                raise ValueError(f"Keep the checkpoint intact: {target}")
            dest.parent.mkdir(parents=True, exist_ok=True)
            revision = pack["revision"]
            read_working = working and isinstance(src, dict) and src.get("working")
            if isinstance(src, dict):
                revision, src = src["revision"], src["path"]
            content = (repo / src).read_bytes() if read_working else subprocess.check_output(
                ["git", "-C", repo, "show", revision + ":" + src])
            dest.write_bytes(content)
        if pack.get("host") == "howmuchshouldichargefor.com":
            local_assets(base)
            if pack.get("compare_live"):
                comparison = base / "revised"
                if working:
                    shutil.copytree(repo / "live", comparison / "live")
                else:
                    extract(repo, comparison, pack["revision"], ["live"])
                local_assets(comparison)
        for f, group in zip(pack.get("families", [pack]), families(base, pack), strict=True):
            if plan := f.get("theme"):
                intake.attach(group, plan, intake.observations(out, plan))
            for row in group["rows"]:
                if row["kind"] == "search":
                    intake.entrances(out, group, row)
                    if serp_entry := (f.get("serps") or {}).get(row["id"]):
                        capture = serp_entry["capture"] if "capture" in serp_entry else serp_entry
                        serp.entrances(out, group, row, capture)
                        if visits := serp_entry.get("visits"):
                            normalized = []
                            for v in visits:
                                stage, summary = serp.earliest_stop(v)
                                normalized.append({**v, "earliestStop": v.get("earliestStop") or {"stage": stage, "summary": summary}})
                            row["blindVisits"] = normalized
                    row["revisions"] = []
                    for i, view in enumerate(row["views"].values()):
                        path = re.split(r"[?#]", view[len(pack["id"])+1:])[0]
                        copy = pack.get("copies", {}).get(path)
                        version = pack["checkpoint"] if not i else group["revision"]
                        if isinstance(copy,dict):
                            version = copy["revision"]
                        provisional = working and i and (copy is None or (isinstance(copy, dict) and copy.get("working")))
                        row["revisions"].append("working" if provisional else version)
            groups.append(group)
    if len({f["id"] for f in groups}) != len(groups):
        raise ValueError("Family ids must be unique across projects")
    lessons = load(HERE / "lessons.json")
    routes = {f["id"]+"/"+r["id"]:r for f in groups for r in f["rows"]}
    notebook = None
    for lesson in lessons:
        for key, *_ in lesson["cases"]:
            if key not in routes:
                raise ValueError(f"Unknown case: {key}")
        for key, target in lesson.get("try", {}).items():
            mode, index = target.split("/")
            row = routes[key]
            sizes = {"page":len(row["views"]), "compare":len(row["replays"])+1}
            if mode not in sizes or not 0 <= int(index) < sizes[mode]:
                raise ValueError(f"Missing example for {key}: {target}")
        if connection := lesson.get("connection"):
            connect(routes, connection)
        if lead := lesson.get("discovery"):
            lead["source"] = "browser/research/index.html#job/" + lead["job"]
            if notebook is None:
                notebook = (out / "browser/research/index.html").read_text()
            if f'"{lead["job"]}"' not in notebook:
                raise ValueError(f"Missing notebook case {lead['job']}")
    shutil.copytree(HERE / "web", out, dirs_exist_ok=True)
    method = []
    for section in (HERE / "search.md").read_text().split("\n## ")[1:]:
        title, body = section.strip().split("\n", 1)
        owner, do, decide = body.split("\n\n")
        method.append([title, owner, do, decide])
    data = dict(families=groups, lessons=lessons, method=method)
    (out / "round.js").write_text("const round = " + json.dumps(data,ensure_ascii=False,indent=2) + ";\n")
    return data


def start(key, dest):
    sys.path.insert(0, str(ROOT / "research"))
    try:
        from build import read_jobs
    finally:
        sys.path.pop(0)
    jobs, _ = read_jobs()
    case = next((record for record in jobs if record["id"] == key), None)
    if case is None:
        raise SystemExit("Choose an existing case id in the research notebook.")
    dest.mkdir(parents=True, exist_ok=False)
    def save(filename, value):
        (dest / filename).write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n")
    save("evidence.json", case)
    check = case.get("check", {})
    save("arrival.json", dict(id=key, discovery=key, kind="field", words=case["title"],
                               context=case["who"], action="Try the example",
                               label="Proposed situation from the notebook", state="Working example",
                               page="index.html", evidence="evidence.json", challenge=check.get("next") or case["test"]))
    brief = ["# "+case["title"], "", "Research · "+case.get("round", "notebook")+" · "+case["state"], ""]
    for field in ("who","finding","signal","input","output","rival","bet","test","again","interpretation"):
        if case.get(field):
            brief.extend([case[field],""])
    if check:
        brief.extend([check["kind"], "", check["trial"], "", check["next"], ""])
    for name, link in case["sources"]:
        brief.append(f"- [{name}]({link})")
    brief.append("")
    brief += ["## Commission", "", "Confirm the current decision and later updates in the notebook. Try the strongest existing route and the ordinary workaround on the same case. Which one would you keep?",
              "", "Choose the entry from the evidence. Keep any suggested wording out of the ad until it actually fits. Preserve an unbriefed visit and an unfamiliar case.",
              "", "## Questions from other jobs", ""]
    for item in load(HERE / "lessons.json"):
        brief.append("- "+item["question"]+" "+item["limit"])
        if item.get("discovery", {}).get("job") == key:
            brief.append("  - Follow-up from design review · "+item["discovery"]["task"])
    brief.extend(["","Record the choice, the next occasion, what would reverse it and one change to test elsewhere. Keep this evidence away from independent first readers."])
    (dest / "brief.md").write_text("\n".join(brief)+"\n")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    commands = p.add_subparsers(dest="action",required=True)
    export = commands.add_parser("build", help="Create a portable review directory")
    export.add_argument("out",type=Path,nargs="?")
    export.add_argument("--working",action="store_true",help="Use in-progress study folders alongside frozen checkpoints")
    seed = commands.add_parser("start",help="Start a family from a recorded discovery")
    seed.add_argument("case")
    seed.add_argument("out",type=Path)
    reset = commands.add_parser("fresh",help="Extract an independent copy of a checkpoint without any later studies")
    reset.add_argument("pack")
    reset.add_argument("out",type=Path)
    research = commands.add_parser("research", help="Pull exact phrases and provenance from the indexed notebook")
    research.add_argument("pattern")
    research.add_argument("out",type=Path)
    report = commands.add_parser("report",help="Review every search disposition in a built directory")
    report.add_argument("out",type=Path)
    serp_cmd = commands.add_parser("serp", help="Competing-SERP capture, offer checks and blind-visitor replay")
    serp_cmd.add_argument("args", nargs=argparse.REMAINDER)
    adj_cmd = commands.add_parser("adjudicate", help="Multi-judge agreement, seeded flaws, wrench post-mortems and 6-source intake")
    adj_cmd.add_argument("args", nargs=argparse.REMAINDER)
    args = p.parse_args()
    if args.action == "serp":
        serp.main(args.args)
    elif args.action == "adjudicate":
        adjudicate.main(args.args)
    elif args.action == "research":
        count = intake.seed(args.pattern, args.out)
        print(count, "distinct phrases in", args.out)
    elif args.action == "report":
        data = (args.out / "round.js").read_text()
        intake.report(json.loads(data.removeprefix("const round = ").strip().removesuffix(";"))["families"])
    elif args.action == "start":
        start(args.case,args.out)
        print(args.out / "brief.md")
    elif args.action == "fresh":
        for repo,pack in packs():
            if pack["id"] == args.pack:
                args.out.mkdir(parents=True, exist_ok=False)
                extract(repo,args.out,pack["checkpoint"],pack["paths"])
                print(args.out.resolve())
                return
        p.error("Unknown checkpoint")
    else:
        out = args.out or Path(tempfile.mkdtemp(prefix="family-review-")) / "studio"
        out.mkdir(parents=True,exist_ok=False)
        build(out,args.working)
        print((out / "index.html").resolve().as_uri())


if __name__ == "__main__":
    main()
