import re,sys,html
PAT=re.compile(r"(\d+(\.\d+)?\s*(-|to|–)?\s*\d*\s*(minutes?|mins?|hours?|hrs?|days?|weeks?|images|photos|pictures|frames|shots)|turnaround|cull)",re.I)
for path in sys.argv[1:]:
    t=open(path,encoding="utf-8",errors="replace").read()
    t=re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>"," ",t)
    t=html.unescape(re.sub(r"<[^>]+>"," ",t))
    t=re.sub(r"\s+"," ",t)
    print("=====",path,len(t))
    seen=set()
    for m in PAT.finditer(t):
        s=max(0,m.start()-180);
        if any(abs(s-x)<200 for x in seen): continue
        seen.add(s); print("  ..."+t[s:m.end()+120]+"...")
