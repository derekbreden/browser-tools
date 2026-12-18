import json,re,sys,collections
raw=json.load(open(sys.argv[1]))
# step rules: checked in order on the full search text
R=[
("get paid", r"\b(get paid|collect|won'?t pay|not pay|didn'?t pay|doesn'?t pay|refuse[sd]? to pay|payment|paid|deposit|late fee|small claims|lien|venmo|zelle|cash app|check|overdue|owe)\b"),
("invoice", r"\b(invoice|bill(ing)?|receipt)\b"),
("run the business", r"\b(license|licen[cs]ed?|insurance|insured|llc|tax|taxes|write off|deduct|1099|permit|bond(ed)?|ein|register|business plan|start(ing)?|set up|setup|grow|successful|website|cost to start|worth it|profitable|make money|how much money|hire|employee|equipment|truck|trailer|mower to buy|name|legal|contract)\b"),
("keep the customer", r"(what to say when a (client|customer)|churn)|\b(keep|retain|repeat|recurring|renew|review|referr|loyal|thank|follow up|upsell|raise (my |your )?prices?|price increase|increase prices|raising|complain|unhappy|fire a|lose|cancel|tell a customer|say when a customer|say to a customer)\b"),
("asked for a price", r"((more|new|find|gain|attract|get)\b.*\b(customers|clients))|\b(potential customer|get (more )?(customers|clients|jobs|leads)|find (customers|clients|jobs)|advertis|market|flyer|door ?to ?door|facebook|nextdoor|craigslist|leads?|customers? for|clients? for|new customers|first customer)\b"),
("schedule", r"\b(schedul|route|calendar|book(ing)?|appointment|how often|frequency|weekly|biweekly|plan a)\b"),
("look or measure", r"\b(measure|measuring|square (feet|footage)|sq ?ft|size|acre|linear|walkthrough|walk ?through|inspect|assess)\b"),
("quote", r"\b(quote|bid|estimate|price|pricing|charge|cost|per hour|hourly|rate)\b"),
("do the work", r"\b(how long|how many|mow|clean|wash|paint|cut|trim|edge|blow|plow|shovel|detail|install|remove|fix|repair)\b"),
]
TOOL=r"\b(calculator|software|app|apps|template|spreadsheet|excel|form|tool|program|quickbooks|jobber|housecall|square|generator|pdf|online)\b"
seen={}
for seed,lst in raw["items"].items():
  for q in lst:
    if q not in seen: seen[q]=seed
TRADE=r"\b(lawn|lawns|yard|yards|grass|mow|mowing|mower|landscap\w*|pressure wash\w*|power wash\w*|soft wash\w*|clean(ing|er|ers)?|maid|janitorial|gutter\w*|snow|plow\w*|shovel\w*|handyman|detail\w*|window\w*|paint(ing|er)?|roof\w*|fence|deck|driveway|concrete|tree|trim\w*|hedge|mulch|leaf|leaves|junk|hauling|moving|pool|carpet|tile|drywall|plumb\w*|electric\w*|hvac|pest|siding|house|houses|home|homes|airbnb|commercial|residential|office|customer\w*|client\w*|contractor\w*|job|jobs|business|llc|self.employed|side hustle|bid|quote|estimate|invoice|deposit|route|crew|helper|subcontract\w*|1099|truck|trailer)\b"
rows=[]
for q,seed in seen.items():
  if not re.search(TRADE,q) or re.search(r"customer (service|care|id|number|support)|roblox|minecraft|\bsap\b|kyc|zomato|airtel|recipe|steak|chicken|resignation|citation|cite|apa|mla|turo|uber|doordash|tiktok|instagram|youtube",q):
    rows.append({"search":q,"seed":seed.strip(),"step":"off-topic","names_tool":bool(re.search(TOOL,q))}); continue
  step="other"
  for name,rx in R:
    if re.search(rx,q): step=name; break
  rows.append({"search":q,"seed":seed.strip(),"step":step,"names_tool":bool(re.search(TOOL,q))})
json.dump(rows,open(sys.argv[2],"w"),indent=0)
c=collections.Counter(r["step"] for r in rows)
print(len(rows),c.most_common(),"tool",sum(r["names_tool"] for r in rows))
