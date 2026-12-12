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

swe.set_sid_mode(swe.SIDM_LAHIRI)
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
    # Swiss mean Lahiri evaluated at TT; add independent IAU 2000A
    # nutation to match the shared core's effective true-equinox convention.
    swiss_mean=swe.get_ayanamsa(2451545.+tt)
    reference_nutation=math.degrees(erfa.nut06a(2451545.,tt)[0])
    reference_ayanamsa=swiss_mean+reference_nutation
    independent_sidereal=(ref-reference_ayanamsa)%360
    item.update(meanAyanamsa=diff(s["meanAyanamsa"],swiss_mean),
                effectiveAyanamsa=diff(s["ayanamsaDegrees"],reference_ayanamsa),
                independentSiderealLagna=diff(s["lagna"]["longitude"],independent_sidereal),
                independentRashiMatch=s["lagna"]["rashi"]==int(independent_sidereal//30)+1,
                independentD9Match=s["lagna"]["navamshaRashi"]==int(independent_sidereal*108/360)%12+1)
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
early=[r for r in report if r["group"]=="pre1972"]
assert len(early)==640
summary["pre1972Lagna"]=dict(samples=len(early),
    independentSidereal=summarize([r["independentSiderealLagna"] for r in early]),
    meanAyanamsa=summarize([r["meanAyanamsa"] for r in early]),
    rashiMismatches=sum(not r["independentRashiMatch"] for r in early),
    d9Mismatches=sum(not r["independentD9Match"] for r in early))
# Deduplicate site repetitions when measuring the geocentric ayanamsa.
unique=list({r["utc"]:r for r in report}.values())
for k in ("meanAyanamsa","effectiveAyanamsa","independentSiderealLagna"):
    assert all(math.isfinite(r[k]) for r in report)
old=[r for r in report if r["group"]=="reconstructed"]
assert len(old)==896
summary["reconstructedLagna"]=dict(samples=len(old),independentSidereal=summarize([r["independentSiderealLagna"] for r in old]),
    rashiMismatches=sum(not r["independentRashiMatch"] for r in old),
    d9Mismatches=sum(not r["independentD9Match"] for r in old),
    limitations="Shared reconstructed TT/UT1; no independent historical clock certification")
summary["ayanamsaAudit"]=dict(uniqueEpochs=len(unique),
    reference="Swiss mean Lahiri at TT + ERFA IAU 2006/2000A nutation in longitude",
    mean=summarize([r["meanAyanamsa"] for r in unique]),
    effective=summarize([r["effectiveAyanamsa"] for r in unique]),
    worstMean=max(unique,key=lambda r:abs(r["meanAyanamsa"])),
    lagna=summarize([r["independentSiderealLagna"] for r in report]),
    rashiMismatches=sum(not r["independentRashiMatch"] for r in report),
    d9Mismatches=sum(not r["independentD9Match"] for r in report))
summary["limitations"]="Geometry baseline shares ayanamsa; separate Lahiri comparison uses Swiss mean plus ERFA nutation. No independent planetary ephemeris or civil-clock certification."
# Separate historical planetary baseline. Moshier is explicit here: this is
# not a Swiss numerical-file or JPL DE440 validation.
body_ids={"Sun":swe.SUN,"Moon":swe.MOON,"Mercury":swe.MERCURY,"Venus":swe.VENUS,"Mars":swe.MARS,"Jupiter":swe.JUPITER,"Saturn":swe.SATURN,"MeanRahu":swe.MEAN_NODE,"TrueRahu":swe.TRUE_NODE,"MeanKetu":swe.MEAN_NODE,"TrueKetu":swe.TRUE_NODE}
planet_records=[]
for s in {r["utc"]:r for r in samples}.values():
    tt=s["ttDaysSinceJ2000"]
    aya=swe.get_ayanamsa(2451545.+tt)+math.degrees(erfa.nut06a(2451545.,tt)[0])
    for name,body in body_ids.items():
        values,flags=swe.calc(2451545.+tt,body,swe.FLG_MOSEPH)
        if name in ("Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn"):
            assert flags & swe.FLG_MOSEPH, (name,flags)
        tropical=(values[0]+(180 if name.endswith("Ketu") else 0))%360
        sidereal=(tropical-aya)%360
        p=s["positions"][name]
        quarter=int(sidereal*108/360)
        planet_records.append(dict(utc=s["utc"],body=name,flags=flags,
            tropicalError=diff(p["tropical"],tropical),siderealError=diff(p["sidereal"],sidereal),
            rashiMatch=p["rashi"]==int(sidereal//30)+1,
            nakshatraMatch=p["nakshatra"]==quarter//4+1,padaMatch=p["pada"]==quarter%4+1))
summary["historicalPlanetBaseline"]={}
for name in body_ids:
    rr=[r for r in planet_records if r["body"]==name]
    assert len(rr)==len(unique)
    assert all(math.isfinite(r[k]) for r in rr for k in ("tropicalError","siderealError"))
    summary["historicalPlanetBaseline"][name]=dict(samples=len(rr),
        tropical=summarize([r["tropicalError"] for r in rr]),
        sidereal=summarize([r["siderealError"] for r in rr]),
        rashiMismatches=sum(not r["rashiMatch"] for r in rr),
        nakshatraMismatches=sum(not r["nakshatraMatch"] for r in rr),
        padaMismatches=sum(not r["padaMatch"] for r in rr),
        worstTropical=max(rr,key=lambda r:abs(r["tropicalError"])))
summary["pre1972PlanetBaseline"]={}
for name in body_ids:
    rr=[r for r in planet_records if r["body"]==name and "1962"<=r["utc"][:4]<"1972"]
    assert len(rr)==80
    summary["pre1972PlanetBaseline"][name]=dict(samples=len(rr),sidereal=summarize([r["siderealError"] for r in rr]),
        rashiMismatches=sum(not r["rashiMatch"] for r in rr),nakshatraMismatches=sum(not r["nakshatraMatch"] for r in rr),padaMismatches=sum(not r["padaMatch"] for r in rr))
summary["reconstructedPlanetBaseline"]={}
for name in body_ids:
    rr=[r for r in planet_records if r["body"]==name and r["utc"][:4]<"1962"]
    assert len(rr)==112
    summary["reconstructedPlanetBaseline"][name]=dict(samples=len(rr),sidereal=summarize([r["siderealError"] for r in rr]),
        rashiMismatches=sum(not r["rashiMatch"] for r in rr),nakshatraMismatches=sum(not r["nakshatraMatch"] for r in rr),padaMismatches=sum(not r["padaMatch"] for r in rr))
summary["planetReferenceLimitations"]="Swiss API with explicit Moshier analytic ephemeris; no JPL or Swiss numerical ephemeris files. Mean and osculating true nodes compared separately, convention differences require interpretation. Sparse historical epochs; stations and exact transitions not yet benchmarked."
summary["boundaryDisagreements"]=[r for r in report if r["group"]=="boundary" and (not r["rashiMatch"] or not r["d9Match"])]
# Regression guard on the original baseline only; boundary disagreements
# must be visible, not suppressed or treated as an exact-crossing guarantee.
baseline=[r for r in report if r["group"] in ("grid","leap")]
assert len(baseline)==1305
assert max(abs(r["lagna"]) for r in baseline)<1.1
assert all(r["rashiMatch"] and r["d9Match"] for r in baseline)
assert groups["boundary"]["samples"]==144
print(json.dumps(summary,indent=2))
with open(sys.argv[2],"w",encoding="utf-8") as f: json.dump(dict(summary=summary,records=report,planetRecords=planet_records),f,indent=2)
