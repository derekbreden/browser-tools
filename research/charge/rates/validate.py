import json, sys, re
g = sys.argv[1]
p = f"/private/tmp/claude-501/s/837898842303/scratchpad/rates/out/rates-{g}.json"
d = json.load(open(p))
errs = []
ST = set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split())
BAD = ("thumbtack", "yelp.", "bark.com", "snappr", "shoott", "gigsalad", "facebook.", "instagram.", "angi.", "homeguide", "fash.com", "peerspace", "wedding" "wire")
seen = set()
for i, r in enumerate(d.get("records", [])):
    w = f"record {i} ({r.get('url','?')[:50]})"
    if r.get("state") not in ST: errs.append(f"{w}: state")
    if not isinstance(r.get("city"), str) or not r["city"]: errs.append(f"{w}: city")
    if not isinstance(r.get("metro"), bool): errs.append(f"{w}: metro must be true or false")
    u = r.get("url", "")
    if not re.match(r"https?://", u): errs.append(f"{w}: url")
    host = re.sub(r"^https?://(www\.)?", "", u).split("/")[0].lower()
    if any(b in host for b in BAD): errs.append(f"{w}: not the photographer's own site")
    if host in seen: errs.append(f"{w}: same site twice")
    seen.add(host)
    if r.get("read") != "2026-12-17": errs.append(f"{w}: read date")
    if not isinstance(r.get("price"), (int, float)) or not 20 <= r["price"] <= 5000: errs.append(f"{w}: price")
    if r.get("price_is") not in ("fixed", "starting_at", "range"): errs.append(f"{w}: price_is")
    if r.get("price_is") == "range" and not isinstance(r.get("price_high"), (int, float)): errs.append(f"{w}: price_high")
    for k in ("minutes", "images"):
        if r.get(k) is not None and not isinstance(r[k], (int, float)): errs.append(f"{w}: {k} must be a number or null")
    if r.get("digital_included") not in (True, False, None): errs.append(f"{w}: digital_included")
    if r.get("model") not in ("all_in", "session_fee_plus_products", "unknown"): errs.append(f"{w}: model")
    m = r.get("mini")
    if m is not None and (not isinstance(m, dict) or not isinstance(m.get("price"), (int, float))): errs.append(f"{w}: mini")
    if len(str(r.get("note", "")).split()) > 24: errs.append(f"{w}: note too long")
for s in d.get("states", {}):
    if s not in ST: errs.append(f"states: {s}")
print("\n".join(errs) if errs else f"OK {len(d.get('records', []))} records, {len(d.get('states', {}))} states")
