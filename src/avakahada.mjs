// Traditional birth-nakshatra attributes, 27-nakshatra convention.
// Muhurta Chintamani, Vivaha 6.25–26 (yoni), 6.29 (gana), 6.34 (nadi).
// Name syllables: selected North Indian Avakahada convention, see research/avakahada.md.
// These labels do not establish personality, health, caste, or marriage suitability.
const LETTERS=[
 "चू चे चो ला","ली लू ले लो","अ ई उ ए","ओ वा वी वू","वे वो का की","कू घ ङ छ",
 "के को हा ही","हू हे हो डा","डी डू डे डो","मा मी मू मे","मो टा टी टू","टे टो पा पी",
 "पू ष ण ठ","पे पो रा री","रू रे रो ता","ती तू ते तो","ना नी नू ने","नो या यी यू",
 "ये यो भा भी","भू धा फा ढा","भे भो जा जी","खी खू खे खो","गा गी गू गे","गो सा सी सू",
 "से सो दा दी","दू थ झ ञ","दे दो चा ची"
].map(x=>x.split(" "));
const DEVA=new Set([1,5,7,8,13,15,17,22,27]);
const MANUSHYA=new Set([2,4,6,11,12,20,21,25,26]);
const YONI=["अश्व","गज","मेष","सर्प","सर्प","श्वान","मार्जार","मेष","मार्जार","मूषक","मूषक","गौ","महिष","व्याघ्र","महिष","व्याघ्र","मृग","मृग","श्वान","वानर","नकुल","वानर","सिंह","अश्व","सिंह","गौ","गज"];
const NADI=["आदि","मध्य","अन्त्य","अन्त्य","मध्य","आदि"];
export function avakahadaFromMoon(moon){
 const {nakshatra,pada,rashi,longitude}=moon??{};
 if(!Number.isInteger(nakshatra)||nakshatra<1||nakshatra>27||!Number.isInteger(pada)||pada<1||pada>4)throw new RangeError("Valid nakshatra and pada required");
 const q=(nakshatra-1)*4+pada-1;
 const expectedRashi=Math.floor(q/9)+1;
 if(rashi!==expectedRashi||!Number.isFinite(longitude)||longitude<q*360/108||longitude>=(q+1)*360/108)throw new RangeError("Inconsistent Moon sector");
 return {method:"avakahada-27-v1",nakshatra,pada,rashi,nameSyllable:LETTERS[nakshatra-1][pada-1],
  gana:DEVA.has(nakshatra)?"देव":MANUSHYA.has(nakshatra)?"मनुष्य":"राक्षस",
  yoni:YONI[nakshatra-1],nadi:NADI[(nakshatra-1)%6]};
}
