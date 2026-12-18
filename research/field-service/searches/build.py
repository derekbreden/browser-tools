import json,collections
R=json.load(open('rows.json')); raw=json.load(open('raw.json'))
rel=[r for r in R if r['tier']!='off-topic']
cnt=lambda st,t=None: sum(1 for r in rel if r['step']==st and (t is None or r['tier']==t))
S=[
("asked for a price","finding customers (the step before anyone asks for a price)",
 "How to get the first and then more customers, by trade and fast or free; lawn care and house cleaning lead; Airbnb and commercial cleaning appear; asks name Reddit and 'near me'.",
 ["how to get lawn care customers","how to get your first lawn care customers","how to get lawn care customers fast","how to get cleaning clients with no experience","how to get airbnb cleaning clients","how to find pressure washer customers","how to get commercial lawn care clients","how to get cleaning clients for free near me","how to get clients for gutter cleaning","what to say to a potential customer"],
 "situation and place: trade, area, budget, whether they have any customers yet"),
("look or measure","measure a property",
 "Very few. Measuring area for material (mulch, concrete, siding, roof, gutter guards). The size of a job shows up instead inside 'how long does it take' searches below.",
 ["how to measure for mulch","how to measure a yard of dirt","how to measure a acre","how to measure a roof for shingles","how to measure for gutter guards","how to measure for vinyl siding","how to estimate a paint job by square feet","how to measure for concrete","how to measure a yard of concrete","how to measure for roof heat cable"],
 "own numbers: the property's size; the method is general"),
("quote","quote, bid, estimate, handle price pushback",
 "How to quote or bid one named job (a yard, a gutter job, a house clean, a fence, a pressure wash), how to write it down, the hourly rate others charge, and what to say when the customer says the price is too high or wants a breakdown.",
 ["how to quote a yard for mowing","how to quote a gutter cleaning job","how to quote a house cleaning job","how to bid a pressure washing job","how to bid a mowing job","how to make an estimate for house cleaning","how to give an estimate for lawn care","how much to charge per hour for yard work","what to say when a customer says the price is too high","what to say when a customer asks for a breakdown"],
 "own numbers, place and situation: size, time, costs, local rates, the customer in front of them"),
("schedule","schedule and route",
 "Not found for trade work. 'how to schedule' returned texts, emails, DMV and doctor visits; 'how to plan a route for' returned running, cycling and Google Maps multi-stop routes. The only near miss: 'how to plan a driving route with multiple stops'.",
 ["how to plan a driving route with multiple stops","how to plan a route on google maps with multiple stops","how to plan a delivery route","how to schedule biweekly meeting in outlook","how to schedule bulk pickup","how to schedule journeyman electrician exam"],
 "own numbers and place: their stops and days (if the need exists; plain searches did not show it)"),
("do the work","time the job (how long it takes, how much one person can do)",
 "How long a job takes by size and equipment: an acre with a zero turn versus a push mower, a 1,500 or 2,000 sq ft house pressure washed, a house cleaned top to bottom, a room or exterior painted; how many yards one person can mow in a day. This is the input for a price, asked as a time question.",
 ["how long does it take to mow an acre with a zero turn","how long does it take to push mow a half acre","how long does it take to mow an acre with a 42 inch mower","how many yards can one person mow in a day","how long does it take to pressure wash a 2000 square foot house","how long does it take to pressure wash a driveway","how long does it take to clean a house professionally","how long does it take to clean a house top to bottom","how long does it take to paint a house by yourself","how long does it take to clean a gutter"],
 "own numbers: size, equipment, crew; homeowners doing it themselves ask the same words"),
("invoice","invoice or bill",
 "How to bill a customer, the first bill to a new client, bill for expenses, and how to do it inside QuickBooks, Sage or NetSuite. Only two name a trade.",
 ["how to invoice a customer","how to make a lawn care invoice","how to make a handyman invoice","how to bill a client for the first time","how to write an invoice for a customer","how to invoice a client for services","how do i invoice a customer for reimbursable expenses","how to bill a customer in quickbooks","how to make a bill for a customer","how to invoice a customer in quickbooks online"],
 "situation: what was done and what they already use; mostly general"),
("get paid","deposits, taking payment, chasing non-payment",
 "Asking for a deposit before a job, taking cards, Venmo, Zelle or Cash App, passing on card fees, and what to do or say when a customer will not pay.",
 ["how to ask for a deposit for a job","how to ask for a deposit on a quote","how to ask a customer for a deposit","what to do when a customer won't pay their bill","what happens if a customer refuses to pay","what to say to a customer who owes you money","how to ask a customer for payment","how to charge customers for credit card fees","how to accept payment from venmo","how to collect payment from customer"],
 "place (small-claims and lien rules differ) and situation (amount, how long overdue)"),
("keep the customer","keep, raise prices, reviews, hard conversations",
 "Keeping customers coming back, asking for a review, raising prices without losing people, and what to say when a customer is upset, cancels or leaves. Most are general retail and service, not trade.",
 ["how to keep customers coming back","how to keep a customer from leaving","how to raise your prices without losing customers","how to raise prices for services","how much to raise prices every year","how to ask a customer for a good review","what to say when a client cancels last minute","what to say when a customer leaves","how to tell a customer you don't want the job","what to say when a customer is upset"],
 "situation: their customers, their current prices"),
("run the business","start, LLC, tax, licence, insurance",
 "Starting a trade business by state and age (13, 14, 16), what it costs to start, whether it is worth it or profitable, whether an LLC is needed, what can be written off, licence and insurance. My seeds favoured this step (seven 'how to start a' openings).",
 ["how to start a lawn care business with no money","how to start a lawn care business at 16","how much does it cost to start a lawn care business","how to start a pressure washing business","is window cleaning profitable","do i need an llc to start a junk removal business","do i need a license to be a handyman","what can i write off as an independent contractor","how to do taxes for independent contractor","how to start a lawn care and snow removal business"],
 "place (state rules) and own numbers (startup costs, income)"),
]
steps=[]
for key,label,needs,ex,dep in S:
  steps.append({"step":key,"what_it_covers":label,"count_relevant":cnt(key),"count_trade_named":cnt(key,'trade'),"count_general_business":cnt(key,'business'),"recurring_needs":needs,"examples":ex,"answer_depends_on":dep})
