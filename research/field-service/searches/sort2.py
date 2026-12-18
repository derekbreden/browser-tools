import json,re,sys,collections
raw=json.load(open(sys.argv[1]))
TRADE=r"\b(lawns?|mow\w*|yard work|yards?|grass|landscap\w*|pressure wash\w*|power wash\w*|soft wash\w*|house ?clean\w*|clean(ing)? (business|clients?|service|company|jobs?|houses?|a house|homes?|offices?|airbnbs?|commercial|residential|rentals?|move.out)|maids?|janitorial|commercial cleaning|residential cleaning|gutters?|snow (removal|plow\w*)|plow\w*|snow shovel\w*|handyman|handymen|detailing|detailer|window clean\w*|windows washing|painters?|paint(ing)? (a |an |the )?(house|room|garage|interior|exterior|job|business|bedroom|fence|deck|kitchen|cabinets)|junk removal|hauling|tree (service|removal|trimming)|fence|decks?|roof\w*|drywall|plumb\w*|electricians?|hvac|carpet clean\w*|mulch|hedges?|leaf|leaves|acres?|sq ft|square feet|zero turn|trimming|edging|weed\w*|aeration|fertiliz\w*|pool cleaning|pest control|concrete|driveways?|siding)\b"
BIZ=r"(accept\w* payments?|receive payments?|collect\w* payments?|raise (your |my )?prices|increase (your |my )?prices|price increase|prices for services|charge customers)|\b(customers?|clients?|contractors?|subcontract\w*|job|jobs|business(es)?|llc|self.employed|1099|side hustle|invoices?|crew|employees?|helpers?)\b"
EXCL=r"farming simulator|gta|business class|qatar|qantas|seats|snowflake|databricks|customer (service|care|id|number|support|segment)|job (interview|search|offer|application)|interview|roblox|minecraft|sims|pokemon|rdr2|skyrim|\bsap\b|kyc|zomato|airtel|zerodha|recipe|steak|resignation|cit(e|ation)|\bapa\b|\bmla\b|turo|uber|doordash|tiktok|instagram|youtube|fiverr|upwork|nespresso|breville|oven|ring size|bra size|dog|cat |teeth|car loan|home loan|mortgage|rental property|rent my|amazon|shopify|etsy|ebay|vinted|auction|ipo|flights?|airline|graphic design|web design|marketing|photograph|tutor|makeup|coach|wealth|real estate|logistics|export|b2b|software development|apology|weather|sbi|gst|fafsa|social security"
STEPS=[
("do the work", r"^(how\.? ?long|how many)"),
("quote", r"^how to (bid|quote|estimate)"),
("quote", r"(price is too high|too expensive|asks? for a (breakdown|discount)|think about it|complain\w* about (the )?price|fixating on price|not interested)"),
("get paid", r"(won t pay|get paid|collect\w*|won'?t pay|not pay|didn'?t pay|doesn'?t pay|refus\w* to pay|payments?|\bpaid\b|deposit|late fee|small claims|\blien\b|owes?\b|overdue|venmo|zelle|cash app|credit card)"),
("invoice", r"\b(invoic\w*|bill(ing)?|receipt)\b"),
("keep the customer", r"(what to say (when|to) a (client|customer)|churn|\b(keep|retain\w*|retention|repeat|recurring|renew\w*|reviews?|referr\w*|loyal\w*|thank\w*|follow up|upsell|raise (my |your |the )?prices?|price increase|increase (my |your )?prices|raising|complain\w*|unhappy|dissatisfied|rude|fire a|cancel\w*|tell a (customer|client)|let go)\b)"),
("asked for a price", r"((more|new|find|gain|attract|get|first)\b.*\b(customers|clients|jobs|accounts))|\b(potential customers?|advertis\w*|market\w*|flyers?|door ?to ?door|facebook|nextdoor|craigslist|leads?|word of mouth)\b"),
("run the business", r"\b(licen[cs]\w*|insurance|insured|llc|tax\w*|write off|deduct\w*|1099|permits?|bond(ed)?|ein|regist\w*|business plan|start\w*|set ?up|grow\w*|successful|website|cost to start|worth it|profitable|make money|how much money|hire|hiring|employees?|helpers?|equipment|truck|trailer|name|legal|contracts?|subcontract\w*|accounting|bookkeeping)\b"),
("schedule", r"\b(schedul\w*|routes?|calendar|booking|appointments?|how often|frequency|weekly|biweekly|plan a)\b"),
("do the work", r"^(how long|how many)"),
("look or measure", r"\b(measur\w*|square (feet|footage)|sq ?ft|size|walk ?through|inspect\w*|assess\w*)\b"),
("quote", r"\b(quot\w*|bid\w*|estimat\w*|pric\w*|charge|cost|per hour|hourly|rates?)\b"),
("do the work", r"\b(mow\w*|clean\w*|wash\w*|paint\w*|cut\w*|trim\w*|edg\w*|blow\w*|plow\w*|shovel\w*|detail\w*|install\w*|remov\w*|fix\w*|repair\w*|use)\b"),
]
TOOL=r"\b(calculators?|software|apps?|templates?|spreadsheets?|excel|forms?|tools?|programs?|generators?|pdf|crm|quickbooks|jobber|housecall|square(?! (feet|foot|footage))|sage|netsuite|tally|zoho|cash app|venmo|zelle|paypal|apple pay|google maps|waze)\b"
NARROW=r"\b(calculators?|software|apps?|templates?|spreadsheets?|generators?|crm)\b"
seen={}
for seed,lst in raw["items"].items():
  for q in lst:
    if q not in seen: seen[q]=seed.strip()
rows=[]
for q,seed in seen.items():
  if re.search(EXCL,q): tier="off-topic"
  elif re.search(TRADE,q): tier="trade"
  elif re.search(BIZ,q): tier="business"
  else: tier="off-topic"
  step=None
  if tier!="off-topic":
    step="other"
    for name,rx in STEPS:
      if re.search(rx,q): step=name; break
  rows.append({"search":q,"seed":seed,"tier":tier,"step":step,"names_tool":bool(re.search(TOOL,q)),"names_calc_software_app_template":bool(re.search(NARROW,q))})
json.dump(rows,open(sys.argv[2],"w"),indent=0)
print(len(rows),collections.Counter(r["tier"] for r in rows))
for t in ["trade","business"]:
  print(t,collections.Counter(r["step"] for r in rows if r["tier"]==t).most_common())
rel=[r for r in rows if r["tier"]!="off-topic"]
print("narrow",sum(r["names_calc_software_app_template"] for r in rel),sum(r["names_calc_software_app_template"] for r in rows));print("tool among relevant",sum(r["names_tool"] for r in rel),"of",len(rel),"| tool among all",sum(r["names_tool"] for r in rows))
