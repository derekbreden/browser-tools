import json,re,sys
d=json.load(open(sys.argv[1]))
NUM=re.compile(r"\d+\s*(-|to|–)?\s*\d*\s*(min|minutes?|hours?|hrs?|h\b|days?|weeks?|images|photos|pics|pictures|frames|shots|keepers|selects|finals)",re.I)
TOPIC=re.compile(r"family|portrait|couple|senior|maternity|newborn|mini|session|headshot|engagement|kids|child",re.I)
WED=re.compile(r"wedding",re.I)
n=0
for p in d["posts"]:
    body=(p.get("selftext") or "")
    if len(body)<120 or body in("[removed]","[deleted]"): continue
    text=p["title"]+" \n "+body
    if not TOPIC.search(text) or not NUM.search(body): continue
    if WED.search(text) and not re.search(r"family|portrait|couple|senior|maternity|newborn|mini",text,re.I): continue
    n+=1
    print("=====",p["id"],p["subreddit"],"|",p["title"][:120])
    seen=[]
    for m in NUM.finditer(body):
        if seen and m.start()-seen[-1]<160: continue
        seen.append(m.start())
        print("   ..."+re.sub(r"\s+"," ",body[max(0,m.start()-160):m.end()+100])+"...")
print("matched",n,file=sys.stderr)
