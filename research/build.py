"""Build a self-contained research notebook from sourced records, suggestions and Planner samples."""
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
from itertools import chain
import base64
import csv
import datetime
import io
import json
import re
import sys
import zipfile

from certificates import certificates
from examples import examples
from suggestions import add_collections

HOME = Path(__file__).resolve().parent
LANES = {
    "tutorial": "Tutorials",
    "complaint": "Complaints",
    "destination": "Import rules",
    "spreadsheet": "Homemade sheets",
    "classic": "Lost workflows",
    "calculate": "What if?",
}
STATES = {"try": "Try next", "look": "Investigate", "served": "Strong alternative", "built": "In development"}
BANDS = ["0–10", "10–100", "100–1K", "1K–10K", "10K–100K", "100K–1M", "1M–10M", "Unreported", "No separate row"]
REQUIRED = "id lane title who input output signal rival bet test again query state cost".split()
FOCUS = ["check-certificates", "shirt-tally", "my-maps-shared-pins", "thread-pairs",
         "zoom-vocabulary", "measurement-comments", "pack-mix", "printify-order-groups",
         "six-up-event-badges", "youtube-chapters-cuts"]


def require(test, msg):
    if not test:
        raise ValueError(msg)


def check_job(entry, path):
    for k in REQUIRED:
        require(isinstance(entry.get(k), str) and entry[k].strip(), f"{path.name} missing {k}")
    key = entry["id"]
    require(re.fullmatch("[a-z0-9-]+", key), f"Invalid id {key}")
    require(entry["state"] in STATES and entry["lane"] in LANES, f"Bad category for {key}")
    require(entry.get("sources"), f"Missing evidence for {key}")
    for name, link in entry["sources"]:
        url = urlsplit(link)
        require(name and url.scheme == "https" and url.hostname and not url.username, f"Bad source for {key}")
    if "check" in entry:
        require(all(entry["check"].get(k) for k in ("kind","trial","next")), f"Incomplete trial for {key}")


