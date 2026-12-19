import test from "node:test";
import assert from "node:assert/strict";
import {patrikaBirthProse,patrikaBirthClock} from "../src/patrika-language.mjs";
import {birthLunarLimbs} from "../src/birth-panchang.mjs";

test("traditional locative Sanskrit birth sentence, without altering names in the engine",()=>{
 const p={paksha:"शुक्ल",tithiName:"त्रयोदशी",yoga:23,karanaName:"कौलव"};
 assert.equal(patrikaBirthProse({month:"पौष",p,vara:{available:true,weekday:4},nakshatra:4,pada:2}),
 "अथ पौषमासे, शुक्लपक्षे, त्रयोदशीतिथौ, गुरुवासरे, रोहिणीनक्षत्रे, द्वितीये पादे, शुभयोगे, कौलवकरणे जन्माभवत्।");
 assert.match(patrikaBirthProse({month:"अधिक आषाढ़",p,vara:{available:true,weekday:2},nakshatra:5,pada:3}),/अधिकाषाढमासे/);
 assert.match(patrikaBirthProse({month:"पौष–माघ (क्षयमासः)",p}),/क्षयमासे \(पौष–माघ\)/);
});
test("all 60 karanas, 30 tithis, 27 nakshatras and yogas remain represented",()=>{
 for(let i=0;i<108;i++){
  const p=birthLunarLimbs({angle:kind=>kind==="Tithi"?(i%60+.5)*6:kind==="Yoga"?(i%27+.5)*360/27:(i+.5)*360/108});
  const prose=patrikaBirthProse({month:"चैत्र",p,vara:{available:true,weekday:i%7},nakshatra:p.nakshatra,pada:p.pada});
  assert.doesNotMatch(prose,/अनुपलब्धम्/);
  assert.match(prose,/पक्षे.*तिथौ.*वासरे.*नक्षत्रे.*पादे.*योगे.*करणे/);
 }
});
test("unavailable limbs stay unavailable; noon, midnight and seconds remain explicit",()=>{
 assert.match(patrikaBirthProse({}),/अनुपलब्धम्/);
 assert.equal(patrikaBirthClock("12:00:00"),"12:00 मध्याह्न");
 assert.equal(patrikaBirthClock("00:00:00"),"12:00 मध्यरात्रि");
 assert.equal(patrikaBirthClock("13:05:06"),"01:05:06 अपराह्ण");
});
