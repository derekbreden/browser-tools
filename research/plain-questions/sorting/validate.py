import json,sys,os,re
here=os.path.dirname(os.path.abspath(__file__))
b=int(sys.argv[1])
AREAS=["Food and cooking","Health and body","Pregnancy and babies","Kids and school","Pets and animals","Home and repairs","Yard and garden","Cars and driving","Money and taxes","Work and side business","Government and legal","Travel","Tech and devices","Shopping and clothes","Celebrations and holidays","Hobbies and making","Sports and fitness","Games and entertainment","Relationships and feelings","Facts and trivia","Other"]
KINDS=["fact","yours","decide","steps","wrong","other"]
index=json.load(open(os.path.join(here,"index.json")))
mine={k:v for k,v in index.items() if v["batch"]==b}
errs=[]
try: fam=json.load(open(os.path.join(here,"out","fam-%02d.json"%b)))
except Exception as e: print("FAIL cannot read fam file:",e); sys.exit(1)
try: rows=[l.rstrip("\n").split("\t") for l in open(os.path.join(here,"out","assign-%02d.tsv"%b)) if l.strip()]
except Exception as e: print("FAIL cannot read assign file:",e); sys.exit(1)
for oid,meta in mine.items():
    if oid not in fam: errs.append("%s missing from fam file"%oid); continue
    fs=fam[oid].get("families",[])
    ids=[f.get("id") for f in fs]
    if len(set(ids))!=len(ids): errs.append("%s duplicate family ids"%oid)
    if not (5<=len(fs)<=28): errs.append("%s has %d families; want 6 to 24"%(oid,len(fs)))
    for f in fs:
        for k in ["id","name","area","kind","recurs","situation","could_be","next"]:
            if k not in f: errs.append("%s %s missing field %s"%(oid,f.get("id"),k))
        if f.get("area") not in AREAS: errs.append("%s %s bad area %r"%(oid,f.get("id"),f.get("area")))
        if f.get("kind") not in KINDS: errs.append("%s %s bad kind %r"%(oid,f.get("id"),f.get("kind")))
        if not isinstance(f.get("recurs"),bool): errs.append("%s %s recurs must be true or false"%(oid,f.get("id")))
        nm=f.get("name","")
        if not nm or len(nm)>60: errs.append("%s %s name empty or over 60 chars"%(oid,f.get("id")))
        if f.get("kind") in ("yours","decide","steps") and len(f.get("situation",""))<30: errs.append("%s %s situation too short"%(oid,f.get("id")))
        for k in ("situation","could_be","next"):
            if len(f.get(k,""))>420: errs.append("%s %s %s over 420 chars"%(oid,f.get("id"),k))
    got={}
    for r in rows:
        if len(r)!=3: errs.append("bad assign line %r"%(r,)); continue
        if r[0]!=oid: continue
        try: i=int(r[1])
        except ValueError: errs.append("%s bad index %r"%(oid,r[1])); continue
        if i in got: errs.append("%s index %d assigned twice"%(oid,i))
        got[i]=r[2]
        if r[2] not in ids: errs.append("%s index %d unknown family %r"%(oid,i,r[2]))
    missing=[i for i in range(meta["n"]) if i not in got]
    extra=[i for i in got if i>=meta["n"]]
    if missing: errs.append("%s %d searches unassigned, first: %s"%(oid,len(missing),missing[:12]))
    if extra: errs.append("%s indexes out of range: %s"%(oid,extra[:12]))
    used=set(got.values())
    for i in ids:
        if i not in used: errs.append("%s family %s has no searches"%(oid,i))
for r in rows:
    if len(r)==3 and r[0] not in mine: errs.append("assign line for opening %s not in this batch"%r[0]); break
if errs:
    print("FAIL %d problems"%len(errs))
    for e in errs[:60]: print(" -",e)
    sys.exit(1)
print("OK batch %d: %d openings, %d searches, %d families"%(b,len(mine),sum(v["n"] for v in mine.values()),sum(len(fam[o]["families"]) for o in mine)))
