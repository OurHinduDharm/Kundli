import test from "node:test";
import assert from "node:assert/strict";
import {patrikaRegional} from "../src/patrika-regional.mjs";
import {patrikaAvakahada} from "../src/patrika-avakahada.mjs";
const eras={available:true,vikram:2083,shaka:1948};
const masa={available:true,amanta:"मार्गशीर्ष",purnimanta:"पौष"};
test("selected regional calendar; do not invent northern historic names",()=>{
 assert.deepEqual(patrikaRegional({style:"north",masa,eras}),{month:"पौष",samvatsara:"रौद्र"});
 assert.deepEqual(patrikaRegional({style:"south",masa,eras}),{month:"मार्गशीर्ष",samvatsara:"पराभव"});
 assert.equal(patrikaRegional({style:"south",eras:{available:true,vikram:2082,shaka:1947}}).samvatsara,"विश्वावसु");
 assert.equal(patrikaRegional({style:"south",eras:{available:true,vikram:2084,shaka:1949}}).samvatsara,"प्लवङ्ग");
 assert.equal(patrikaRegional({style:"north",eras:{available:true,vikram:2084,shaka:1949}}).samvatsara,null);
 assert.equal(patrikaRegional({style:"south",eras:null}).samvatsara,null);
 assert.throws(()=>patrikaRegional({style:"other"}));
});
const moon=longitude=>{const q=Math.floor(longitude*108/360);return {longitude,rashi:Math.floor(longitude/30)+1,nakshatra:Math.floor(q/4)+1,pada:q%4+1};};
test("all 108 sectors, two exact half-sign boundaries, eight name classes",()=>{
 const classes=new Set();
 for(let q=0;q<108;q++){
  const a=patrikaAvakahada(moon((q+.5)*360/108));assert.ok(a.vashya&&a.rashiVarna&&a.nameVarga);classes.add(a.nameVarga);
 }
 assert.equal(classes.size,8);
 for(const [lon,expected] of [[254.999,"मनुष्य"],[255,"चतुष्पद"],[284.999,"चतुष्पद"],[285,"जलचर"]])assert.equal(patrikaAvakahada(moon(lon)).vashya,expected);
 assert.equal(patrikaAvakahada(moon(95)).rashiVarna,"ब्राह्मण");
 assert.equal(patrikaAvakahada(moon(0)).nameVarga,"सिंह");
});
