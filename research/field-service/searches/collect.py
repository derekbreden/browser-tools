import json,sys,time,urllib.parse,urllib.request,string
OUT=sys.argv[1]
seeds="""how to quote a |how to bid a |how to bid on |how to measure a |how to measure for |how long does it take to mow |how long does it take to clean a |how long does it take to pressure wash |how long does it take to paint a |how to write an estimate for |how to give an estimate for |what to include in a quote for |how to invoice a customer for |how to bill a customer for |how to get paid for |how to collect payment from |what to do when a customer won't pay |what to say when a customer |how to tell a customer |how to get lawn care customers |how to get cleaning clients |how to get pressure washing customers |how to get customers for |how to find clients for |how to start a lawn care |how to start a pressure washing |how to start a cleaning |how to start a gutter cleaning |how to start a window cleaning |how to start a snow removal |how to start a handyman |do i need a license to |do i need insurance to |do i need an llc for |how to schedule |how to plan a route for |how to raise prices on |how to keep customers for |how to ask for a deposit for |should i charge a deposit for |how much to charge per hour for |how to price a |how much does it cost to start a |is it worth it to start a |how to do taxes for |what can i write off as a |how many yards can one person mow |how many houses can one person clean """.split("|")
seeds=[s for s in seeds if s.strip()]
assert len(seeds)*27<=1300, len(seeds)
try: out=json.load(open(OUT))
except Exception: out={"done":[], "items":{}}
done=set(out["done"]); errs=0; n=0; refused=False
for s in seeds:
  for end in [""]+list(string.ascii_lowercase):
    key=s+"|"+end
    if key in done: continue
    if errs>=5: refused=True; break
    url="https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q="+urllib.parse.quote(s+end)
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
        d=json.loads(urllib.request.urlopen(req,timeout=10).read().decode("utf-8","replace"))
        lst=out["items"].setdefault(s,[])
        for x in d[1]:
            if x not in lst: lst.append(x)
        errs=0; done.add(key)
    except Exception as e:
        errs+=1; print("err",key,e,flush=True); time.sleep(5)
    n+=1
    if n%50==0:
        out["done"]=sorted(done); json.dump(out,open(OUT,"w")); print(n,flush=True)
    time.sleep(0.45)
  if refused: break
out["done"]=sorted(done); out["seeds"]=seeds; json.dump(out,open(OUT,"w"))
print("lookups",n,"done",len(done),"distinct",len({x for v in out["items"].values() for x in v}),"refused",refused)
