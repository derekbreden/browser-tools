import json,sys,time,urllib.parse,urllib.request
OUT=sys.argv[1]; DEADLINE=time.time()+15*60; MAXREQ=120
SUBS="photography AskPhotography WeddingPhotography portraits photographybusiness Lightroom postprocessing".split()
WORDS=["editing","culling","turnaround","workflow","how long"]
try: out=json.load(open(OUT))
except Exception: out={"posts":[],"done":{},"requests":0}
have={p["id"] for p in out["posts"]}
def get(sub,word,after):
    q=urllib.parse.urlencode({"subreddit":sub,"title":word,"after":after,"limit":100,"sort":"desc","fields":"title,selftext,created_utc,subreddit,id"})
    req=urllib.request.Request("https://arctic-shift.photon-reddit.com/api/posts/search?"+q,headers={"User-Agent":"Mozilla/5.0 research-reader"})
    out["requests"]+=1
    try: return json.loads(urllib.request.urlopen(req,timeout=40).read().decode("utf-8","replace"))
    except urllib.error.HTTPError as e:
        try: return json.loads(e.read().decode("utf-8","replace"))
        except Exception: return {"data":None,"error":"http %s"%e.code}
    except Exception as e: return {"data":None,"error":str(e)[:80]}
for word in WORDS:
    for sub in SUBS:
        key=sub+"|"+word
        if key in out["done"]: continue
        got=None; d={}
        for after in ("2025-06-01","2026-03-01","2026-09-01"):
            if time.time()>DEADLINE or out["requests"]>=MAXREQ: break
            d=get(sub,word,after); time.sleep(4)
            if d.get("data") is not None: got=(after,d["data"]); break
        if got is None:
            out["done"][key]={"n":0,"error":d.get("error","stopped")}
        else:
            n=0
            for p in got[1]:
                if p["id"] in have: continue
                have.add(p["id"]); out["posts"].append(p); n+=1
            out["done"][key]={"n":n,"after":got[0]}
        json.dump(out,open(OUT,"w"))
print("requests",out["requests"],"posts",len(out["posts"]))
for k,v in out["done"].items(): print(k,v)
