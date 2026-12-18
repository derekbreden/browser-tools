import json,sys,time,urllib.parse,urllib.request
OUT=sys.argv[1]; DEADLINE=time.time()+18*60
KINDS={
 "creative":"photography WeddingPhotography AskPhotography RealEstatePhotography graphic_design logodesign freelance videography VideoEditing editors web_design webdev UGCcreators ArtistLounge artbusiness illustration",
 "goods":"Baking AskBaking cakedecorating Sourdough BackYardChickens 3Dprinting EtsySellers crafts Embroidery MachineEmbroidery crochet woodworking lasercutting cricut candlemaking sewing",
 "jobs":"lawncare landscaping sweatystartup pressurewashing handyman AutoDetailing Detailing CleaningTips housekeeping Contractor paint snowplowing",
 "care":"Babysitting Nanny petsitting RoverPetSitting tutor TutorsHelpingTutors pianoteachers personaltraining Nails lashextensions BlackHair MakeupArtists hairstylist",
 "rates":"Bookkeeping consulting Notary Landlord airbnb_hosts smallbusiness Entrepreneur Flipping Depop vinted Ebay personalfinance",
}
try: out=json.load(open(OUT))
except Exception: out={"posts":[], "subs":{}}
have={p["id"] for p in out["posts"]}
def get(sub,after):
    q=urllib.parse.urlencode({"subreddit":sub,"title":"charge","after":after,"limit":100,"sort":"desc","fields":"title,selftext,created_utc,num_comments,subreddit,id,score"})
    req=urllib.request.Request("https://arctic-shift.photon-reddit.com/api/posts/search?"+q,headers={"User-Agent":"Mozilla/5.0 research-reader"})
    try:
        return json.loads(urllib.request.urlopen(req,timeout=40).read().decode("utf-8","replace"))
    except urllib.error.HTTPError as e:
        try: return json.loads(e.read().decode("utf-8","replace"))
        except Exception: return {"data":None,"error":"http %s"%e.code}
    except Exception as e:
        return {"data":None,"error":str(e)[:80]}
for kind,subs in KINDS.items():
    for sub in subs.split():
        if sub in out["subs"] or time.time()>DEADLINE: continue
        got=None
        for after in ("2025-06-01","2026-03-01","2026-09-01"):
            d=get(sub,after); time.sleep(4)
            if d.get("data") is not None: got=(after,d["data"]); break
        if got is None:
            out["subs"][sub]={"kind":kind,"n":0,"error":d.get("error")}
        else:
            n=0
            for p in got[1]:
                if p["id"] in have: continue
                have.add(p["id"]); p["kind"]=kind; out["posts"].append(p); n+=1
            out["subs"][sub]={"kind":kind,"n":n,"after":got[0]}
        json.dump(out,open(OUT,"w"))
ok=[p for p in out["posts"] if len(p.get("selftext") or "")>150]
print("posts",len(out["posts"]),"with a real body",len(ok))
for s,v in out["subs"].items(): print(v["kind"],s,v.get("n"),v.get("after",""),v.get("error",""))
