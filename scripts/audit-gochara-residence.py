"""Independent Swiss Lahiri comparison of candidate current-sign exits.
Hourly reference endpoints + bisection of observed station and sign crossings.
This is a selected-event regression audit, not an ephemeris error proof.
"""
import json, sys, math, hashlib
from datetime import datetime, timezone, timedelta
from functools import lru_cache
from pathlib import Path
import swisseph as swe

path, directory=map(Path,sys.argv[1:])
for name,digest in {
    "semo_18.se1":"1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7",
    "sepl_18.se1":"9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0"
}.items():
    if hashlib.sha256((directory/name).read_bytes()).hexdigest()!=digest:
        raise RuntimeError("Reference checksum mismatch: "+name)
swe.set_ephe_path(str(directory.resolve()))
swe.set_sid_mode(swe.SIDM_LAHIRI)
flags=swe.FLG_SWIEPH|swe.FLG_SIDEREAL|swe.FLG_SPEED
targets={"Sun":swe.SUN,"Moon":swe.MOON,"Mars":swe.MARS,"Mercury":swe.MERCURY,
         "Jupiter":swe.JUPITER,"Venus":swe.VENUS,"Saturn":swe.SATURN,
         "MeanRahu":swe.MEAN_NODE,"TrueRahu":swe.TRUE_NODE,
         "MeanKetu":swe.MEAN_NODE,"TrueKetu":swe.TRUE_NODE}
def ms(iso): return round(datetime.fromisoformat(iso.replace("Z","+00:00")).timestamp()*1000)
limit=ms("2027-06-28T00:00:00Z")-1
@lru_cache(maxsize=150000)
def position(body,t):
    jd=2451545+(t-946728000000+69184)/86400000
    p,actual=swe.calc(jd,targets[body],flags)
    if not actual&swe.FLG_SWIEPH or actual&swe.FLG_MOSEPH:
        raise RuntimeError("Swiss fallback refused")
    return ((p[0]+(180 if body.endswith("Ketu") else 0))%360,p[3])
def sign(lon): return int(lon/30)+1
def err(a,b): return abs((a-b+180)%360-180)*3600
def bisect(a,b,predicate):
    # Predicate is false at a and true at b.
    while b-a>1000:
        mid=(a+b)//2
        if predicate(mid): b=mid
        else: a=mid
    return (a+b)//2
def reference(body,start):
    initial,v=position(body,start)
    natal=sign(initial)
    a=start
    while a<limit:
        b=min(a+3600000,limit)
        lb,vb=position(body,b)
        # A resolved turning point may reveal an exit and return in one hour.
        checks=[]
        if v*vb<0:
            station=bisect(a,b,lambda t: position(body,t)[1]*v<=0)
            checks.append(station)
        checks.append(b)
        left=a
        for t in checks:
            if sign(position(body,t)[0])!=natal:
                root=bisect(left,t,lambda x:sign(position(body,x)[0])!=natal)
                after=sign(position(body,t)[0])
                direction=1 if after==natal%12+1 else -1 if after==(natal-2)%12+1 else 0
                return root,direction
            left=t
        a=b
        v=vb
    return None
rows=json.loads(path.read_text())
epochs=["2026-01-02T06:00:00Z","2026-07-01T06:00:00Z","2027-01-02T06:00:00Z","2027-04-01T06:00:00Z","2027-06-27T06:00:00Z"]
# Validate the complete set including duplicates; reference dict ordering is irrelevant.
if sorted((r["iso"],r["body"]) for r in rows)!=sorted((iso,body) for iso in epochs for body in targets):
    raise RuntimeError("Incomplete selected epoch/body grid")
comparisons=[]; withheld=[]; maxerr=0; display_count=0
for r in rows:
    body=r["body"]; start=ms(r["iso"])
    ref0=position(body,start)[0]; e=err(ref0,r["initialLongitude"])
    if e>25: raise RuntimeError("Start longitude exceeds sampled audit tolerance")
    if r["status"]!="candidate":
        if r["displayDate"] is not None: raise RuntimeError("Date leaked without candidate")
        withheld.append({"iso":r["iso"],"body":body,"status":r["status"],"referenceExit":reference(body,start)})
        continue
    if not(start<=r["firstPossibleMs"]<=r["beforeMs"]<=r["candidateMs"]<=r["afterMs"]<=limit):
        raise RuntimeError("Invalid model bracket")
    if r["afterMs"]-r["beforeMs"]>15000: raise RuntimeError("Model bracket too wide")
    ref=reference(body,start)
    if sign(ref0)!=r["rashi"] or ref is None:
        # Initial/coverage-boundary discrepancy must not be silently accepted.
        raise RuntimeError("Candidate without comparable Swiss exit: "+str(r))
    reference_ms,direction=ref
    if r["displayDate"] is not None:
        date=datetime.fromtimestamp(reference_ms/1000,timezone(timedelta(hours=5,minutes=30))).date().isoformat()
        if date!=r["displayDate"]: raise RuntimeError("Displayed IST date differs from independent reference: "+str(r))
        display_count+=1
    if direction!=r["direction"]: raise RuntimeError("Different first exit direction: "+str(r))
    residual=err(position(body,r["candidateMs"])[0],r["targetLongitude"])
    # Model root tolerance includes finite 15s bracket; use 40 arcsec as
    # regression gate, not a bound on event-time error.
    if residual>40: raise RuntimeError("Exit angular mismatch: "+str(r)+" "+str(residual))
    maxerr=max(maxerr,residual)
    comparisons.append({"iso":r["iso"],"body":body,"modelMs":r["candidateMs"],
                        "referenceMs":reference_ms,"differenceSeconds":round((r["candidateMs"]-reference_ms)/1000,3),
                        "referenceAngularResidualArcsec":round(residual,4),"displayDate":r["displayDate"],"modelPossibleWindowSeconds":round((r["afterMs"]-r["firstPossibleMs"])/1000,3)})
if not comparisons or not any(r["body"]=="Moon" for r in comparisons) or not display_count:
    raise RuntimeError("No usable event samples")
print(json.dumps({"sampleCount":len(rows),"candidateCount":len(comparisons),"displayDateCount":display_count,"maxReferenceAngularResidualArcsec":maxerr,
                  "comparisons":comparisons,"withheld":withheld,
                  "limits":"Selected reference grid; hourly endpoint and observed station tests; angular tolerance is not a time guarantee."},indent=2))
