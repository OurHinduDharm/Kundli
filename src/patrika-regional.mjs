// Named lunar years are distinct from the continuously changing Jovian year.
// Southern Chaitradi usage: Prabhava = Shaka 1909, cycle of sixty.
// Northern annual names require a reviewed regional annual reference; do not
// extend one known name by a simple modulo because names can be skipped.
const NAMES=Object.freeze("प्रभव विभव शुक्ल प्रमोद प्रजापति अङ्गिरा श्रीमुख भाव युवा धाता ईश्वर बहुधान्य प्रमाथी विक्रम वृष चित्रभानु सुभानु तारण पार्थिव व्यय सर्वजित् सर्वधारी विरोधी विकृति खर नन्दन विजय जय मन्मथ दुर्मुख हेमलम्बी विलम्बी विकारी शार्वरी प्लव शुभकृत् शोभकृत् क्रोधी विश्वावसु पराभव प्लवङ्ग कीलक सौम्य साधारण विरोधकृत् परिधावी प्रमादी आनन्द राक्षस अनल पिङ्गल कालयुक्त सिद्धार्थी रौद्र दुर्मति दुन्दुभि रुधिरोद्गारी रक्ताक्ष क्रोधन क्षय".split(" "));
const NORTH=Object.freeze({2083:"रौद्र"});
export function patrikaRegional({style,masa,eras}){
 if(!["north","south"].includes(style))throw new RangeError("Select regional style");
 const month=masa?.available?(masa.kshaya?masa.birthMonth+" (क्षयमासः)":style==="south"?masa.amanta:masa.purnimanta):null;
 let samvatsara=null;
 if(eras?.available&&Number.isInteger(eras.shaka)&&Number.isInteger(eras.vikram)&&eras.vikram-eras.shaka===135){
  samvatsara=style==="north"?(NORTH[eras.vikram]??null):NAMES[((eras.shaka+11)%60+60)%60];
 }
 return {month,samvatsara};
}
