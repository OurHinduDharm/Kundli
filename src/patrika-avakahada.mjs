import {avakahadaFromMoon} from "./avakahada.mjs";
// Traditional classifications of signs and syllables, not actual social caste,
// personal ability, or a compatibility judgment. MC Vivaha 6.22–23,
// Nirnayasagara 1945 supplementary tables 4–6.
const VARNA=["क्षत्रिय","वैश्य","शूद्र","ब्राह्मण","क्षत्रिय","वैश्य","शूद्र","ब्राह्मण","क्षत्रिय","वैश्य","शूद्र","ब्राह्मण"];
const VASHYA=["चतुष्पद","चतुष्पद","मनुष्य","जलचर","वनचर","मनुष्य","मनुष्य","कीट",null,null,"मनुष्य","जलचर"];
const VARGA=[["अआइईउऊऋॠऌएऐओऔ","गरुड"],["कखगघङ","मार्जार"],["चछजझञ","सिंह"],["टठडढण","श्वान"],["तथदधन","सर्प"],["पफबभम","मूषक"],["यरलव","मृग"],["शषसह","मेष"]];
export function patrikaAvakahada(moon){
 const av=avakahadaFromMoon(moon),degree=moon.longitude-(moon.rashi-1)*30;
 const vashya=moon.rashi===9?(degree<15?"मनुष्य":"चतुष्पद"):moon.rashi===10?(degree<15?"चतुष्पद":"जलचर"):VASHYA[moon.rashi-1];
 const varga=VARGA.find(([initials])=>initials.includes(av.nameSyllable[0]))?.[1]??null;
 return {...av,rashiVarna:VARNA[moon.rashi-1],vashya,nameVarga:varga};
}
