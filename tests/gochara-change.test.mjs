import test from "node:test";
import assert from "node:assert/strict";
import {gocharaTiming,compareGocharaSnapshots} from "../src/gochara-change.mjs";
import {previousGocharaDate} from "../src/gochara-epoch.mjs";
const defaults={Sun:5,Moon:25,Mars:35,Mercury:55,Jupiter:75,Venus:105,Saturn:145,Rahu:165,Ketu:345};
function sky(date,overrides={},model="Mean"){
 return {utc:date+"T06:30:00.000Z",nodeModel:model,graha:Object.entries({...defaults,...overrides}).map(([id,longitude])=>({id:id==="Rahu"||id==="Ketu"?model+id:id,name:id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra:Math.floor(longitude*27/360)+1,retrograde:id==="Saturn"}))};
}
const first="2027-01-01",second="2027-01-02";
const timing=(chart,id)=>gocharaTiming(chart).find(t=>t.id===id);
test("PD 26.25 spatial assignments, retrograde order and no invented Ketu rule",()=>{
 const result=gocharaTiming(sky(first));
 assert.deepEqual(result.map(t=>[t.id,t.status]),[["Sun","emphasized"],["Moon","emphasized"],["Mars","emphasized"],["Mercury","all"],["Jupiter","emphasized"],["Venus","emphasized"],["Saturn","emphasized"],["Rahu","all"],["Ketu","unavailable"]]);
 assert.equal(timing(sky(first,{Saturn:132}),"Saturn").status,"other");
 assert.equal(timing(sky(first,{Sun:15}),"Sun").status,"other");
 assert.equal(timing(sky(first,{},"True"),"Rahu").status,"all");
});
test("conservative sign-third boundary margin, with exact and wrap boundaries",()=>{
 for(const d of [0,10,20,30,359.999,10+20/3600,20-20/3600])assert.equal(timing(sky(first,{Sun:d}),"Sun").status,"uncertain",String(d));
 assert.equal(timing(sky(first,{Sun:10-26/3600}),"Sun").status,"emphasized");
 assert.equal(timing(sky(first,{Sun:10+26/3600}),"Sun").status,"other");
 assert.equal(timing(sky(first,{Mercury:50}),"Mercury").status,"all");
 assert.equal(timing(sky(first,{Ketu:0}),"Ketu").status,"unavailable");
});
test("identical sectors produce no invented changes",()=>{
 assert.deepEqual(compareGocharaSnapshots(sky(first),sky(second),{birthRashi:1}),{changes:[],withheld:[]});
});
test("sign, Moon nakshatra, personal Tara, vedha and spatial emphasis compare only endpoint evidence",()=>{
 const a=sky(first),b=sky(second,{Moon:39,Sun:12});
 const general=compareGocharaSnapshots(a,b,{birthRashi:1});
 assert.ok(general.changes.some(c=>c.kind==="rashi"&&c.id==="Moon"&&c.from===1&&c.to===2));
 assert.ok(general.changes.some(c=>c.kind==="nakshatra"&&c.from===2&&c.to===3));
 assert.ok(general.changes.some(c=>c.kind==="vedha"&&c.id==="Moon"));
 assert.ok(general.changes.some(c=>c.kind==="timing"&&c.id==="Sun"&&c.from==="emphasized"&&c.to==="other"));
 assert.ok(!general.changes.some(c=>c.kind==="tara"));
 const full=compareGocharaSnapshots(a,b,{natal:sky("1992-07-29")});
 assert.deepEqual(full.changes.filter(c=>c.kind!=="tara"),general.changes);
 assert.ok(full.changes.some(c=>c.kind==="tara"));
});
test("uncertain sign and Moon nakshatra suppress the dependent comparisons",()=>{
 const a=sky(first),b=sky(second,{Moon:40,Sun:10,Mars:30});
 const result=compareGocharaSnapshots(a,b,{natal:sky("1992-07-29")});
 assert.ok(result.withheld.includes("rashi")&&result.withheld.includes("vedha")&&result.withheld.includes("nakshatra")&&result.withheld.includes("tara")&&result.withheld.includes("timing"));
 assert.ok(!result.changes.some(c=>["vedha","nakshatra","tara"].includes(c.kind)||c.kind==="rashi"&&c.id==="Mars"||c.kind==="timing"&&c.id==="Sun"));
});
test("comparison rejects wrong epochs, mixed models, pre-birth and malformed positions",()=>{
 const a=sky(first),b=sky(second),ref={birthRashi:1};
 assert.throws(()=>compareGocharaSnapshots(a,sky("2027-01-03"),ref));
 assert.throws(()=>compareGocharaSnapshots(a,sky(second,{},"True"),ref));
 assert.throws(()=>compareGocharaSnapshots(a,{...b,utc:second+"T07:00:00.000Z"},ref));
 assert.throws(()=>compareGocharaSnapshots(a,b,{natal:sky(second)}));
 assert.throws(()=>compareGocharaSnapshots(a,b,{...ref,natal:sky("1992-07-29")}));
 const bad=sky(first);bad.graha[0].rashi=2;
 assert.throws(()=>gocharaTiming(bad));
 const mixed=sky(first);mixed.graha[7].id="TrueRahu";
 assert.throws(()=>gocharaTiming(mixed));
});
test("previous covered date validation, year boundary and leap day",()=>{
 assert.equal(previousGocharaDate("2026-01-01"),null);
 assert.equal(previousGocharaDate("2027-01-01"),"2026-12-31");
 assert.equal(previousGocharaDate("2028-03-01"),"2028-02-29");
 assert.throws(()=>previousGocharaDate("2027-02-29"));
 assert.throws(()=>previousGocharaDate("2041-01-01"));
});
