import json, math, statistics, sys
import swisseph as swe
samples=json.load(open(sys.argv[1],encoding="utf-8"))
assert len(samples)==744
errors=[]
for r in samples:
    reference=swe.deltat_ex(2451545.+r["ut1DaysSinceJ2000"],swe.FLG_MOSEPH)*86400
    error=r["deltaTSeconds"]-reference
    assert math.isfinite(error)
    errors.append(dict(label=r["label"],sourceDeltaT=r["deltaTSeconds"],swissDeltaT=reference,differenceSeconds=error))
summary=dict(samples=len(errors),medianAbsDifferenceSeconds=statistics.median(abs(r["differenceSeconds"]) for r in errors),worst=max(errors,key=lambda r:abs(r["differenceSeconds"])),limitations="Comparison of historical reconstructions, not independent observations or an uncertainty bound.")
print(json.dumps(summary,indent=2))
with open(sys.argv[2],"w",encoding="utf-8") as f: json.dump(dict(summary=summary,records=errors),f,indent=2)
