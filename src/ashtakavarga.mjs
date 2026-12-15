// Varahamihira, Brihat Jataka 9.1–7 (source-specific, unreduced).
// Contributor order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna.
// Counts denote auspicious marks irrespective of bindu/rekha terminology.
export const PLANETS=Object.freeze(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"]);
export const CONTRIBUTORS=Object.freeze([...PLANETS,"Lagna"]);
export const EXPECTED_TOTALS=Object.freeze({"Sun":48,"Moon":49,"Mars":39,"Mercury":54,"Jupiter":56,"Venus":52,"Saturn":39});
const raw={
 Sun:[[1,2,4,7,8,9,10,11],[3,6,10,11],[1,2,4,7,8,9,10,11],[3,5,6,9,10,11,12],[5,6,9,11],[6,7,12],[1,2,4,7,8,9,10,11],[3,4,6,10,11,12]],
 Moon:[[3,6,7,8,10,11],[1,3,6,7,10,11],[2,3,5,6,9,10,11],[1,3,4,5,7,8,10,11],[1,4,7,8,10,11,12],[3,4,5,7,9,10,11],[3,5,6,11],[3,6,10,11]],
 Mars:[[3,5,6,10,11],[3,6,11],[1,2,4,7,8,10,11],[3,5,6,11],[6,10,11,12],[6,8,11,12],[1,4,7,8,9,10,11],[1,3,6,10,11]],
 Mercury:[[5,6,9,11,12],[2,4,6,8,10,11],[1,2,4,7,8,9,10,11],[1,3,5,6,9,10,11,12],[6,8,11,12],[1,2,3,4,5,8,9,11],[1,2,4,7,8,9,10,11],[1,2,4,6,8,10,11]],
 Jupiter:[[1,2,3,4,7,8,9,10,11],[2,5,7,9,11],[1,2,4,7,8,10,11],[1,2,4,5,6,9,10,11],[1,2,3,4,7,8,10,11],[2,5,6,9,10,11],[3,5,6,12],[1,2,4,5,6,7,9,10,11]],
 Venus:[[8,11,12],[1,2,3,4,5,8,9,11,12],[3,5,6,9,11,12],[3,5,6,9,11],[5,8,9,10,11],[1,2,3,4,5,8,9,10,11],[3,4,5,8,9,10,11],[1,2,3,4,5,8,9,11]],
 Saturn:[[1,2,4,7,8,10,11],[3,6,11],[3,5,6,10,11,12],[6,8,9,10,11,12],[5,6,11,12],[6,11,12],[3,5,6,11],[1,3,4,6,10,11]]
};
export const BENEFIC_PLACES=Object.freeze(Object.fromEntries(Object.entries(raw).map(([id,rows])=>[id,Object.freeze(Object.fromEntries(CONTRIBUTORS.map((c,i)=>[c,Object.freeze(rows[i])])))])));
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function sign(value){
 if(!Number.isInteger(value)||value<1||value>12)throw new RangeError("Require sidereal rashi 1–12");
 return value;
}
export function calculateAshtakavarga(chart){
 if(!Array.isArray(chart?.graha))throw new TypeError("Birth chart required");
 const birth={Lagna:sign(chart.lagna?.rashi)};
 for(const id of PLANETS){
  const matches=chart.graha.filter(g=>g.id===id);
  if(matches.length!==1)throw new RangeError("Exactly one natal "+id+" required");
  birth[id]=sign(matches[0].rashi);
 }
 const bav={};
 for(const id of PLANETS){
  const contributions=Object.fromEntries(CONTRIBUTORS.map(c=>{
   const marks=Array(12).fill(0);
   for(const house of BENEFIC_PLACES[id][c])marks[(birth[c]+house-2)%12]=1;
   return [c,marks];
  }));
  const points=Array.from({length:12},(_,i)=>sum(CONTRIBUTORS.map(c=>contributions[c][i])));
  const total=sum(points);
  if(total!==EXPECTED_TOTALS[id])throw new Error("Ashtakavarga invariant violated: "+id);
  bav[id]={points,total,contributions};
 }
 const sav=Array.from({length:12},(_,i)=>sum(PLANETS.map(id=>bav[id].points[i])));
 return {profile:"brihat-jataka-9.1-7-unreduced-v1",source:"बृहज्जातक ९.१–७",rashiOrder:"Aries-to-Pisces",bav,sav,total:sum(sav),reduced:false};
}
