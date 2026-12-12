import json,math,statistics,sys
import erfa
import swisseph as swe
swe.set_sid_mode(swe.SIDM_LAHIRI)
samples=json.load(open(sys.argv[1],encoding="utf-8"))
assert len(samples)==40
width=360/27
def moon(tt):
    p,flags=swe.calc(2451545.+tt,swe.MOON,swe.FLG_MOSEPH)
    assert flags & swe.FLG_MOSEPH
    aya=swe.get_ayanamsa(2451545.+tt)+math.degrees(erfa.nut06a(2451545.,tt)[0])
    return (p[0]-aya)%360
def diff(x):return (x+180)%360-180
def root(lo,hi,target,anchor):
    assert diff(moon(lo)-anchor)<=target<=diff(moon(hi)-anchor)
    for _ in range(42):
        mid=(lo+hi)/2
        if diff(moon(mid)-anchor)<target:lo=mid
        else:hi=mid
    return hi
rows=[]
years=[7,20,6,10,7,18,16,19,17]
for s in samples:
    birth=s["birthTT"]; b=s["balance"]; lon=moon(birth)
    n=int(lon/width)
    assert n+1==b["nakshatra"],s["utc"]
    start=root(birth-2,birth,n*width-lon,lon)
    end=root(birth,birth+2,(n+1)*width-lon,lon)
    frac=(birth-start)/(end-start)
    rows.append(dict(utc=s["utc"],nakshatra=n+1,startDifferenceSeconds=(b["startTT"]-start)*86400,
        endDifferenceSeconds=(b["endTT"]-end)*86400,elapsedFractionDifference=b["elapsedFraction"]-frac,
        balanceDifferenceDaysAt36525=(frac-b["elapsedFraction"])*years[n%9]*365.25,
        arcVsTimeDaysAt36525=(b["arcFraction"]-b["elapsedFraction"])*years[n%9]*365.25))
summary=dict(samples=len(rows),reference="Swiss Moshier + mean Lahiri + ERFA nutation, same TT",
    maxStartDifferenceSeconds=max(abs(r["startDifferenceSeconds"]) for r in rows),
    maxEndDifferenceSeconds=max(abs(r["endDifferenceSeconds"]) for r in rows),
    maxBalanceDifferenceDaysAt36525=max(abs(r["balanceDifferenceDaysAt36525"]) for r in rows),
    medianArcVsTimeDifferenceDays=statistics.median(abs(r["arcVsTimeDaysAt36525"]) for r in rows),
    maxArcVsTimeDifferenceDays=max(abs(r["arcVsTimeDaysAt36525"]) for r in rows),
    limitations="Numerical crossing comparison at shared TT; no final year-length choice, JPL validation or independent civil-time verification.")
print(json.dumps(summary,indent=2))
with open(sys.argv[2],"w",encoding="utf-8") as f:json.dump(dict(summary=summary,records=rows),f,indent=2)
