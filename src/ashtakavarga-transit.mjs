// Phaladipika 23.16–19: eight equal divisions of each sidereal sign.
// Use the natal target planet's unreduced contribution matrix, not shodhana.
import {PLANETS} from "./ashtakavarga.mjs";
export const KAKSHYA_LORDS=Object.freeze(["Saturn","Jupiter","Mars","Sun","Venus","Mercury","Moon","Lagna"]);
export function ashtakavargaTransit(raw,id,longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Require normalized sidereal longitude [0,360)");
 const rashi=Math.floor(longitude/30)+1,degree=longitude-(rashi-1)*30;
 const kakshyaIndex=Math.floor(degree/3.75),lord=KAKSHYA_LORDS[kakshyaIndex];
 if(!PLANETS.includes(id))return {id,rashi,degree,available:false,reason:"no-classical-bav"};
 if(raw?.reduced!==false||!raw.bav?.[id])throw new TypeError("Unreduced natal BAV required");
 const bav=raw.bav[id].points[rashi-1],sav=raw.sav[rashi-1],mark=raw.bav[id].contributions[lord]?.[rashi-1];
 if(!Number.isInteger(bav)||bav<0||bav>8||!Number.isInteger(sav)||sav<0||sav>56||!(mark===0||mark===1))throw new RangeError("Invalid natal ashtakavarga");
 return {id,rashi,degree,available:true,bav,sav,kakshya:{number:kakshyaIndex+1,lord,startDegree:kakshyaIndex*3.75,endDegree:(kakshyaIndex+1)*3.75,beneficMark:mark===1}};
}
