"""Research-only numerical ephemeris benchmark; no runtime dependency."""
import hashlib,json,math,statistics,sys
from pathlib import Path
import erfa
import swisseph as swe
import skyfield
from skyfield.api import load,load_file
from skyfield.framelib import ecliptic_frame

sample_path,kernel_path,report_path=sys.argv[1:]
samples=json.loads(Path(sample_path).read_text(encoding="utf-8"))
unique=list({r["utc"]:r for r in samples}.values())
assert len(unique)>=570
kernel=Path(kernel_path)
with kernel.open("rb") as f:
    sha=hashlib.file_digest(f,"sha256").hexdigest()
eph=load_file(str(kernel))
ts=load.timescale(builtin=True)
swe.set_sid_mode(swe.SIDM_LAHIRI)
# DE440s contains planetary system barycentres for the outer planets and Mars.
# Do not mislabel them as planet-centre SPK segments.
bodies={"Sun":10,"Moon":301,"Mercury":199,"Venus":299,"Mars":4,"Jupiter":5,"Saturn":6}
earth=eph[399]
rows=[]
limb_rows=[]
def diff(a,b):return ((a-b+180)%360-180)*3600
for s in unique:
    tt=s["ttDaysSinceJ2000"]
    t=ts.tt_jd(2451545.,tt)
    aya=swe.get_ayanamsa(2451545.+tt)+math.degrees(erfa.nut06a(2451545.,tt)[0])
    observer=earth.at(t)
    reference_angles={}
    for name,target in bodies.items():
        lat,lon,distance=observer.observe(eph[target]).apparent().frame_latlon(ecliptic_frame)
        tropical=lon.degrees%360
        sidereal=(tropical-aya)%360
        reference_angles[name]=(tropical,sidereal)
        p=s["positions"][name]
        q=int(sidereal*108/360)
        row=dict(utc=s["utc"],body=name,naifId=target,tropicalErrorArcsec=diff(p["tropical"],tropical),
            siderealErrorArcsec=diff(p["sidereal"],sidereal),rashiMatch=p["rashi"]==int(sidereal//30)+1,
            nakshatraMatch=p["nakshatra"]==q//4+1,padaMatch=p["pada"]==q%4+1,
            distanceToPadaBoundaryArcsec=abs(sidereal*108/360-round(sidereal*108/360))*12000)
        assert math.isfinite(row["tropicalErrorArcsec"]) and math.isfinite(row["siderealErrorArcsec"])
        rows.append(row)
    sun,moon=reference_angles["Sun"],reference_angles["Moon"]
    elongation=(moon[0]-sun[0])%360
    q=int(moon[1]*108/360)
    ref=dict(tithi=int(elongation/12)+1,karanaIndex=int(elongation/6)+1,nakshatra=q//4+1,pada=q%4+1,yoga=int(((sun[1]+moon[1])%360)*27/360)+1)
    actual={k:s["birthPanchang"][k] for k in ref}
    limb_rows.append(dict(utc=s["utc"],reference=ref,actual=actual,mismatches=[k for k in ref if ref[k]!=actual[k]]))
def summarize(rr):
    errors=sorted(abs(r["siderealErrorArcsec"]) for r in rr)
    return dict(samples=len(rr),maxTropicalArcsec=max(abs(r["tropicalErrorArcsec"]) for r in rr),
        medianSiderealArcsec=statistics.median(errors),p95SiderealArcsec=errors[math.ceil(.95*len(errors))-1],
        maxSiderealArcsec=errors[-1],rashiMismatches=sum(not r["rashiMatch"] for r in rr),
        nakshatraMismatches=sum(not r["nakshatraMatch"] for r in rr),padaMismatches=sum(not r["padaMatch"] for r in rr),
        worst=max(rr,key=lambda r:abs(r["siderealErrorArcsec"])))
summary=dict(source="NASA NAIF DE440s",kernelSha256=sha,kernelBytes=kernel.stat().st_size,
    skyfieldVersion=skyfield.__version__,epochs=len(unique),comparisons=len(rows),
    first=min(r["utc"] for r in unique),last=max(r["utc"] for r in unique),
    reference="Earth-centre apparent ecliptic/equinox of date; independent Swiss mean Lahiri + ERFA nutation",
    bodies={name:summarize([r for r in rows if r["body"]==name]) for name in bodies},
    limitations="Shared TT input; Skyfield apparent reduction; Mars/Jupiter/Saturn system barycentres, not separate planet centres. Lunar nodes, stations, speeds, future births and exact transitions require separate tests.")
summary["birthPanchang"]=dict(samples=len(limb_rows),mismatches={k:sum(k in r["mismatches"] for r in limb_rows) for k in ("tithi","karanaIndex","nakshatra","pada","yoga")},limitations="Independent DE440s angular sectors at shared TT; sunrise vara not included.")
assert len(rows)==7*len(unique)
print(json.dumps(summary,indent=2))
Path(report_path).write_text(json.dumps(dict(summary=summary,records=rows,birthPanchang=limb_rows),indent=2),encoding="utf-8")
eph.close()
