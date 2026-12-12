import test from "node:test";
import assert from "node:assert/strict";
import {analyzeNeechaBhanga} from "../src/neecha-bhanga.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const chart=(asc,signs)=>({lagna:{rashi:asc},graha:ids.map(id=>({id,rashi:signs[id]??1,longitude:((signs[id]??1)-1)*30+7}))});
const fixtures=[
 ["Sun",7,"Venus","Mars"],["Moon",8,"Mars","Venus"],["Mars",4,"Moon","Saturn"],
 ["Mercury",12,"Jupiter","Mercury"],["Jupiter",10,"Saturn","Moon"],["Venus",6,"Mercury","Jupiter"],["Saturn",1,"Mars","Venus"]
];
const aspects={Sun:[7],Moon:[7],Mars:[4,7,8],Mercury:[7],Jupiter:[5,7,9],Venus:[7],Saturn:[3,7,10]};
test("all seven: exhaustive ascendant and lord signs, fixed physical identity of Moon and target",()=>{
 let count=0;
 for(const [id,deb,low,high] of fixtures)for(let asc=1;asc<=12;asc++)for(let a=1;a<=12;a++)for(let b=1;b<=12;b++)for(const moon of [1,5,9]){
  const signs={Moon:moon,[low]:a,[high]:b,[id]:deb};
  const c=chart(asc,signs),before=JSON.stringify(c);
  const r=analyzeNeechaBhanga(c).find(x=>x.graha===id);
  const l=signs[low],h=signs[high],m=signs.Moon;
  const expected=[];
  const bases=s=>[...( (s-asc+12)%3===0?["lagna"]:[]),...((s-m+12)%3===0?["moon"]:[])];
  if(bases(l).length)expected.push("neecha-lord-kendra");
  if(bases(h).length)expected.push("uchcha-lord-kendra");
  if((h-l+12)%3===0)expected.push("mutual-kendra");
  if(aspects[low].includes((deb-l+12)%12+1))expected.push("dispositor-aspect");
  assert.deepEqual(r.conditions.map(x=>x.id),expected);
  assert.equal(r.status,expected.length?"present":"no-reviewed-match");
  assert.equal(r.rashi,deb);assert.equal(r.neechaLord,low);assert.equal(r.uchchaLord,high);
  for(const v of r.conditions.filter(v=>v.bases))assert.deepEqual(v.bases,bases(signs[v.lord]));
  assert.equal(JSON.stringify(c),before);count++;
 }
 assert.equal(count,36288);
});
test("no cancellation by arbitrary conjunction or absence of debilitation; invalid input rejected",()=>{
 const c=chart(1,{Sun:7,Moon:2,Venus:3,Mars:5,Saturn:10});
 const r=analyzeNeechaBhanga(c).find(x=>x.graha==="Sun");
 // Venus in Gemini is not in a kendra from Aries/Taurus; Mars in Leo is
 // kendra from Taurus, so the independent exaltation-lord condition applies.
 assert.deepEqual(r.conditions.map(x=>x.id),["uchcha-lord-kendra"]);
 const n=chart(2,{Sun:7,Moon:2,Venus:3,Mars:4});
 assert.equal(analyzeNeechaBhanga(n).find(x=>x.graha==="Sun").status,"no-reviewed-match");
 assert.equal(analyzeNeechaBhanga(chart(2,{Sun:1})).some(x=>x.graha==="Sun"),false);
 assert.throws(()=>analyzeNeechaBhanga({...c,graha:c.graha.slice(1)}));
 assert.throws(()=>analyzeNeechaBhanga({...c,graha:[...c.graha,c.graha[0]]}));
});
