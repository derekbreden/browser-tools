import json,sys,time,urllib.parse,urllib.request,string
OUT=sys.argv[1]; DEADLINE=time.time()+22*60
main="how much should i charge for "
other="""how much to charge for |how much should i charge to |what should i charge for |how much do i charge for |how to price |how to price my |how much should i charge per |how much should i charge as a |what to charge for |how much can i charge for |should i charge for |how much should i charge a |how much should i charge my |how much should i sell |how much should i sell my |what is a fair price for |is it too much to charge |how much do you charge for |how do i price my """.split("|")
jobs=[(main,l) for l in [""]+list(string.ascii_lowercase)]
jobs+=[(main,a+b) for a in string.ascii_lowercase for b in string.ascii_lowercase]
jobs+=[(s,l) for s in other if s.strip() for l in [""]+list(string.ascii_lowercase)]
try: out=json.load(open(OUT))
except Exception: out={"done":[], "items":{}}
done=set(out["done"]); errs=0; n=0
for stem,end in jobs:
    key=stem+"|"+end
    if key in done: continue
    if time.time()>DEADLINE or errs>=10: break
    url="https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q="+urllib.parse.quote(stem+end)
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
        d=json.loads(urllib.request.urlopen(req,timeout=10).read().decode("utf-8","replace"))
        lst=out["items"].setdefault(stem,[])
        for x in d[1]:
            if x not in lst and not x.startswith("="): lst.append(x)
        errs=0; done.add(key)
    except Exception as e:
        errs+=1; time.sleep(5)
    n+=1
    if n%40==0:
        out["done"]=sorted(done); json.dump(out,open(OUT,"w"))
    time.sleep(0.4)
out["done"]=sorted(done); json.dump(out,open(OUT,"w"))
tot=len({x for v in out["items"].values() for x in v})
print("lookups this run",n,"of",len(jobs),"| finished",len(done),"| distinct",tot,"| errors at end",errs)
for s,v in out["items"].items(): print(len(v),repr(s))