def read_jobs():
    jobs = {}
    for path in sorted((HOME / "evidence").glob("*.json")):
        for entry in json.loads(path.read_text(encoding="utf-8")):
            check_job(entry, path)
            require(entry["id"] not in jobs, f"Duplicate id {entry['id']}")
            jobs[entry["id"]] = entry
    for key, details in json.loads((HOME / "observations.json").read_text()).items():
        require(set(details) <= {"phrases", "interpretation", "check"}, "Unknown observation fields")
        jobs[key].update(details)

    rounds = []
    for path in sorted((HOME / "rounds").glob("*.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        at = datetime.datetime.fromisoformat(record["at"])
        require(at.tzinfo and path.stem == at.strftime("%Y-%m-%d-%H%M"), f"Check date in {path.name}")
        findings = []
        new = ((False, j) for j in record.get("jobs", []))
        revisits = ((True, j) for j in record.get("revisits", []))
        for revisit, entry in chain(new, revisits):
            key = entry["id"]
            require(entry.get("finding") and not any(f["id"] == key for f in findings),
                    f"Missing or repeated finding for {key}")
            if revisit:
                require(key in jobs and entry.get("sources"), f"Missing prior case or new source for {key}")
                old = jobs[key]
                entry = {**old, **entry, "sources": old["sources"] + [s for s in entry["sources"] if s not in old["sources"]],
                         "phrases": list(dict.fromkeys(old.get("phrases", []) + entry.get("phrases", [])))}
                entry["searchesTried"] = list(dict.fromkeys(old.get("searchesTried", []) + entry.get("searchesTried", [])))
            else:
                require(key not in jobs, f"Duplicate case {key}")
            check_job(entry, path)
            entry["round"] = path.stem
            jobs[key] = entry
            findings.append({k: entry[k] for k in ("id", "finding", "state")})
        study = record.get("study")
        require(findings or record.get("passes") or study, f"Empty round {path.stem}")
        for skipped in record.get("passes", []):
            require(skipped.get("phrase") and skipped.get("reason"), f"Incomplete pass in {path.stem}")
        findings.sort(key=lambda f: list(STATES).index(f["state"]))
        rounds.append(dict(id=path.stem, at=record["at"], title=record["title"], lesson=record["lesson"],
                           findings=findings, passes=record.get("passes", []), study=study))

    return sorted(jobs.values(), key=lambda j: (FOCUS.index(j["id"]) if j["id"] in FOCUS else 99,
                  list(STATES).index(j["state"]), j["title"])), rounds[::-1]


def keyword_table():
    rows = []
    meta = json.loads((HOME / "searches" / "sets.json").read_text())
    for key, info in meta.items():
        datetime.date.fromisoformat(info["collected"])
        path = HOME / "searches" / (key + ".csv")
        seen = set()
        with path.open(encoding="utf-8-sig", newline="") as source:
            for row in csv.DictReader(source):
                phrase = " ".join(row["Keyword"].lower().split())
                band = row["US monthly search band"]
                require(phrase and phrase not in seen and band in BANDS, f"Check {key}, {phrase!r}, {band}")
                seen.add(phrase)
                rows.append([phrase, row["Discovery groups"], band, key])
    return rows, meta


def fixture_data(jobs):
    packs = examples()
    packs["check-certificates"] = certificates()
    packs["shirt-tally"] += [
        ["minimal.csv", "Shirt Size,Quantity\nAdult M,3\nYouth M,1\nAdult M,2\n"],
        ["missing.csv", "Shirt Size,Quantity\nAdult M,3\nYouth M,1\nAdult M,2\nAdult M,\n"],
        ["expected-missing.txt", "Keep 6 confirmed and flag one unresolved quantity on record 4. Do not certify the total.\n"],
    ]
    packs["my-maps-shared-pins"] += [
        ["cities.csv","id,city,region,country,public_label,private_memo\n01,Springfield,IL,US,Art,do not publish\n02,Springfield,MA,US,History,do not publish\n03,Springfield,IL,US,Music,do not publish\n04,Springfield,,US,Science,do not publish\n"],
        ["expected-cities.txt","Two known cities. Group Art and Music in IL. Keep History in MA. Hold the ambiguous fourth row. Never include private_memo.\n"],
    ]
    for job in jobs:
        files = job.pop("files", [])
        if files:
            names = [name for name, text in files]
            require(len(set(names)) == len(names) and all(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", n)
                    for n in names), f"Check filenames for {job['id']}")
            packs[job["id"]] = files
    payload = {}
    for key, files in packs.items():
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as archive:
            for name, val in files:
                archive.writestr(zipfile.ZipInfo(name, (2026,12,17,0,0,0)), val, zipfile.ZIP_DEFLATED)
        payload[key] = {"files": [name for name, _ in files], "bytes": base64.b64encode(buf.getvalue()).decode()}
    return payload


def assemble():
    jobs, rounds = read_jobs()
    words, meta = keyword_table()
    questions = add_collections(words, meta)
    bank = {q for q, *_ in words}
    job_ids = {j["id"] for j in jobs}
    for report in rounds:
        study = report["study"]
        if study:
            strands = study["stages"] + study.get("directions", [])
            for title, phrases, detail in strands:
                require(title and detail and phrases and set(phrases) <= bank, f"Check wording in {title}")
            for title, ids in study.get("related", {}).items():
                require(title in {s[0] for s in strands} and set(ids) <= job_ids, f"Check links in {title}")
        for skipped in report["passes"]:
            require(skipped["phrase"] in bank, f"Unknown phrase in {report['id']}")
    for j in jobs:
        for q in j.get("phrases", []):
            require(q in bank, f"Unmatched search {q}")
    kits = fixture_data(jobs)
    require(set(kits) <= job_ids, "Orphan examples")
    inquiries = json.loads((HOME / "inquiries.json").read_text())
    require(set(inquiries) == set(LANES), "Expected one list per research approach")
    for key, group in inquiries.items():
        require(group, f"No inquiry for {key}")
        for title, phrase, question in group:
            require(title and question and (not phrase or phrase in bank), f"Review inquiry {title}")
    return dict(jobs=jobs, discoveries=rounds, words=words, sets=meta, lanes=LANES, states=STATES, kits=kits,
                bands=BANDS, inquiries=inquiries, **questions)


def build(dest):
    data = assemble()
    content = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    shell = (HOME / "notebook.html").read_text(encoding="utf8")
    require(shell.count("{{DATA}}") == 1, "Missing template marker")
    pictures = []
    for report in data["discoveries"]:
        if report["study"]:
            key = report["id"]
            source = (HOME / "pictures" / (key + ".js")).read_text(encoding="utf8")
            pictures.append(f"'{key}': function(root, save) {{\n{source}\n}}")
    script = (HOME / "book.js").read_text().replace("/* study pictures */", "const pictures = {\n" + ",\n".join(pictures) + "\n};")
    script = script.replace("/* album openings */", (HOME / "album" / "searches.js").read_text())
    script = script.replace("/* dinner openings */", (HOME / "dinner" / "searches.js").read_text())
    script = script.replace("/* curtain openings */", (HOME / "curtains" / "searches.js").read_text() + ";")
    page = shell.replace("{{STYLE}}", (HOME / "book.css").read_text()).replace("{{SCRIPT}}", script).replace("{{DATA}}", content)
    dest.write_text(page, encoding="utf8")
    print(dest, len(data["jobs"]), "jobs,", len({w[0] for w in data["words"]}), "distinct phrases")
    print(Counter(j["state"] for j in data["jobs"]))


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else HOME / "index.html")
