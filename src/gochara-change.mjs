import {gocharaAsta} from "./gochara-modifiers.mjs";
import {transitBoundaryReview,TRANSIT_REVIEW_ARCSEC} from "./gochara-boundary.mjs";
import {analyzeDailyGochara,analyzeDailyGocharaByRashi,FAVORABLE} from "./daily-gochara.mjs";

const IDS=Object.keys(FAVORABLE);
const preferred=Object.freeze({Sun:0,Mars:0,Jupiter:1,Venus:1,Moon:2,Saturn:2,Mercury:"all",Rahu:"all",Ketu:null});
const canonical=id=>id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,"");
function checkedSky(chart){
 if(!["Mean","True"].includes(chart?.nodeModel)||chart?.graha?.length!==9)throw new RangeError("Nine grahas and consistent node model required");
 const map=new Map();
 for(const g of chart.graha){
  const id=canonical(g.id);
  if(!IDS.includes(id)||map.has(id)||((id==="Rahu"||id==="Ketu")&&g.id!==chart.nodeModel+id)||!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||g.rashi!==Math.floor(g.longitude/30)+1||!Number.isInteger(g.nakshatra)||g.nakshatra<1||g.nakshatra>27||g.longitude<(g.nakshatra-1)*360/27||g.longitude>=g.nakshatra*360/27)throw new RangeError("Inconsistent transit position");
  map.set(id,g);
 }
 return map;
}
// Phaladipika 26.25: spatial sign thirds, not thirds of elapsed time;
// retrograde motion does not reverse their order. Outside the preferred
// portion is not a denial of the basic result. No Ketu rule is inferred.
export function gocharaTiming(chart){
 const sky=checkedSky(chart),review=transitBoundaryReview(chart);
 return IDS.map(id=>{
  const g=sky.get(id),p=preferred[id];
  const offset=g.longitude-(g.rashi-1)*30;
  const nearThird=[10,20].some(x=>Math.abs(offset-x)*3600<=TRANSIT_REVIEW_ARCSEC);
  const uncertain=review.byId[id].rashi||(typeof p==="number"&&nearThird);
  return {id,preferred:p,third:uncertain?null:Math.floor(offset/10),
   status:p===null?"unavailable":uncertain?"uncertain":p==="all"?"all":Math.floor(offset/10)===p?"emphasized":"other"};
 });
}
function instant(chart){
 const epoch=Date.parse(chart.utc);
 if(!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(11)!=="06:30:00.000Z")throw new RangeError("Noon IST snapshot required");
 return epoch;
}
const vedhaKey=r=>JSON.stringify([r.vedha.status,r.vedha.blockers,r.vedha.nodeCandidates]);
// Compare endpoints only, not every event between them. Use the same real
// natal reference (or the same explicitly selected Moon sign) at both ends.
export function compareGocharaSnapshots(previous,current,{birthRashi,natal}){
 const a=checkedSky(previous),b=checkedSky(current);
 if(previous.nodeModel!==current.nodeModel||instant(current)-instant(previous)!==86400000)throw new RangeError("Consecutive same-model noon snapshots required");
 if(natal&&birthRashi!==undefined)throw new RangeError("Select one birth reference");
 if(natal&&(!Number.isFinite(Date.parse(natal.utc))||Date.parse(natal.utc)>instant(previous)))throw new RangeError("A comparison must be after birth");
 const analyze=sky=>natal?analyzeDailyGochara(natal,sky):analyzeDailyGocharaByRashi(birthRashi,sky);
 const x=analyze(previous),y=analyze(current),rx=transitBoundaryReview(previous),ry=transitBoundaryReview(current);
 const tx=gocharaTiming(previous),ty=gocharaTiming(current),changes=[],withheld=new Set();
 for(const id of IDS){
  if(rx.byId[id].rashi||ry.byId[id].rashi)withheld.add("rashi");
  else if(a.get(id).rashi!==b.get(id).rashi)changes.push({kind:"rashi",id,from:a.get(id).rashi,to:b.get(id).rashi});
 }
 if(rx.taraSensitive||ry.taraSensitive){
  withheld.add("nakshatra");if(natal)withheld.add("tara");
 }else{
  if(a.get("Moon").nakshatra!==b.get("Moon").nakshatra)changes.push({kind:"nakshatra",id:"Moon",from:a.get("Moon").nakshatra,to:b.get("Moon").nakshatra});
  if(natal&&x.tara.index!==y.tara.index)changes.push({kind:"tara",id:"Moon",from:x.tara.name,to:y.tara.name});
 }
 if(rx.signSensitive||ry.signSensitive)withheld.add("vedha");
 else for(let i=0;i<x.rows.length;i++){
  const old=x.rows[i],now=y.rows[i];
  if(vedhaKey(old)!==vedhaKey(now))changes.push({kind:"vedha",id:old.id,from:old.vedha,to:now.vedha});
 }
 for(let i=0;i<tx.length;i++){
  const old=tx[i],now=ty[i];
  if(old.preferred===null||old.preferred==="all")continue;
  if(old.status==="uncertain"||now.status==="uncertain")withheld.add("timing");
  else if(old.status!==now.status)changes.push({kind:"timing",id:old.id,from:old.status,to:now.status});
 }
 const ax=gocharaAsta(previous),ay=gocharaAsta(current);
 for(let i=0;i<ax.length;i++){
  if(ax[i].status==="uncertain"||ay[i].status==="uncertain")withheld.add("asta");
  else if(ax[i].status!==ay[i].status)changes.push({kind:"asta",id:ax[i].id,from:ax[i].status,to:ay[i].status});
 }
 return {changes,withheld:[...withheld]};
}
