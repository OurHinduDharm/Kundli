import sys,json,datetime,erfa
samples=json.load(open(sys.argv[1],encoding="utf-8"))
errors=[]
for r in samples:
    d=datetime.datetime.fromisoformat(r["utc"].replace("Z","+00:00"))
    fraction=(d.hour*3600+d.minute*60+d.second+d.microsecond/1e6)/86400
    reference=float(erfa.dat(d.year,d.month,d.day,fraction))
    errors.append(abs(r["tai"]-reference))
assert len(samples)>7300
assert max(errors)<1e-8
print(json.dumps({"samples":len(errors),"ERFA":erfa.__version__,"maxTAIUTCdifferenceSeconds":max(errors),"scope":"ordinary historical UTC labels; not civil-clock or subdaily EOP accuracy certification"},indent=2))
