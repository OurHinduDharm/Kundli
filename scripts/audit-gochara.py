"""Independent daily-noon IST audit of the actual public gochara snapshot.
Run: python scripts/audit-gochara.py samples.json ephe-directory
The Swiss comparison includes mean/true nodes; JPL is tropical physical bodies.
No inferred accuracy guarantee between samples or after future leap seconds.
"""
import hashlib
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import numpy as np
import swisseph as swe
from skyfield.api import load, load_file
from skyfield.framelib import ecliptic_frame

sample_path, directory = map(Path, sys.argv[1:])
for name, digest in {
    "de440s.bsp":"c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2",
    "semo_18.se1":"1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7",
    "sepl_18.se1":"9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0"
}.items():
    if hashlib.sha256((directory/name).read_bytes()).hexdigest()!=digest:
        raise RuntimeError("Reference checksum mismatch: "+name)
rows=json.loads(sample_path.read_text())
days=[date(2026,1,1)+timedelta(days=i) for i in range(5479)]
if [r["date"] for r in rows]!=[d.isoformat() for d in days]:
    raise RuntimeError("Incomplete day grid")
for r,d in zip(rows,days):
    utc=datetime(d.year,d.month,d.day,6,30,tzinfo=timezone.utc)
    ms=int(utc.timestamp()*1000)
    tt=(ms-946728000000+69184)/86400000
    if r["ms"]!=ms or abs(r["offset"]-69.184)>1e-9 or abs(r["tt"]-tt)>1e-8:
        raise RuntimeError("Unexpected noon IST/TT epoch: "+r["date"])
swe.set_ephe_path(str(directory.resolve()))
swe.set_sid_mode(swe.SIDM_LAHIRI)
flags=swe.FLG_SWIEPH|swe.FLG_SIDEREAL
planets={"Sun":(swe.SUN,10),"Moon":(swe.MOON,301),"Mars":(swe.MARS,4),
         "Mercury":(swe.MERCURY,199),"Jupiter":(swe.JUPITER,5),
         "Venus":(swe.VENUS,299),"Saturn":(swe.SATURN,6)}
targets={k:v[0] for k,v in planets.items()}
targets.update(MeanRahu=swe.MEAN_NODE,TrueRahu=swe.TRUE_NODE)
names=[*targets,"MeanKetu","TrueKetu"]
reference={name:[] for name in names}
for r in rows:
    if set(r["positions"])!=set(names):
        raise RuntimeError("Missing/extra positions")
    for name,target in targets.items():
        coord,actual=swe.calc(2451545+r["tt"],target,flags)
        if not actual&swe.FLG_SWIEPH or actual&swe.FLG_MOSEPH:
            raise RuntimeError("Swiss reference unavailable, no fallback")
        reference[name].append(coord[0]%360)
        if name.endswith("Rahu"):
            reference[name[:-4]+"Ketu"].append((coord[0]+180)%360)
def circular(a,b):
    return np.abs((np.asarray(a)-np.asarray(b)+180)%360-180)*3600
def stats(delta):
    if not np.isfinite(delta).all(): raise RuntimeError("Nonfinite result")
    return {"maxArcsec":round(float(delta.max()),5),"p95Arcsec":round(float(np.percentile(delta,95)),5),
            "worstDate":rows[int(np.argmax(delta))]["date"]}
def sectors(v):
    q=int(v*108/360)
    return (int(v/30)+1,q//4+1,q%4+1,int((v%30)/3.75)+1)
swiss={}; mismatches=[]
for name in names:
    actual=np.array([r["positions"][name]["longitude"] for r in rows])
    ref=np.asarray(reference[name])
    err=circular(actual,ref)
    swiss[name]=stats(err)
    if err.max()>25: raise RuntimeError("Swiss drift over 25 arcsec: "+name)
    for i,(a,b) in enumerate(zip(actual,ref)):
        if not (0<=a<360 and 0<=b<360): raise RuntimeError("Unnormalized longitude")
        p=rows[i]["positions"][name]
        x,y=sectors(a),sectors(b)
        if x[:3]!=(p["rashi"],p["nakshatra"],p["pada"]):
            raise RuntimeError("Runtime subdivision mismatch")
        changed=[k for k,l,m in zip(("rashi","nakshatra","pada","kakshya"),x,y) if l!=m]
        if changed:
            if not all(p["review"][key] for key in changed):
                raise RuntimeError("Observed sector mismatch outside runtime review margin: "+r["date"]+" "+name)
            mismatches.append({"date":rows[i]["date"],"graha":name,"fields":changed,
                               "model":x,"reference":y,"errorArcsec":round(float(err[i]),5)})
eph=load_file(str(directory/"de440s.bsp"))
times=load.timescale(builtin=True).tt_jd(2451545.,np.asarray([r["tt"] for r in rows]))
obs=eph[399].at(times)
jpl={}
for name,(_,naif) in planets.items():
    ref=obs.observe(eph[naif]).apparent().frame_latlon(ecliptic_frame)[1].degrees
    model=np.array([(r["positions"][name]["longitude"]+r["aya"])%360 for r in rows])
    err=circular(model,ref)
    jpl[name]=stats(err)
    if err.max()>25: raise RuntimeError("JPL drift over 25 arcsec: "+name)
eph.close()
print(json.dumps({"epochs":len(rows),"epoch":"06:30 UTC / 12:00 IST",
    "ttMinusUtcSeconds":69.184,"swissVersion":swe.version,"swissLahiri":swiss,
    "jplDE440sTropical":jpl,"sectorDifferences":mismatches,
    "limits":"25 arcsec per sample; sector disagreements require review; not a bound between samples"},indent=2))
