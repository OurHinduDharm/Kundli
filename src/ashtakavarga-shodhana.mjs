// Phaladeepika 24.16–26, V. Subrahmanya Sastri edition.
// Keep the unreduced BAV available for transit use; reductions are separate.
import {calculateAshtakavarga,PLANETS} from "./ashtakavarga.mjs";
const TRINES=[[0,4,8],[1,5,9],[2,6,10],[3,7,11]];
const PAIRS=[[0,7],[1,6],[2,5],[8,11],[9,10]];
export const RASHI_FACTORS=Object.freeze([7,10,8,4,10,5,7,8,9,5,11,12]);
export const GRAHA_FACTORS=Object.freeze({Sun:5,Moon:5,Mars:8,Mercury:5,Jupiter:10,Venus:7,Saturn:5});
function copyPoints(points){
 if(!Array.isArray(points)||points.length!==12||points.some(x=>!Number.isInteger(x)||x<0||x>8))throw new RangeError("Require twelve BAV counts 0–8");
 return points.slice();
}
export function trikonaShodhana(points){
 const out=copyPoints(points);
 for(const ix of TRINES){
  const v=ix.map(i=>out[i]),zeros=v.filter(x=>x===0).length;
  // The two-zero exception takes precedence over the one-zero rule.
  if(zeros>=2){for(const i of ix)out[i]=0;}
  else if(!zeros){const min=Math.min(...v);for(const i of ix)out[i]-=min;}
 }
 return out;
}
export function ekadhipatyaShodhana(points,occupiedSigns){
 const out=copyPoints(points);
 if(!Array.isArray(occupiedSigns)||occupiedSigns.some(v=>!Number.isInteger(v)||v<1||v>12))throw new RangeError("Require occupied signs 1–12");
 const occupied=new Set(occupiedSigns.map(v=>v-1));
 for(const [i,j] of PAIRS){
  if(!out[i]||!out[j]||(occupied.has(i)&&occupied.has(j)))continue;
  if(occupied.has(i)||occupied.has(j)){
   const [a,b]=occupied.has(i)?[i,j]:[j,i];
   out[b]=out[a]>=out[b]?0:out[a];
  }else if(out[i]===out[j])out[i]=out[j]=0;
  else out[i]=out[j]=Math.min(out[i],out[j]);
 }
 return out;
}
export function calculateAshtakavargaShodhana(chart){
 const raw=calculateAshtakavarga(chart);
 const signs=Object.fromEntries(PLANETS.map(id=>[id,chart.graha.find(g=>g.id===id).rashi]));
 const occupied=Object.values(signs); // seven-graha source profile; no ascendant or nodes as planets
 const reductions=Object.fromEntries(PLANETS.map(id=>{
  const trikona=trikonaShodhana(raw.bav[id].points);
  const ekadhipatya=ekadhipatyaShodhana(trikona,occupied);
  const rashiPinda=ekadhipatya.reduce((sum,n,i)=>sum+n*RASHI_FACTORS[i],0);
  const grahaPinda=PLANETS.reduce((sum,g)=>sum+ekadhipatya[signs[g]-1]*GRAHA_FACTORS[g],0);
  return [id,{trikona,ekadhipatya,rashiPinda,grahaPinda,shodhyaPinda:rashiPinda+grahaPinda}];
 }));
 return {raw,profile:"phaladipika-24.16-26-seven-graha-v1",reductions};
}
