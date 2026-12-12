import json,math,statistics,sys
import erfa
import swisseph as swe
from pathlib import Path
samples=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
swe.set_sid_mode(swe.SIDM_LAHIRI)
def diff(a,b):return ((a-b+180)%360-180)*3600
def norm(x):return x%360
def placement(cusps,lon):
    for i,start in enumerate(cusps):
        if (lon-start)%360<(cusps[(i+1)%12]-start)%360:return i+1
    raise ValueError("Unassigned longitude")
rows=[]
for s in samples:
    tt,ut=s["ttDaysSinceJ2000"],s["ut1DaysSinceJ2000"]
    armc=(math.degrees(erfa.gst06a(2451545.,ut,2451545.,tt))+s["longitude"])%360
    eps=math.degrees(erfa.obl06(2451545.,tt)+erfa.nut06a(2451545.,tt)[1])
    aya=swe.get_ayanamsa(2451545.+tt)+math.degrees(erfa.nut06a(2451545.,tt)[0])
    samearmc=(s["greenwichApparentSiderealDegrees"]+s["longitude"])%360
    sameeps=s["trueObliquityDegrees"]
    sameaya=s["ayanamsaDegrees"]
    # Swiss S returns Sripati sandhis; O (Porphyry) returns the trisection
    # points used as Sripati madhyas. Compare both independently.
    sameS=swe.houses_armc(samearmc,s["latitude"],sameeps,b"S")[0]
    sameO=swe.houses_armc(samearmc,s["latitude"],sameeps,b"O")[0]
    refS=swe.houses_armc(armc,s["latitude"],eps,b"S")[0]
    refO=swe.houses_armc(armc,s["latitude"],eps,b"O")[0]
    refcusps=[norm(v-aya) for v in refS]
    h=s["sripati"]["houses"]
    same=max(max(abs(diff(v["start"],sameS[i]-sameaya)),abs(diff(v["madhya"],sameO[i]-sameaya))) for i,v in enumerate(h))
    independent=max(max(abs(diff(v["start"],refS[i]-aya)),abs(diff(v["madhya"],refO[i]-aya))) for i,v in enumerate(h))
    assert same<.01,(s["utc"],s["city"],same)
    mismatches=[]
    for body,p in s["positions"].items():
        actual=s["sripatiPlacements"][body]["house"]
        expected=placement(refcusps,p["sidereal"])
        if actual!=expected:mismatches.append(dict(body=body,actual=actual,reference=expected,
            distanceToSandhiArcsec=min(abs(diff(p["sidereal"],v)) for v in refcusps)))
    rows.append(dict(utc=s["utc"],city=s["city"],sameFrameMaxArcsec=same,independentMaxArcsec=independent,
        placementMismatches=mismatches))
summary=dict(samples=len(rows),houseBoundariesCompared=len(rows)*12,houseCentresCompared=len(rows)*12,
    sameFrameMaxArcsec=max(r["sameFrameMaxArcsec"] for r in rows),
    independentMaxArcsec=max(r["independentMaxArcsec"] for r in rows),
    independentMedianArcsec=statistics.median(r["independentMaxArcsec"] for r in rows),
    placementComparisons=sum(len(s["positions"]) for s in samples),
    placementMismatches=sum(len(r["placementMismatches"]) for r in rows),
    limitations="Independent Swiss house geometry and ERFA frame; same JS graha longitude for placement to isolate house geometry; no polar convention or historical civil clock certification.")
print(json.dumps(summary,indent=2))
Path(sys.argv[2]).write_text(json.dumps(dict(summary=summary,records=rows),indent=2),encoding="utf-8")
