import test from "node:test";
import assert from "node:assert/strict";
import {presentRemedies,REMEDY_CATEGORIES,REMEDY_LEVELS,GRAHA_SAMIDHA} from "../src/remedy-presentation.mjs";
const fixture={id:"r",graha:"Rahu",purpose:"shanti",reason:"matched",sources:["source"],options:[{type:"stotra",name:"स्तोत्र",scope:"optional"},{type:"dakshina-reference",name:"लौह",scope:"reference",source:"दक्षिणा"}]};
test("six evidenced categories and three ordered levels; only populated groups are visible",()=>{
 assert.deepEqual(REMEDY_CATEGORIES.map(c=>c.id),["mantra","dana","puja","herbal","ritual","conduct"]);assert.ok(REMEDY_CATEGORIES.every(c=>c.source));assert.equal(REMEDY_LEVELS.length,3);
 const v=presentRemedies([fixture,fixture]);assert.deepEqual(v.levels.map(l=>l.id),["daily","observance"]);
 assert.equal(v.levels[0].categories[0].items.length,1);
 const item=v.levels[1].categories[0].items[0];assert.equal(item.kind,"reference-only");assert.deepEqual(item.sources,["source","दक्षिणा"]);
 assert.deepEqual(presentRemedies([]).levels,[]);
});
test("unknown type, missing source and strengthening are never presented",()=>{
 for(const x of [{...fixture,purpose:"strengthening"},{...fixture,sources:[]},{...fixture,options:[{type:"gem",name:"रत्न",scope:"x"},{type:"yantra",name:"यन्त्र",scope:"x"},{type:"vastu",name:"वास्तु",scope:"x"},{type:"root",name:"मूल",scope:"x"},{type:"herbal",name:"स्नान",scope:"x"},{type:"stotra",name:"स्तोत्र"}]}]){
 assert.deepEqual(presentRemedies([x]).levels,[]);
 }
});
test("samidha order matches the nine-graha ritual reference",()=>{
 assert.deepEqual(Object.values(GRAHA_SAMIDHA),["अर्क","पलाश","खदिर","अपामार्ग","पिप्पल","उदुम्बर","शमी","दूर्वा","कुश"]);
});