allex=[e for s in S for e in s[3]]
present={r['search'] for r in R}
missing=[e for e in allex if e not in present]
assert not missing, missing
out={
 "name":"searches",
 "date":"2026-12-17",
 "method":{"service":"Google public suggestion endpoint (client=firefox, hl=en, gl=us), as in research/charge/collect_suggestions.py",
   "seeds":[s.strip() for s in raw['seeds']],"seed_count":len(raw['seeds']),
   "lookups_planned":len(raw['seeds'])*27,"lookups_completed":len(raw['done']),"errors":"one SSL timeout ('how to measure a f'), not retried; the service never refused",
   "spacing":"0.45 s between lookups",
   "sorting":"word rules in sort2.py, not hand reading; tier 'trade' names a field-service trade or job word, tier 'business' names customers, clients, jobs, invoices, LLC and so on without a trade, 'off-topic' is everything else (consumer, games, citations, customer-service jobs). Expect a few per cent misfiled."},
 "totals":{"distinct_searches":len(R),"trade_named":sum(r['tier']=='trade' for r in R),"general_business":sum(r['tier']=='business' for r in R),"off_topic":sum(r['tier']=='off-topic' for r in R),
   "relevant_names_any_tool_or_product":sum(r['names_tool'] for r in rel),"relevant":len(rel),
   "relevant_names_calculator_software_app_template_spreadsheet":sum(r['names_calc_software_app_template'] for r in rel),
   "all_names_any_tool_or_product":sum(r['names_tool'] for r in R),
   "other_relevant_unsorted":cnt('other')},
 "steps":steps,
 "per_seed_yield":sorted([{"seed":s.strip(),"relevant":sum(1 for r in rel if r['seed']==s.strip()),"total":sum(1 for r in R if r['seed']==s.strip())} for s in raw['seeds']],key=lambda d:-d['relevant']),
 "evidence":R,
}
json.dump(out,open('/private/tmp/claude-501/s/837898842303/scratchpad/fs/out/searches.json','w'),indent=1)
print(json.dumps(out['totals']),[(s['step'],s['count_relevant'],s['count_trade_named']) for s in steps])
