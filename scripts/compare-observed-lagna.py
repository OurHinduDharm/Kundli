"""Independent IAU 2006/2000A frame + Swiss geometric ascendant audit.
Same effective ayanamsa isolates lagna geometry and frame from ayanamsa errors.
Research only; neither Python reference is a browser runtime dependency.
"""
import json, math, sys, statistics
import erfa
import swisseph as swe

def diff(a,b):
    return ((a-b+180)%360-180)*3600

def summarize(values):
    ordered=sorted(abs(x) for x in values)
    return dict(medianArcsec=statistics.median(ordered),p95Arcsec=ordered[math.ceil(.95*len(ordered))-1],maxArcsec=ordered[-1])

samples=json.load(open(sys.argv[1],encoding="utf-8"))
assert len(samples)>=1200
report=[]
for s in samples:
    tt=s["ttDaysSinceJ2000"]; ut=s["ut1DaysSinceJ2000"]
    gast=math.degrees(erfa.gst06a(2451545.,ut,2451545.,tt))%360
    eps=math.degrees(erfa.obl06(2451545.,tt)+erfa.nut06a(2451545.,tt)[1])
    ref=swe.houses_armc((gast+s["longitude"])%360,s["latitude"],eps,b"W")[1][0]
    same=swe.houses_armc((s["greenwichApparentSiderealDegrees"]+s["longitude"])%360,s["latitude"],s["trueObliquityDegrees"],b"W")[1][0]
    expected=(ref-s["ayanamsaDegrees"])%360
    same_sidereal=(same-s["ayanamsaDegrees"])%360
    rashi=int(expected//30)+1
    d9=int(expected*108/360)%12+1
    item=dict(utc=s["utc"],city=s["city"],group=s["group"],gast=diff(s["greenwichApparentSiderealDegrees"],gast),obliquity=diff(s["trueObliquityDegrees"],eps),lagna=diff(s["lagna"]["longitude"],expected),sameFrame=diff(s["lagna"]["longitude"],same_sidereal),rashiMatch=s["lagna"]["rashi"]==rashi,d9Match=s["lagna"]["navamshaRashi"]==d9)
    item["distanceToD9BoundaryArcsec"]=abs(expected*108/360-round(expected*108/360))*12000
    assert all(math.isfinite(item[k]) for k in ("gast","obliquity","lagna","sameFrame"))
    assert abs(item["sameFrame"])<.01, item
    report.append(item)
summary=dict(samples=len(report),erfaVersion=erfa.__version__,swissVersion=swe.version,statistics={k:summarize([r[k] for r in report]) for k in ("gast","obliquity","lagna","sameFrame")},rashiMismatches=sum(not r["rashiMatch"] for r in report),d9Mismatches=sum(not r["d9Match"] for r in report),worstLagna=max(report,key=lambda r:abs(r["lagna"])),limitations="Same effective ayanamsa; observed UT1 interpolation; no independent ephemeris, ayanamsa or historical civil-clock certification.")
groups={}
for group in sorted(set(r["group"] for r in report)):
    subset=[r for r in report if r["group"]==group]
    groups[group]=dict(samples=len(subset),lagna=summarize([r["lagna"] for r in subset]),rashiMismatches=sum(not r["rashiMatch"] for r in subset),d9Mismatches=sum(not r["d9Match"] for r in subset))
summary["groups"]=groups
summary["boundaryDisagreements"]=[r for r in report if r["group"]=="boundary" and (not r["rashiMatch"] or not r["d9Match"])]
# Regression guard on the original baseline only; boundary disagreements
# must be visible, not suppressed or treated as an exact-crossing guarantee.
baseline=[r for r in report if r["group"] in ("grid","leap")]
assert len(baseline)==1305
assert max(abs(r["lagna"]) for r in baseline)<1.1
assert all(r["rashiMatch"] and r["d9Match"] for r in baseline)
assert groups["boundary"]["samples"]==144
print(json.dumps(summary,indent=2))
with open(sys.argv[2],"w",encoding="utf-8") as f: json.dump(dict(summary=summary,records=report),f,indent=2)
