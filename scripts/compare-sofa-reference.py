import json, math, sys
from pathlib import Path
import erfa

path=Path(sys.argv[1])
payload=json.loads(path.read_text())
def norm(x): return x % 360.0
def signed(a,b): return (a-b+180.0)%360.0-180.0
def ascendant(gast, longitude, latitude, eps):
    theta=math.radians(norm(gast+longitude))
    phi=math.radians(latitude)
    ob=math.radians(eps)
    A=math.cos(phi)*math.cos(theta)
    B=math.cos(phi)*math.sin(theta)*math.cos(ob)+math.sin(phi)*math.sin(ob)
    return norm(math.degrees(math.atan2(A,-B)))

rows=[]
for case in payload["cases"]:
    # Split each instant into midnight JD + fractional day to preserve precision.
    from datetime import datetime, timezone
    dt=datetime.fromisoformat(case["utc"].replace("Z","+00:00")).astimezone(timezone.utc)
    midnight=datetime(dt.year,dt.month,dt.day,tzinfo=timezone.utc)
    jd0=2440587.5 + (midnight-datetime(1970,1,1,tzinfo=timezone.utc)).total_seconds()/86400.0
    fraction=(dt-midnight).total_seconds()/86400.0
    ut1_1=jd0
    ut1_2=fraction+case["ut1MinusUtcSeconds"]/86400.0
    tt_1=jd0
    tt_2=fraction+case["ttMinusUtcSeconds"]/86400.0
    gast=math.degrees(erfa.gst06a(ut1_1,ut1_2,tt_1,tt_2))%360.0
    dpsi,deps=erfa.nut06a(tt_1,tt_2)
    true_obliquity=math.degrees(erfa.obl06(tt_1,tt_2)+deps)
    asc=ascendant(gast,case["longitude"],case["latitude"],true_obliquity)
    rows.append({
      "utc":case["utc"],
      "gastDifferenceArcsec":signed(case["astronomyEngineGastDegrees"],gast)*3600.0,
      "trueObliquityDifferenceArcsec":(case["astronomyEngineTrueObliquityDegrees"]-true_obliquity)*3600.0,
      "ascendantDifferenceArcsec":signed(case["astronomyEngineTropicalAscendantDegrees"],asc)*3600.0
    })
def stats(key):
    vals=[r[key] for r in rows]
    ordered=sorted(abs(v) for v in vals)
    def pct(p): return ordered[min(len(ordered)-1,math.ceil(p*len(ordered))-1)]
    return {"meanSignedArcsec":sum(vals)/len(vals),"maxAbsArcsec":max(abs(v) for v in vals),
            "medianAbsArcsec":pct(.5),"p95AbsArcsec":pct(.95)}
result={
 "reference":"IAU SOFA-compatible ERFA 2-part Julian Date routines: gst06a, obl06, nut06a",
 "erfaVersion":erfa.__version__,
 "sourceSha256":payload["sourceSha256"],
 "sourceCoverage":{"rows":payload["rowCount"],"firstUtc":payload["firstUtc"],"lastUtc":payload["lastUtc"]},
 "cases":len(rows),
 "differences":{"GAST":stats("gastDifferenceArcsec"),
                "trueObliquity":stats("trueObliquityDifferenceArcsec"),
                "tropicalAscendant":stats("ascendantDifferenceArcsec")},
 "largestAscendantDifferences":sorted(rows,key=lambda r:abs(r["ascendantDifferenceArcsec"]),reverse=True)[:5],
 "interpretation":"Independent diagnostic only. SOFA/ERFA reference uses the same C04-derived UT1 and TT inputs. No pass/fail precision threshold is asserted; no runtime code or chart output is changed."
}
print(json.dumps(result,indent=2))
