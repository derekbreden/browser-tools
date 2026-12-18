import json,statistics,os
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.dirname(HERE)
REQUESTS,POSTS_WITH_BODY=82,322  # from collect.py run on 2026-12-17
def r(source,kind,what,value,unit,high=None,sm=None,note=""):
    return {"source":source,"kind":kind,"what":what,"value":value,"unit":unit,"value_high":high,"session_minutes":sm,"note":note}
TS="https://talitaspringerphotography.zenfolio.com/blog/2013/6/why-are-photographers-so-expensive"
UG="https://urbangracephotography.blogspot.com/2011/08/"
EG="https://emilygraser.squarespace.com/blog/how-long-does-it-take-to-get-your-photos-back"
SC="https://selina-cotton-96jt.squarespace.com/blogs/2021/1/15/how-much-work-goes-into-a-newborn-photo-session"
KR="https://kaitlin-roten.squarespace.com/blog/2018/5/29/why-does-photography-cost-so-much"
CW="https://cindiwithaneye.blogspot.com/2009/"
MC="https://mycreativestudiony.squarespace.com/faqs"
records=[
 r("1utz2xa","maternity","shot_and_delivered",1000,"photos_shot",None,60,"about 1,000 shot; 450 left after culling"),
 r("1utz2xa","maternity","shot_and_delivered",70,"photos_delivered",None,60,"about 70 delivered"),
 r("1utz2xa","maternity","editing_whole_session",9,"hours",None,60,"one year in; editing after culling"),
 r("1utz2xa","maternity","editing_per_photo",7.7,"minutes_per_photo",None,60,"9 h x 60 / 70 delivered = 7.7"),
 r("1mb3iu7","family","shot_and_delivered",1000,"photos_shot",None,90,"close to 1,000 shot"),
 r("1mb3iu7","family","shot_and_delivered",200,"photos_delivered",None,90,"cannot get selection under 200; asks if too many"),
 r("1mb3iu7","family","editing_whole_session",8,"hours",None,90,"8+ hours, culling and editing together; calls it unsustainable"),
 r("1r2e64j","session in general","turnaround",3,"days",None,60,"contract promises 3 business days"),
 r(TS,"session in general","editing_whole_session",4,"hours",8,60,"Photoshop time for a one-hour session; 2013 post"),
 r(TS,"session in general","total_per_session",13,"hours",25,60,"all client time for one-hour session incl. viewing meeting"),
 r(TS,"newborn","editing_whole_session",6,"hours",12,180,"session 3-4 hours"),
 r(TS,"newborn","total_per_session",30,"hours",None,180,"over 30 hours per newborn client"),
 r("https://kporterphoto.zenfolio.com/blog/2017/3/how-long-will-it-take-to-receive-my-photos","session in general","turnaround",56,"days",None,None,"contract maximum 8 weeks (8x7), weddings included"),
 r(SC,"newborn","editing_per_photo",30,"minutes_per_photo",None,180,"average per newborn photo"),
 r(SC,"newborn","shot_and_delivered",20,"photos_delivered",30,180,"20-30 images"),
 r("https://kazoo-puma-sa2g.squarespace.com/blog/2020/01/newborn-photography-pricing-why-is-it-so-expensive","newborn","shot_and_delivered",30,"photos_delivered",80,180,"30-80 to choose from; shoot 3-4 hours"),
 r("https://kimforresterphotography.squarespace.com/blog/why-photography-is-not-cheap-vancouver-family-maternity-and-newborn-photographer","newborn","editing_per_photo",20,"minutes_per_photo",None,None,"custom hand editing, studio newborn or composites"),
 r("https://bulldog-salamander-w4cm.squarespace.com/blog/tag/editing","maternity","turnaround",42,"days",56,None,"6-8 weeks after selection appointment; heavy retouching"),
 r(EG,"session in general","turnaround",14,"days",21,None,"aims for 2-3 weeks"),
 r(EG,"session in general","shot_and_delivered",75,"photos_delivered",200,60,"sessions run 1-3 hours"),
 r("https://hopetaylor.com/2023/02/20/how-to-cull-a-full-senior-session-in-10-minutes-or-less/","senior","culling",0.17,"hours",0.25,None,"10-15 minutes (/60); once took as long as editing"),
 r("https://carol-deanda.squarespace.com/portraitfaq","family","turnaround",14,"days",None,None,"portrait and family within two weeks"),
 r(MC,"session in general","turnaround",7,"days",None,None,"proof gallery within one week"),
 r(MC,"session in general","turnaround",14,"days",21,None,"finals 2-3 weeks after client selects"),
 r(UG,"family","total_per_session",12,"hours",15,90,"start to finish; shoots 1.5-2 hours; 2011"),
 r(UG,"family","shot_and_delivered",350,"photos_shot",None,90,"approximately 350"),
 r(UG,"family","shot_and_delivered",20,"photos_delivered",25,90,"best 20-25 presented"),
 r(UG,"family","editing_per_photo",10,"minutes_per_photo",30,90,"depends on Photoshop work"),
 r(KR,"session in general","editing_whole_session",2,"hours",None,60,"culling plus minor adjustments; sales-viewing studio"),
 r(KR,"session in general","total_per_session",8.5,"hours",10.5,60,"includes 2-3 hour viewing meeting"),
 r("https://annmcraephotography.blogspot.ca/","family","total_per_session",3,"hours",None,30,"half-hour session is minimum 3 hours of work"),
 r(CW,"session in general","editing_whole_session",3,"hours",6,60,"scenario for 60-90 min location session; 2009"),
 r(CW,"session in general","total_per_session",11,"hours",17,60,"scenario incl. travel and ordering; 2009"),
]

out={"read":"2026-12-17","requests":REQUESTS,"posts_read":POSTS_WITH_BODY,"pages_read":31,"records":records}
json.dump(out,open(os.path.join(OUT,"editing.json"),"w"),indent=1)
for w in ["culling","editing_per_photo","editing_whole_session","total_per_session","turnaround"]:
    v=sorted(x["value"] for x in records if x["what"]==w); hi=[x["value_high"] or x["value"] for x in records if x["what"]==w]
    print(w,len(v),v[0],statistics.median(v),max(hi))
for u in ["photos_shot","photos_delivered"]:
    v=sorted(x["value"] for x in records if x["unit"]==u); hi=[x["value_high"] or x["value"] for x in records if x["unit"]==u]
    print(u,len(v),v[0],statistics.median(v),max(hi))
