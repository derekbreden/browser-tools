"""Normalize a US, English, Google-only Keyword Stats export. No account data is retained."""
import argparse
import csv
from datetime import date
import io
import json
from pathlib import Path
import re

from build import BANDS, HOME, require

# The account used for the December field research exported buckets as numeric placeholders.
# Only opt into this mapping after comparing the sheet with the visible Planner UI.
PLACEHOLDERS = dict(zip(["0", "50", "500", "5000", "50000", "500000", "5000000"], BANDS[:7]))


def read_report(data, placeholders=False):
    text = data.decode("utf-16" if data.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig")
    lines = text.splitlines(keepends=True)
    header = next((i for i,line in enumerate(lines) if "Keyword" in line and "Avg. monthly searches" in line), None)
    require(header is not None, "Expected an English Keyword Stats export, not a forecast.")
    reader = csv.DictReader(io.StringIO("".join(lines[header:])), delimiter="\t" if "\t" in lines[header] else ",")
    found = {}
    for row in reader:
        q = " ".join(row["Keyword"].split()).lower()
        value = row["Avg. monthly searches"].strip().upper().replace(" ", "").replace("-", "–")
        if not value or value in ("–", "—"):
            value = "Unreported"
        if placeholders:
            value = PLACEHOLDERS.get(value, value)
        require(value in BANDS, f"Unrecognized volume {value!r} for {q!r}. Confirm the report format.")
        require(q and (q not in found or found[q] == value), f"Blank keyword or conflicting ranges for {q}")
        found[q] = value
    require(found, "No usable rows")
    return found


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("csv", type=Path)
    cli.add_argument("--date", type=date.fromisoformat, required=True, help="Collection date, YYYY-MM-DD")
    cli.add_argument("--name", required=True, help="Unique lowercase slug, e.g. club-events")
    cli.add_argument("--group", required=True, help="What produced this set of keywords?")
    cli.add_argument("--period", required=True, help="Dates shown in Planner")
    cli.add_argument("--us-english-google", required=True, action="store_true",
                     help="Confirm the search used the same settings as the notebook's US bands")
    cli.add_argument("--bucket-codes", action="store_true", help="Only for verified bucket placeholders such as 50 for 10–100")
    cli.add_argument("--write", action="store_true", help="Save to searches/ instead of printing a sample")
    args = cli.parse_args()
    require(re.fullmatch("[a-z0-9-]+", args.name), "Expected a lowercase slug")
    key = f"{args.date}-{args.name}"
    found = read_report(args.csv.read_bytes(), args.bucket_codes)
    print(key, len(found), "unique phrases")
    for term, band in list(found.items())[:5]:
        print(term, band)
    if not args.write:
        return
    manifest = HOME / "searches" / "sets.json"
    metadata = json.loads(manifest.read_text())
    require(key not in metadata, "Duplicate sample")
    metadata[key] = dict(label=args.group, desc="New Keyword Planner export.", collected=str(args.date),
                         period=args.period, market="US · English · Google only")
    with (manifest.parent / (key+".csv")).open("x", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["Keyword", "Discovery groups", "US monthly search band"])
        w.writerows((q,args.group,band) for q,band in found.items())
    manifest.write_text(json.dumps(metadata, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")


if __name__ == "__main__":
    main()
