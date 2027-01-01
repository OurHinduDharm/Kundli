import assert from "node:assert/strict";
import {chromium} from "playwright-core";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",headless:true,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 const errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 await page.goto(pathToFileURL(path.resolve("preview/index.html")).href);
 assert.equal(await page.locator(".kundli-hero h1").textContent(),"जन्म कुण्डली");

 // A third-party frame must not initialize the public Kundli UI even with no referrer.
 const foreign=await browser.newPage({viewport:{width:360,height:800}});
 await foreign.route("https://unauthorized.example/embed",route=>route.fulfill({contentType:"text/html",body:'<!doctype html><iframe src="https://ourhindudharm.github.io/Kundli/" referrerpolicy="no-referrer"></iframe>'}));
 await foreign.route("https://ourhindudharm.github.io/Kundli/**",route=>{
  const file=new URL(route.request().url()).pathname.split("/").pop()||"index.html";
  const types={"index.html":"text/html; charset=utf-8","style.css":"text/css","bundle.js":"application/javascript","devanagari-5.3.2.woff2":"font/woff2"};
  return Object.hasOwn(types,file)?route.fulfill({contentType:types[file],body:readFileSync("preview/"+file)}):route.abort();
 });
 await foreign.goto("https://unauthorized.example/embed");
 const foreignFrame=foreign.frameLocator("iframe");
 await foreignFrame.getByRole("link",{name:"OurHinduDharm पर देखें"}).waitFor();
 assert.equal(await foreignFrame.locator("#birth-form").count(),0);
 assert.equal(foreign.url(),"https://unauthorized.example/embed");
 await foreign.close();

 assert.ok(await page.evaluate(async()=>{await document.fonts.ready;const faces=await document.fonts.load('600 18px "OHD Devanagari"',"जन्म कुण्डली");return faces.length>0&&faces.every(f=>f.status==="loaded");}),"self-hosted Devanagari font loads");
 // FontFaceSet.load only confirms loading, not that visible text actually uses it.
 const fontSession=await page.context().newCDPSession(page);
 await fontSession.send("DOM.enable");
 await fontSession.send("CSS.enable");
 const assertRenderedDevanagari=async selector=>{
  await page.locator(selector).first().waitFor({state:"visible"});
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(resolve));});
  const {root}=await fontSession.send("DOM.getDocument");
  const {nodeId}=await fontSession.send("DOM.querySelector",{nodeId:root.nodeId,selector});
  assert.ok(nodeId,selector+" exists");
  const {fonts}=await fontSession.send("CSS.getPlatformFontsForNode",{nodeId});
  assert.ok(fonts.some(f=>f.isCustomFont&&f.glyphCount>0&&/Noto Sans Devanagari/i.test(f.familyName)),selector+" uses packaged Devanagari glyphs: "+JSON.stringify(fonts));
 };
 await assertRenderedDevanagari(".kundli-hero h1");
 assert.equal(await page.locator(".knowledge-grid blockquote[lang=sa]").count(),2);
 assert.equal(await page.locator(".verse-source").count(),2);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"knowledge content does not overflow");
 const classical=page.locator(".classical-reading");
 assert.equal(await classical.getAttribute("open"),null,"classical reading collapsed initially");
 assert.equal(await classical.locator("blockquote").first().isVisible(),false);
 assert.ok(await page.locator("#kundli-purpose").isVisible());
 const guide=classical;
 await guide.locator("summary").click();
 assert.equal(await guide.getAttribute("open"),"");
 assert.ok(await guide.locator("blockquote").first().isVisible());
 await guide.locator("summary").click();

 // The sign-only entry works before entering any birth details.
 const rashiOnly=page.locator("#rashi-gochara-output");
 assert.equal(await page.locator("#rashi-gochara-sign option").count(),13);
 assert.equal(await page.locator("#current-gochara a.gochara-personal-link").getAttribute("href"),"#birth-form");
 assert.equal(await page.locator(".kundli-back-top").count(),1);
 assert.equal(await page.locator("#patrika-name").inputValue(),"");
 assert.equal(await page.locator("#date").inputValue(),"");
 await page.locator("#rashi-gochara-run").click();
 assert.match(await page.locator("#rashi-gochara-status").textContent(),/जन्मराशि चुनें/);
 await page.locator("#rashi-gochara-sign").selectOption("1");
 await page.locator("#rashi-gochara-date").fill("2026-12-12");
 await page.locator("#rashi-gochara-run").click();
 assert.equal(await rashiOnly.locator(".gochara-phal h4").textContent(),"गोचर फल-सार");
 assert.match(await rashiOnly.locator(".gochara-changes").innerText(),/11-12-2026 से 12-12-2026/);
 assert.doesNotMatch(await rashiOnly.locator(".gochara-changes").innerText(),/जन्म नक्षत्र से तारा/);
 assert.deepEqual(await rashiOnly.locator(".gochara-phal-group h5").allTextContents(),["चन्द्रमा का दैनिक विचार","वर्तमान गोचर","दीर्घकालिक गोचर"]);
 assert.equal(await rashiOnly.locator(".gochara-phal-group li").count(),8);
 assert.equal(await rashiOnly.locator(".gochara-practice h5").textContent(),"आज का सरल उपाय");
 const rashiDetail=rashiOnly.locator(".gochara-evidence");
 assert.equal(await rashiDetail.getAttribute("open"),null);
 assert.equal(await rashiDetail.locator(".gochara-timing").getAttribute("open"),null);
 assert.equal(await rashiDetail.locator(".gochara-modifiers").getAttribute("open"),null);
 assert.equal(await rashiDetail.locator(".gochara-modifiers li").count(),7);
 assert.equal(await rashiDetail.locator(":scope > .table-wrap tbody tr").count(),9);
 assert.equal(await rashiDetail.locator(":scope > .table-wrap").isVisible(),false);
 await rashiDetail.locator(":scope > summary").click();
 assert.match(await rashiOnly.innerText(),/जन्मराशि: मेष.*गोचर चन्द्र:/);
 assert.doesNotMatch(await rashiOnly.innerText(),/ · तारा:|चयनित दिन की दशा:/);
 assert.equal(await rashiOnly.locator("#gochara-ashtakavarga").count(),0);
 assert.match(await page.locator("#rashi-gochara-status").textContent(),/12-12-2026.*दोपहर 12 बजे/);
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"sign-only gochara mobile overflow");
 await page.locator("#rashi-gochara-node").selectOption("True");
 assert.equal(await rashiOnly.locator("tbody tr").count(),0);
 await page.locator("#rashi-gochara-run").click();
 assert.equal(await rashiOnly.locator("tbody tr").count(),9);
 assert.match(await page.locator("#rashi-gochara-status").textContent(),/स्पष्ट राहु-केतु/);
 await page.locator("#rashi-gochara-sign").selectOption("");
 assert.equal(await rashiOnly.locator("tbody tr").count(),0);
 await page.locator("#rashi-gochara-node").selectOption("Mean");

 // Mobile native change-only events and restored form state must synchronize.
 const period=page.locator("#clock-period"),nextDay=page.locator("#clock-next-day");
 const chooseTime=async value=>{
  const [h,m,s="00"]=value.split(":");
  await page.locator("#clock-hour").selectOption(String(Number(h)));
  await page.locator("#clock-minute").selectOption(m);
  await page.locator("#clock-second").selectOption(s);
 };
 assert.equal(await page.locator("#clock-hour option").count(),13);
 assert.equal(await page.locator("#clock-minute option").count(),61);
 assert.equal(await page.locator("#clock-second option").count(),60);
 assert.equal(await page.locator("#clock-second").inputValue(),"00");
 assert.deepEqual(await period.locator("option").evaluateAll(options=>options.map(o=>[o.value,o.textContent])),[["AM","AM"],["PM","PM"]]);
 assert.equal(await period.inputValue(),"AM");
 assert.equal(await nextDay.isEnabled(),true);
 assert.equal(await nextDay.isChecked(),false);
 assert.equal(await page.locator("#clock-hour").evaluate(e=>e.validity.valueMissing),true);
 assert.equal(await page.locator("#clock-minute").evaluate(e=>e.validity.valueMissing),true);
 await page.locator("#date").fill("1996-07-28");
 await chooseTime("12:55");
 await period.evaluate(el=>{el.value="AM";el.dispatchEvent(new Event("change",{bubbles:true}));});
 assert.equal(await nextDay.isEnabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/28-07-1996 · 12:55 AM/);
 const box=await nextDay.boundingBox(),label=await page.locator(".birth-next-day").boundingBox();
 assert.ok(box.width>=20&&box.width<=24&&box.height>=20&&box.height<=24);
 assert.ok(label.height>=44);
 await page.locator(".birth-next-day span").tap();
 assert.equal(await nextDay.isChecked(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 12:55 AM/);
 await page.locator("#clock-minute").selectOption("");
 assert.equal(await page.locator("#clock-normalized").textContent(),"");
 assert.equal(await page.locator("#clock-minute").evaluate(e=>e.validity.valueMissing),true);
 await chooseTime("12:55:30");
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 12:55:30 AM/);
 await period.evaluate(el=>{el.value="PM";window.dispatchEvent(new Event("pageshow"));});
 assert.equal(await nextDay.isDisabled(),true);
 assert.equal(await nextDay.isChecked(),false);
 await period.evaluate(el=>{el.value="AM";window.dispatchEvent(new Event("pageshow"));});
 assert.equal(await nextDay.isEnabled(),true);
 await page.locator("#clear-birth").click();

 // Example must replace personal details as well as birth fields.
 if(!await page.locator(".patrika-personal").evaluate(e=>e.open))await page.locator(".patrika-personal summary").click();
 await page.locator("#patrika-gotra").fill("EXAMPLE_CLEAR_GOTRA");
 await page.locator("#patrika-father").fill("EXAMPLE_CLEAR_FATHER");
 await page.locator("#patrika-mother").fill("EXAMPLE_CLEAR_MOTHER");
 await page.locator(".patrika-personal summary").click();
 // Single 12-hour clock: noon, midnight, explicit next-day and identical birth instant.
 await page.locator("#example").click();
 for(const id of ["patrika-gotra","patrika-father","patrika-mother"])assert.equal(await page.locator("#"+id).inputValue(),"");
 assert.doesNotMatch(await page.locator("#patrika-values").textContent(),/EXAMPLE_CLEAR_/);
 assert.equal(await page.locator("#status").textContent(),"कुण्डली तैयार है।");
 await page.locator("#results").waitFor({state:"visible"});
 assert.equal(await page.locator("#grahas tr").count(),9);
 await page.locator("#date").fill("1996-07-28");
 await chooseTime("12:55");
 assert.equal(await page.locator("#clock-period").inputValue(),"PM");
 assert.equal(await page.locator("#clock-next-day").isDisabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/28-07-1996 · 12:55 PM/);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#birth-clock-summary").textContent(),/28-07-1996 · 12:55 PM/);
 await page.locator("#clock-period").selectOption("AM");
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.equal(await page.locator("#clock-next-day").isEnabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/28-07-1996 · 12:55 AM/);
 await page.locator("#clock-next-day").check();
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 12:55 AM/);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#birth-clock-summary").textContent(),/29-07-1996 · 12:55 AM/);
 const midnightSnapshot=await Promise.all(["d1","d9","grahas","birth-identity","lagna-degree","details"].map(id=>page.locator("#"+id).innerHTML()));
 await page.locator("#clock-next-day").uncheck();
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator("#date").fill("1996-07-29");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.deepEqual(await Promise.all(["d1","d9","grahas","birth-identity","lagna-degree","details"].map(id=>page.locator("#"+id).innerHTML())),midnightSnapshot);
 await page.locator("#clock-next-day").check();
 await page.locator("#clock-period").selectOption("PM");
 assert.equal(await page.locator("#clock-next-day").isChecked(),false);
 assert.equal(await page.locator("#clock-next-day").isDisabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 12:55 PM/);
 await page.locator("#clock-period").selectOption("AM");
 assert.equal(await page.locator("#clock-next-day").isChecked(),false);
 await page.locator("#clock-next-day").check();
 const upperCivilDate=await page.locator("#date").getAttribute("max");
 assert.ok(upperCivilDate>="2026-12-17"&&upperCivilDate<="2027-06-28");
 await page.locator("#date").fill(upperCivilDate);
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.match(await page.locator("#status").textContent(),/समर्थित अवधि/);
 await page.locator("#clear-birth").click();
 assert.equal(await page.locator("#clock-period").inputValue(),"AM");
 assert.equal(await page.locator("#clock-hour").inputValue(),"");
 assert.equal(await page.locator("#clock-minute").inputValue(),"");
 assert.equal(await page.locator("#clock-second").inputValue(),"00");
 assert.equal(await page.locator("#clock-next-day").isChecked(),false);
 assert.equal(await page.locator("#clock-next-day").isEnabled(),true);
 assert.equal(await page.locator("#clock-normalized").textContent(),"");
 assert.equal(await page.locator("#clock-hour").isDisabled(),false);
 await page.locator("#example").click();
 await page.locator("#place").fill("Pithoragarh");
 await page.locator("#place-results").waitFor({state:"visible"});
 const choices=page.locator("#place-results button");
 const options=await choices.allTextContents();
 assert.ok(options.length<=12&&options.some(x=>/Pithoragarh|पिथौरागढ़/i.test(x)));
 const index=options.findIndex(x=>/Pithoragarh|पिथौरागढ़/i.test(x));
 assert.equal(await page.locator("#place-results select").count(),0);
 assert.ok((await choices.nth(index).boundingBox()).height>=44);
 await choices.nth(index).tap();
 assert.equal(await page.locator("#place-results").isVisible(),false);
 assert.equal(await page.locator("#advanced-birth").getAttribute("open"),null);
 assert.equal(await page.locator("#lat").inputValue(),"29.5828");
 assert.equal(await page.locator("#lon").inputValue(),"80.2182");
 assert.equal(await page.locator("#zone").inputValue(),"Asia/Kolkata");
 await page.locator("#place").fill("zzzznotacity");
 assert.equal(await page.locator("#lat").inputValue(),"");
 assert.equal(await page.locator("#lon").inputValue(),"");
 assert.equal(await page.locator("#place-results").isVisible(),false);
 // Normal city selection keeps advanced inputs out of the way.
 assert.equal(await page.locator("#advanced-birth").getAttribute("open"),null);
 assert.equal(await page.locator("#lat").isVisible(),false);
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#advanced-birth").evaluate(el=>el.open),true,"invalid hidden manual location opens settings");
 assert.equal(await page.locator("#results").isVisible(),false);
 // Manual birthplace edits must invalidate stale observer and zone data.
 await page.locator("#place").fill("Delhi");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lat").fill("28.61");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lon").fill("77.21");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#zone").fill("Asia/Kolkata");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 await page.locator("#place").fill("London");
 for(const id of ["lat","lon","zone"])assert.equal(await page.locator("#"+id).inputValue(),"");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.equal(await page.locator("#summary").textContent(),"");
 // Coordinates-first input must remain usable before the initial submission.
 await page.locator("#place").fill("");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lat").fill("51.5");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lon").fill("-0.12");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#zone").fill("Europe/London");
 await page.locator("#place").pressSequentially("London");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 await page.locator("#place").fill("Delhi");
 assert.equal(await page.locator("#lon").inputValue(),"");
 await page.locator("#clear-birth").click();
 await page.locator("#example").click();
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.equal(await page.locator("#grahas tr").count(),9);
 // Regression: the old December 13 cap blocked valid recent births.
 await page.locator("#date").fill("2026-12-16");
 await page.locator("#clock-period").selectOption("PM");
 await chooseTime("12:00");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.equal(await page.locator("#birth-panchang-output dd").count(),6);
 assert.doesNotMatch(await page.locator("#birth-panchang-output dd").nth(1).textContent(),/उपलब्ध नहीं/);
 // Adjacent civil date at the upper edge, and partial sensitivity coverage.
 await page.locator("#date").fill(upperCivilDate);
 await page.locator("#clock-period").selectOption("AM");
 await chooseTime("5:29:00");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 const lastSupportedMinute=new Date(Date.parse(upperCivilDate+"T00:00:00Z")-60000).toISOString().slice(0,19);
 assert.ok((await page.locator("#details").textContent()).includes(lastSupportedMinute));
 await page.locator("#sensitivity-radius").selectOption("5");
 await page.locator("#sensitivity-run").click();
 assert.match(await page.locator("#sensitivity-status").textContent(),/11 में से 6/);
 assert.doesNotMatch(await page.locator("#sensitivity-output").textContent(),/नमूनों में परिवर्तन नहीं/);
 await chooseTime("5:30:00");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.match(await page.locator("#status").textContent(),/समय-सीमा/);
 // Long manually entered birthplace must not overflow.
 await page.locator("#example").click();
 await page.locator("#place").fill("A".repeat(100));
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lat").fill("40.7");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lon").fill("-74");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#zone").fill("America/New_York");
 await page.locator("#date").fill("1899-12-31");
 await page.locator("#clock-period").selectOption("PM");
 await chooseTime("7:00");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#details").textContent(),/1900-01-01T00:00:00/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"long birthplace overflow");
 await page.locator("#example").click();
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 // The Sanskrit cover uses only the latest successful birth calculation.
 assert.equal(await page.locator("#janma-patrika").isVisible(),false);
 assert.equal(await page.locator("#patrika-name").getAttribute("required"),"");
 assert.equal(await page.locator("#patrika-d1 [data-house]").count(),12);
 assert.equal(await page.locator("#patrika-chandra [data-house]").count(),12);
 const panchang=await page.locator("#birth-panchang-output dd").allTextContents();
 const prose=await page.locator("#patrika-panchang").textContent();
 for(const label of ["पौषमासे","शुक्लपक्षे","त्रयोदशीतिथौ","गुरुवासरे","रोहिणीनक्षत्रे","द्वितीये पादे","शुभयोगे","कौलवकरणे","जन्माभवत्"])assert.ok(prose.includes(label),label);
 assert.ok(prose.includes(panchang[4])); // yoga
 assert.ok(prose.includes(panchang[5])); // karana
 const patrika=await page.locator("#patrika-values").evaluate(dl=>Object.fromEntries([...dl.children].map(d=>[d.querySelector("dt").textContent,d.querySelector("dd").textContent])));
 const birthSummary=await page.locator("#birth-identity dd").allTextContents();
 assert.equal(patrika["लग्नम्"],birthSummary[0]);
 assert.equal(patrika["जन्मराशिः"],birthSummary[1]);
 // The built-in example is 1 January 2026, before Chaitradi turnover.
 assert.equal(await page.locator("#date").inputValue(),"2026-01-01");
 assert.equal(patrika["विक्रमसंवत्"],"2082");
 assert.equal(patrika["शकाब्दः (चान्द्रः)"],"1947");
 assert.equal(patrika["संवत्सरः"],"सिद्धार्थी");
 const rashiLords={"मेष":"मंगल","वृषभ":"शुक्र","मिथुन":"बुध","कर्क":"चन्द्र","सिंह":"सूर्य","कन्या":"बुध","तुला":"शुक्र","वृश्चिक":"मंगल","धनु":"गुरु","मकर":"शनि","कुम्भ":"शनि","मीन":"गुरु"};
 assert.equal(patrika["राशीशः"],rashiLords[birthSummary[1]]);
 // Preserve the ordinary Unicode consonant + virama + ra spelling.
 // Do not insert a joiner or replace the conjunct to mimic one typeface.
 assert.equal(patrika["राशीशः"],"शुक्र");
 assert.equal(patrika["लग्नेशः"],"गुरु");
 assert.deepEqual([...patrika["राशीशः"]].map(c=>c.codePointAt(0)),[0x0936,0x0941,0x0915,0x094d,0x0930]);

 const toPalas=s=>{const m=/^(\d+) घटी (\d+) पल$/.exec(s);assert.ok(m,s);assert.ok(+m[2]<60);return +m[1]*60+ +m[2];};
 const day=toPalas(patrika["दिनमानम्"]),night=toPalas(patrika["रात्रिमानम्"]),elapsed=toPalas(patrika["इष्टकालः"]);
 assert.ok(day>0&&night>0&&Math.abs(day+night-3600)<15);
 assert.ok(elapsed>=0&&elapsed<=day+night);

 assert.equal(patrika["नाम"],"उदाहरण जातक");
 assert.equal(patrika["गोत्रम्"],undefined);
 assert.equal(await page.locator("#patrika-d1 [data-house='1']").getAttribute("data-rashi"),await page.locator("#d1 [data-house='1']").getAttribute("data-rashi"));
 const moonHouse=await page.locator("#patrika-chandra [data-house='1'] title").textContent();
 assert.match(moonHouse,/चन्द्र/);
 // Independently exercise the later civil date without changing other fixture expectations.
 // Real ephemeris checks on both unambiguous sides of the March turnover.
 for(const [date,v,s] of [["2026-03-18","2082","1947"],["2026-03-20","2083","1948"]]){
  await page.locator("#date").fill(date);
  await page.locator('button[type="submit"]').click();
  await page.locator("#results").waitFor({state:"visible"});
  const values=await page.locator("#patrika-values").evaluate(dl=>Object.fromEntries([...dl.children].map(d=>[d.querySelector("dt").textContent,d.querySelector("dd").textContent])));
  assert.equal(values["विक्रमसंवत्"],v,date);
  assert.equal(values["शकाब्दः (चान्द्रः)"],s,date);
  assert.equal(values["संवत्सरः"],s==="1947"?"सिद्धार्थी":"रौद्र",date);
 }
 await page.locator("#date").fill("2026-12-16");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 const december=await page.locator("#patrika-values").evaluate(dl=>Object.fromEntries([...dl.children].map(d=>[d.querySelector("dt").textContent,d.querySelector("dd").textContent])));
 assert.equal(december["विक्रमसंवत्"],"2083");
 assert.equal(december["शकाब्दः (चान्द्रः)"],"1948");
 assert.equal(december["संवत्सरः"],"रौद्र");
 for(const field of ["राशिवर्णः","वश्यम्","नामाक्षरवर्गः"])assert.ok(december[field]&&december[field]!=="—");
 const snapshotGrahas=await page.locator("#grahas").innerHTML();
 await page.locator("#chart-style").selectOption("south");
 const southValues=await page.locator("#patrika-values").evaluate(dl=>Object.fromEntries([...dl.children].map(d=>[d.querySelector("dt").textContent,d.querySelector("dd").textContent])));
 assert.equal(southValues["संवत्सरः"],"पराभव");
 assert.equal(southValues["जन्मराशिः"],december["जन्मराशिः"]);
 assert.equal(await page.locator("#grahas").innerHTML(),snapshotGrahas);
 await page.locator("#chart-style").selectOption("north");
 assert.match(await page.locator("#patrika-values").textContent(),/रौद्र/);

 await page.locator("#example").click();
 await page.locator("#results").waitFor({state:"visible"});
 // Optional family fields are entered rather than inferred, and invalidate a stale print.
 await page.locator(".patrika-personal summary").click();
 await page.locator("#patrika-name").fill("   ");
 assert.equal(await page.locator("#patrika-name").evaluate(e=>e.checkValidity()),false);
 await page.locator("#patrika-name").fill("परीक्षण नाम");
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator("#patrika-gotra").fill("परीक्षण गोत्र");
 await page.locator("#patrika-father").fill("परीक्षण पिता");
 await page.locator("#patrika-mother").fill("परीक्षण माता");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 const filled=await page.locator("#patrika-values").textContent();
 for(const v of ["परीक्षण नाम","परीक्षण गोत्र","परीक्षण पिता","परीक्षण माता"])assert.ok(filled.includes(v));
 // Basic export is browser-local; never request payment or an external report.
 assert.equal(await page.locator("#print-kundli").isVisible(),true);
 await page.waitForFunction(()=>document.getElementById("print-kundli").dataset.fontState==="ready");
 assert.equal(await page.locator("#print-kundli").isEnabled(),true);
 assert.equal(await page.locator("#print-metadata").isVisible(),false);
 await page.evaluate(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
 await page.locator("#print-kundli").click();
 await page.waitForFunction(()=>window.__printCalls===1);
 await page.emulateMedia({media:"print"});
 await assertRenderedDevanagari("#patrika-values dd");
 await assertRenderedDevanagari("#patrika-d1 [data-graha-label]");
 assert.equal(await page.locator("#print-metadata").isVisible(),true);
 assert.equal(await page.locator("#reading-scope").isVisible(),false,"screen introduction stays out of the A4 report");
 assert.equal(await page.locator("#janma-patrika").isVisible(),true);
 await page.waitForFunction(()=>{const i=document.getElementById("patrika-ganesha");return i.complete&&i.naturalWidth===240&&i.naturalHeight===262;});
 assert.equal(await page.locator("#patrika-ganesha").isVisible(),true);
 assert.ok((await page.locator("#patrika-ganesha").getAttribute("src")).startsWith("data:image/png;base64,"));
 assert.doesNotMatch(await page.locator("#janma-patrika").textContent(),/ॐ/);
 assert.equal(await page.locator("#patrika-d1 svg").isVisible(),true);
 assert.ok(await page.locator(".patrika-frame").evaluate(e=>getComputedStyle(e).borderImageSource.includes("data:image/svg+xml")&&parseFloat(getComputedStyle(e).borderTopWidth)>10),"Ornamental border applied in actual print layout");
 const borderProof=await page.evaluate(()=>{
  const cover=document.querySelector("#janma-patrika .patrika-frame"),detail=document.getElementById("patrika-detail");
  const border=e=>{const s=getComputedStyle(e);return [s.borderImageSource,s.borderImageSlice,s.borderImageRepeat,s.borderTopWidth,s.outlineColor,s.outlineWidth]};
  return {cover:border(cover),detail:border(detail),coverWidth:cover.getBoundingClientRect().width,detailWidth:detail.getBoundingClientRect().width};
 });
 assert.deepEqual(borderProof.detail,borderProof.cover,"Same ornamental frame on both sheets");
 assert.ok(Math.abs(borderProof.coverWidth-borderProof.detailWidth)<1,"Matching sheet widths");
 assert.doesNotMatch(await page.locator("#print-metadata").textContent(),/sha256|datacenter\.iers\.org|TT = TAI|USNO|https?:/i,"Internal provider diagnostics stay off print");
 assert.equal(await page.locator("#patrika-chandra svg").isVisible(),true);
 assert.equal(await page.locator("#d1 svg").isVisible(),false,"D1 printed once on cover");
 assert.equal(await page.locator("#patrika-d9 svg").isVisible(),true,"D9 retained in detail page");
 assert.equal(await page.locator("#patrika-bhava [data-house]").count(),12);
 assert.equal(await page.locator("#patrika-detail svg:visible").count(),2);
 assert.equal(await page.locator("#kundli-screen").isVisible(),false);
 const printed=await page.locator("#results").innerText();
 assert.doesNotMatch(printed,/सामाजिक जाति|मूल गणना रिपोर्ट|परीक्षण संस्करण|व्यक्तिगत फलादेश|आपकी जन्म कुण्डली|Asia\/Kolkata|D9|D1|राशि-भाव पद्धति/);
 for(const label of ["श्रीपति पद्धति","जन्म नक्षत्र स्वामी","नवांश लग्नेश","लग्न स्फुट","महादशाभोग्यकाल","महादशा समाप्ति","सूर्योदय","सूर्यास्त","अयनांश"])assert.ok(printed.includes(label),label);
 const rows=selector=>page.locator(selector+" tr").evaluateAll(tr=>tr.map(e=>[...e.cells].map(c=>c.textContent)));
 assert.deepEqual(await rows("#patrika-grahas"),await rows("#grahas"));
 assert.equal(await page.locator("#patrika-grahas [title]").count(),0);
 assert.equal(await page.locator("#patrika-period dd").first().textContent(),"चन्द्र");
 assert.equal(await page.locator("#patrika-current-period tbody tr").count(),3);
 assert.deepEqual(await page.locator("#patrika-current-period tbody tr td:first-child").allTextContents(),["महादशा","अन्तर्दशा","प्रत्यन्तर्दशा"]);
 assert.match(await page.locator("#patrika-as-of").textContent(),/पत्रिका निर्माण:/);
 assert.ok(await page.locator("#patrika-current-period tbody tr td:nth-child(3)").evaluateAll(cells=>cells.every(e=>/^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/.test(e.textContent))));

 assert.ok(await page.locator("#patrika-detail").evaluate(e=>e.getBoundingClientRect().height<270*96/25.4&&e.scrollWidth<=e.clientWidth+1),"Page 2 stays inside A4");
 await assertRenderedDevanagari("#patrika-grahas td");
 assert.equal(await page.locator("#janma-patrika").evaluate(e=>getComputedStyle(e).breakAfter),"page");
 assert.ok(await page.locator("#janma-patrika").evaluate(e=>Math.abs(e.getBoundingClientRect().width-186*96/25.4)<1),"A4 print width does not depend on mobile viewport");
 assert.ok(await page.locator("#patrika-ganesha").evaluate(e=>Math.abs(e.getBoundingClientRect().height-30*96/25.4)<1),"Small 30mm devotional illustration");
 assert.match(await page.locator(".patrika-verses").textContent(),/वंशो विस्तारतां यातु/);
 const coverSizes=await page.locator("#janma-patrika").evaluate(e=>({height:e.getBoundingClientRect().height,children:[...e.querySelector(".patrika-frame").children].map(n=>({name:n.className||n.id||n.tagName,width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height}))}));
 console.log("Patrika print geometry",JSON.stringify(coverSizes));
 assert.ok(coverSizes.height<273*96/25.4,"Sanskrit cover fits the printable A4 height: "+JSON.stringify(coverSizes));
 for(const id of ["patrika-d1","patrika-chandra","patrika-d9","patrika-bhava"])assert.ok(await page.locator("#"+id+" svg").evaluate(e=>e.getBoundingClientRect().width>=60*96/25.4),"Readable chart width");

 assert.match(await page.locator("#print-metadata").textContent(),/अयनांश/);
 assert.equal(await page.locator("#birth-form").isVisible(),false);
 assert.equal(await page.locator("#print-kundli").isVisible(),false);
 assert.equal(await page.locator(".kundli-jump").isVisible(),false);
 assert.equal(await page.locator("#d1 svg").isVisible(),false,"Only the cover D1 is printed");
 assert.equal(await page.locator("#patrika-d9 svg").isVisible(),true);
 assert.equal(await page.locator("#patrika-grahas tr:visible").count(),9);
 assert.equal(await page.locator("#grahas [data-asta]").count(),6);
 assert.equal(await page.locator("#grahas tr").filter({has:page.locator("td",{hasText:/^मंगल$/})}).locator("[data-asta]").getAttribute("data-asta"),"asta");
 assert.equal(await page.locator("#grahas tr").filter({has:page.locator("td",{hasText:/^शुक्र$/})}).locator("[data-asta]").getAttribute("data-asta"),"asta");
 for(const name of ["सूर्य","राहु","केतु"])assert.equal(await page.locator("#grahas tr").filter({has:page.locator("td",{hasText:new RegExp("^"+name+"$")})}).locator("[data-asta]").count(),0);
 assert.match(await page.locator("#grahas tr").filter({has:page.locator("td",{hasText:/^शुक्र$/})}).locator("td").last().getAttribute("title"),/अस्तांश सीमा/);
 assert.equal(await page.locator("#results .feature:visible").count(),0);
 // Verify the print rules and produce a real Chromium PDF in memory.
 const printLayout=await page.locator("#results").evaluate(root=>({
  chartGroup:getComputedStyle(root.querySelector("#patrika-detail .patrika-chart-pair")).breakInside,
  figures:[...root.querySelectorAll(".patrika-chart-pair figure")].map(e=>getComputedStyle(e).breakInside),
  rows:[...root.querySelectorAll("#patrika-grahas tr")].map(e=>getComputedStyle(e).breakInside),
  tableHeader:getComputedStyle(root.querySelector("table thead")).display,
  chartOverflow:getComputedStyle(root.querySelector(".chart-viewport")).overflowX
 }));
 assert.equal(printLayout.chartGroup,"avoid");
 assert.ok(printLayout.figures.every(v=>v==="avoid"));
 assert.ok(printLayout.rows.every(v=>v==="avoid"));
 assert.equal(printLayout.tableHeader,"table-header-group");
 assert.equal(printLayout.chartOverflow,"visible");
 const basicPdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
 assert.equal(basicPdf.subarray(0,5).toString(),"%PDF-");
 assert.equal((basicPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,2);
 // Store only the synthetic fixture PDF when CI explicitly requests proof.
 const proofDir=process.env.PATRIKA_PROOF_DIR;
 if(proofDir){
  mkdirSync(proofDir,{recursive:true});
  writeFileSync(path.join(proofDir,"janma-patrika-north.pdf"),basicPdf);
  // The hidden screen control cannot be operated through print media.
  await page.emulateMedia({media:"screen"});
  await page.locator("#chart-style").selectOption("south");
  await page.emulateMedia({media:"print"});
  await page.evaluate(()=>document.fonts.ready);
  for(const id of ["patrika-d1","patrika-chandra","patrika-d9","patrika-bhava"]){
   assert.equal(await page.locator("#"+id+" [data-cell]").count(),12);
   assert.ok(await page.locator("#"+id+" svg").evaluate(e=>e.getBoundingClientRect().width>=60*96/25.4),"Readable south chart");
  }
  assert.equal(await page.locator("#d1 svg").isVisible(),false);
  assert.equal(await page.locator("#patrika-d9 svg").isVisible(),true);
  const southHeight=await page.locator("#janma-patrika").evaluate(e=>e.getBoundingClientRect().height);
  assert.ok(southHeight<273*96/25.4,"Southern A4 cover fits: "+southHeight);
  const southPdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
  assert.equal(southPdf.subarray(0,5).toString(),"%PDF-");
  assert.equal((southPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,2);
  writeFileSync(path.join(proofDir,"janma-patrika-south.pdf"),southPdf);
  await page.emulateMedia({media:"screen"});
  await page.locator("#chart-style").selectOption("north");
 }
 await page.emulateMedia({media:"screen"});
 assert.equal(await page.locator("#print-metadata").isVisible(),false);

 assert.equal(await page.locator("#d1 svg").isVisible(),true,"Interactive D1 unchanged");
 assert.equal(await page.locator("#d9 svg").isVisible(),true);
 const identity=page.locator("#birth-identity");
 assert.deepEqual(await identity.locator("dt").allTextContents(),["लग्न","जन्म राशि","जन्म नक्षत्र","नवांश लग्न","लग्न नक्षत्र"]);
 const moon=page.locator("#grahas tr").filter({has:page.locator("td", {hasText:/^चन्द्र$/})});
 const cells=await moon.locator("td").allTextContents();
 const values=await identity.locator("dd").allTextContents();
 assert.equal(values[1],cells[1]);
 assert.equal(values[2],cells[3]+" · चरण "+cells[4]);
 assert.ok(values.every(Boolean));
 assert.match(values[4],/चरण [1-4]/);
 assert.match(cells[2],/\d+°\d{2}′\d{2}″/);
 assert.match(await page.locator("#details").textContent(),/लाहिड़ी \(चित्रापक्ष\)/);

 assert.equal(await page.locator("#d1 [data-house]").count(),12);
 assert.equal(await page.locator("#d9 [data-house]").count(),12);
 await assertRenderedDevanagari("#birth-identity dt");
 await assertRenderedDevanagari("#d1 [data-graha-label]");
 await assertRenderedDevanagari("#d9 [data-graha-label]");
 // Check rendered label sizes on the 360px viewport, not just source CSS.
 for(const id of ["d1","d9"]){
  const metrics=await page.locator("#"+id+" svg").evaluate(s=>{
   const scale=s.getBoundingClientRect().width/400;
   const labels=[...s.querySelectorAll("[data-graha-label]")];
   return {count:labels.flatMap(e=>e.textContent.trim().split(/\s+/)).length,
    minSize:Math.min(...labels.map(e=>parseFloat(getComputedStyle(e).fontSize)*scale)),
    bold:labels.every(e=>Number(getComputedStyle(e).fontWeight)>=600),
    noOverlap:[...s.querySelectorAll("[data-house]")].every(g=>{
     const boxes=[...g.querySelectorAll("text")].map(e=>e.getBBox());
     return boxes.every((a,i)=>a.x>=0&&a.y>=0&&a.x+a.width<=400&&a.y+a.height<=400&&
      boxes.slice(i+1).every(b=>a.y+a.height<=b.y+1||b.y+b.height<=a.y+1));
    })};
  });
  assert.equal(metrics.count,9,id+" grahas");
  assert.ok(metrics.minSize>=13,id+" legible rendered graha size");
  assert.ok(metrics.bold,id+" stronger text weight");
  assert.ok(metrics.noOverlap,id+" text stays separated");
 }

 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"mobile overflow");
 const snapshot=async(id)=>page.locator("#"+id+" [data-house]").evaluateAll(groups=>groups.map(g=>({house:g.getAttribute("data-house"),rashi:g.getAttribute("data-rashi"),grahas:[...g.querySelectorAll("[data-graha-label]")].flatMap(e=>e.textContent.trim().split(/\s+/))})).sort((a,b)=>Number(a.house)-Number(b.house)));
 const north=[await snapshot("d1"),await snapshot("d9")],originalRows=await page.locator("#grahas").innerHTML();
 await page.locator("#chart-style").selectOption("south");
 for(const id of ["patrika-d1","patrika-chandra","patrika-d9","patrika-bhava"]){assert.equal(await page.locator("#"+id+" [data-cell]").count(),12);
  if(id==="patrika-bhava"){assert.equal(await page.locator("#patrika-bhava [data-rashi]").count(),0);continue;}
  assert.equal(await page.locator("#"+id+" [data-rashi='12']").getAttribute("data-cell"),"0,0");}

 for(const [i,id] of ["d1","d9"].entries()){
  assert.deepEqual(await snapshot(id),north[i]);
  assert.equal(await page.locator("#"+id+" [data-asc-label]").count(),1);
  assert.equal(await page.locator("#"+id+" [data-rashi='12']").getAttribute("data-cell"),"0,0");
  const layout=await page.locator("#"+id+" svg").evaluate(s=>[...s.querySelectorAll("[data-cell]")].every(g=>{
   const [col,row]=g.dataset.cell.split(",").map(Number);
   return [...g.querySelectorAll("text")].every(e=>{const b=e.getBBox();return b.x>=col*100&&b.x+b.width<=(col+1)*100&&b.y>=row*100&&b.y+b.height<=(row+1)*100;});
  }));
  assert.ok(layout,id+" south chart labels inside cells");
 }
 assert.equal(await page.locator("#grahas").innerHTML(),originalRows);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"South Indian chart mobile overflow");
 await page.locator("#chart-style").selectOption("north");
 for(const id of ["patrika-d1","patrika-chandra","patrika-d9","patrika-bhava"]){assert.equal(await page.locator("#"+id+" [data-cell]").count(),0);assert.equal(await page.locator("#"+id+" [data-house]").count(),12);}
 assert.deepEqual(await snapshot("d1"),north[0]);
 assert.deepEqual(await snapshot("d9"),north[1]);
 // Check actual rendered font size at common small phone widths.
 for(const width of [320,360,412]){
  await page.setViewportSize({width,height:800});
  for(const style of ["north","south"]){
   await page.locator("#chart-style").selectOption(style);
   for(const id of ["d1","d9"]){
    const size=await page.locator("#"+id+" svg").evaluate(s=>Math.min(...[...s.querySelectorAll("[data-graha-label]")].map(e=>parseFloat(getComputedStyle(e).fontSize)*s.getBoundingClientRect().width/400)));
    assert.ok(size>=12,width+"px "+style+" "+id+" glyph size "+size);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"small phone overflow "+width+" "+style);
  }
 }
 await page.setViewportSize({width:360,height:800});
 await page.locator("#chart-style").selectOption("north");
 await page.locator("#chart-zoom").click();
 assert.equal(await page.locator("#chart-zoom").getAttribute("aria-pressed"),"true");
 assert.ok(await page.locator("#chart-zoom-note").isVisible());
 assert.ok(await page.locator("#d1").evaluate(e=>e.scrollWidth>e.clientWidth));
 assert.ok(await page.locator("#d1 svg").evaluate(s=>Math.min(...[...s.querySelectorAll("[data-graha-label]")].map(e=>parseFloat(getComputedStyle(e).fontSize)*s.getBoundingClientRect().width/400)))>=23);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"large chart scroll stays inside panel");
 assert.ok(await page.locator("#grahas").evaluate(e=>parseFloat(getComputedStyle(e).fontSize))>=16);
 await page.locator("#chart-zoom").click();
 assert.equal(await page.locator("#chart-zoom").getAttribute("aria-pressed"),"false");
 assert.equal(await page.locator("#chart-zoom-note").isVisible(),false);
 assert.equal(await page.locator("#graha-classical-output tbody tr").count(),0);
 const beforeClassical=await page.locator("#grahas").innerHTML();
 assert.equal(await page.locator("#classical-yogas-output").textContent(),"");
 const preYoga=await page.locator("#grahas").innerHTML();
 assert.equal(await page.locator("#devotion-output").textContent(),"");
 assert.equal(await page.locator("#dosha-output").textContent(),"");
 const preDevotion=await page.locator("#grahas").innerHTML();
 await page.locator("#devotion-run").click();
 assert.match(await page.locator("#devotion-status").textContent(),/चरकारक.*पाराशरी और जैमिनि/);
 assert.match(await page.locator("#devotion-output").textContent(),/7 कारक मत/);
 assert.match(await page.locator("#devotion-output").textContent(),/8 कारक मत/);
 assert.match(await page.locator("#devotion-output").textContent(),/नवांश \(D9\) में कारकांश से द्वादश राशि/);
 assert.match(await page.locator("#devotion-output").textContent(),/जैमिनि \(तत्त्वदर्श\)/);
 assert.equal(await page.locator("#grahas").innerHTML(),preDevotion);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"devotion mobile overflow");
 assert.equal(await page.locator("#dosha-output").textContent(),"");
 await page.locator("#dosha-run").click();
 assert.match(await page.locator("#dosha-status").textContent(),/पारंपरिक ग्रह-संयोजन/);
 assert.equal(await page.locator("#dosha-output details").count(),5);
 assert.match(await page.locator("#dosha-output").textContent(),/राहु–केतु की स्थिति/);
 const conjunctions=page.locator("#rashi-conjunctions");
 assert.match(await conjunctions.textContent(),/धनु — सूर्य, मंगल, बुध, शुक्र/);
 assert.equal(await conjunctions.locator("li").count(),6);
 assert.match(await conjunctions.textContent(),/सूर्य–शुक्र/);
 assert.doesNotMatch(await conjunctions.textContent(),/चन्द्र–केतु/);
 assert.match(await page.locator("#dosha-output summary").first().textContent(),/पाराशरी नियम के अनुसार नहीं.*अन्य पद्धति में विचारणीय/);
 assert.match(await page.locator("#dosha-output").textContent(),/ग्रहणजन्म विचार/);
 assert.match(await page.locator("#dosha-output").textContent(),/गण्डमूल एवं गण्डान्त/);
 assert.match(await page.locator("#dosha-output").textContent(),/अभुक्तमूल/);
 assert.match(await page.locator("#dosha-output").textContent(),/मांगलिक दोष/);
 assert.match(await page.locator("#dosha-output").textContent(),/पितृदोष/);
 assert.match(await page.locator("#dosha-output").textContent(),/शर्त उपस्थित \(अकेले पर्याप्त नहीं\)/);
 for(const d of await page.locator("#dosha-output details").all())assert.equal(await d.getAttribute("open"),null);
 assert.equal(await page.locator("#bhava-context-output").textContent(),"");
 await page.locator("#bhava-context-run").click();
 assert.equal(await page.locator("#bhava-context-output h4").count(),4);
 assert.match(await page.locator("#bhava-context-status").textContent(),/पाराशरी भाव-विवेक/);
 await page.locator("#classical-yogas-run").click();
 assert.match(await page.locator("#classical-yogas-status").textContent(),/फलदीपिका/);
 assert.ok((await page.locator("#classical-yogas-output").textContent()).length>0);
 for(const d of await page.locator("#classical-yogas-output details").all())assert.equal(await d.getAttribute("open"),null);
 assert.equal(await page.locator("#grahas").innerHTML(),preYoga);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"yoga mobile overflow");
 await page.locator("#graha-classical-run").click();
 assert.equal(await page.locator("#graha-classical-output tbody tr").count(),9);
 assert.match(await page.locator("#graha-classical-status").textContent(),/राशि कुण्डली \(D1\) के आधार पर ग्रहों की पूर्ण दृष्टि/);
 assert.equal(await page.locator("#details").locator("..").getAttribute("open"),null);
 assert.equal(await page.locator("#reading-scope").isVisible(),true);
 assert.match(await page.locator("#reading-scope").textContent(),/जन्मकुण्डली/);
 assert.equal(await page.locator("#graha-classical-output details").getAttribute("open"),null);
 assert.match(await page.locator("#graha-classical-output details").textContent(),/बृहज्जातक/);
 assert.equal(await page.locator("#grahas").innerHTML(),beforeClassical);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"graha analysis mobile overflow");
 assert.equal(await page.locator("#birth-panchang-run").isVisible(),false);
 assert.equal(await page.locator("#birth-panchang-output dd").count(),6,"birth Panchang is available without another click");
 assert.deepEqual(await page.locator("#birth-panchang-output dt").allTextContents(),["जन्म वार","जन्म मास","जन्म तिथि","नक्षत्र","योग","करण"]);
 assert.equal((await page.locator("#birth-panchang-output dd").allTextContents())[3],(await page.locator("#birth-identity dd").allTextContents())[2]);
 assert.ok(!(await page.locator("#birth-panchang-output dd").first().textContent()).includes("उपलब्ध नहीं"));
 assert.ok(!(await page.locator("#birth-panchang-output dd").nth(1).textContent()).includes("उपलब्ध नहीं"));
 const originalD1=await page.locator("#d1").innerHTML(),originalGrahas=await page.locator("#grahas").innerHTML();
 assert.equal(await page.locator("#bhava-chart").count(),0);
 await page.locator("#bhava-run").click();
 assert.equal(await page.locator("#bhava-chart [data-house]").count(),12);
 assert.equal(await page.locator("#bhava-chart [data-rashi]").count(),0);
 assert.equal(await page.locator("#bhava-placements tbody tr").count(),9);
 assert.equal(await page.locator("#bhava-output details tbody tr").count(),12);
 assert.equal(await page.locator("#d1").innerHTML(),originalD1);
 assert.equal(await page.locator("#grahas").innerHTML(),originalGrahas);
 assert.match(await page.locator("#bhava-status").textContent(),/श्रीपति/);
 const originalBhava=await snapshot("bhava-chart"),placementTable=await page.locator("#bhava-placements").innerHTML();
 await page.locator("#chart-style").selectOption("south");
 assert.equal(await page.locator("#bhava-chart [data-cell]").count(),12);
 assert.equal(await page.locator("#bhava-chart [data-rashi]").count(),0);
 assert.deepEqual(await snapshot("bhava-chart"),originalBhava);
 assert.deepEqual(await snapshot("patrika-bhava"),originalBhava);
 assert.equal(await page.locator("#bhava-placements").innerHTML(),placementTable);
 await page.locator("#chart-style").selectOption("north");
 assert.equal(await page.locator("#bhava-chart [data-cell]").count(),0);
 assert.deepEqual(await snapshot("bhava-chart"),originalBhava);
 assert.deepEqual(await snapshot("patrika-bhava"),originalBhava);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"bhava mobile overflow");
 const extra=page.locator("#extra-chart-kind");
 assert.equal(await extra.locator("option").count(),8);
 assert.equal(await page.locator("#extra-chart svg").count(),0);
 for(const kind of ["Chandra","D2","D3","D4","D7","D10","D12"]){
  await extra.selectOption(kind);
  const northExtra=await snapshot("extra-chart");
  assert.equal(northExtra.length,12);
  assert.equal(northExtra.flatMap(h=>h.grahas).length,9);
  if(kind==="Chandra")assert.ok(northExtra[0].grahas.includes("चं"));
  await page.locator("#chart-style").selectOption("south");
  assert.equal(await page.locator("#extra-chart [data-cell]").count(),12);
  assert.deepEqual(await snapshot("extra-chart"),northExtra);
  await page.locator("#chart-style").selectOption("north");
  assert.deepEqual(await snapshot("extra-chart"),northExtra);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),kind+" chart mobile overflow");
 }
 assert.equal(await page.locator("#d1").innerHTML(),originalD1);
 assert.equal(await page.locator("#grahas").innerHTML(),originalGrahas);
 await extra.selectOption("");
 assert.equal(await page.locator("#extra-chart svg").count(),0);
 assert.equal(await page.locator("#extra-chart-figure").isVisible(),false);
 await page.locator("#sensitivity-radius").selectOption("5");
 await page.locator("#sensitivity-run").click();
 assert.match(await page.locator("#sensitivity-output").textContent(),/जाँचा गया स्थानीय समय.*(?:AM|PM).* से .*(?:AM|PM)/);
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),6);
 assert.match(await page.locator("#sensitivity-status").textContent(),/11 जन्मक्षण/);
 await page.locator("#sensitivity-radius").selectOption("15");
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),0);
 await page.locator("#sensitivity-run").click();
 assert.match(await page.locator("#sensitivity-status").textContent(),/31 जन्मक्षण/);
 assert.equal(await page.locator("#sensitivity-output > details").getAttribute("open"),null);
 await page.locator("#sensitivity-radius").selectOption("30");
 await page.locator("#sensitivity-run").click();
 assert.match(await page.locator("#sensitivity-status").textContent(),/61 जन्मक्षण/);
 assert.match(await page.locator("#sensitivity-output").textContent(),/यदि जन्म|जाँचे गए समयों पर परिवर्तन नहीं मिला/);
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),6);

 assert.equal(await page.locator("#ashtakavarga-output tbody tr").count(),0);
 await page.locator("#ashtakavarga-run").click();
 assert.match(await page.locator("#ashtakavarga-status").textContent(),/337 शुभ बिन्दु/);
 const av=page.locator("#ashtakavarga-output");
 const savRows=await av.locator(":scope > .table-wrap tbody tr").evaluateAll(rows=>rows.map(r=>Number(r.cells[1].textContent)));
 assert.equal(savRows.length,12);assert.equal(savRows.reduce((a,b)=>a+b,0),337);
 assert.equal(await av.locator("details").getAttribute("open"),null);
 await av.locator("summary").click();
 assert.equal(await av.locator("details tbody tr").count(),13);
 assert.deepEqual(await av.locator("details tbody tr").last().evaluate(r=>[...r.cells].slice(1).map(c=>Number(c.textContent))),[48,49,39,54,56,52,39]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"ashtakavarga mobile overflow");
 assert.equal(await page.locator("#dasha-year").inputValue(),"365.25");
 const previousEnd=await page.locator("#patrika-period dd").last().textContent();
 await page.locator("#dasha-year").selectOption("360");
 assert.notEqual(await page.locator("#patrika-period dd").last().textContent(),previousEnd);
 await page.locator("#dasha-year").selectOption("365.25");
 assert.equal(await page.locator("#patrika-period dd").last().textContent(),previousEnd);
 await page.clock.setFixedTime(new Date("2026-12-12T06:00:00Z"));
 assert.equal(await page.locator(".kundli-jump a").count(),14);
 assert.deepEqual(await page.locator(".kundli-jump a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))),["#result-top","#birth-panchang-heading","#graha-heading","#extra-chart-heading","#bhava-heading","#graha-classical-heading","#classical-yogas-heading","#dosha-heading","#bhava-context-heading","#ashtakavarga-heading","#dasha-heading","#gochara-heading","#devotion-heading","#sensitivity-heading"]);
 assert.ok(await page.locator("#birth-panchang-heading").evaluate(e=>Boolean(document.getElementById("lagna-degree").compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&Boolean(e.compareDocumentPosition(document.getElementById("d1"))&Node.DOCUMENT_POSITION_FOLLOWING)),"birth Panchang follows birth details and precedes chart");
 assert.ok(await page.locator(".kundli-jump").evaluate(nav=>{
  const targets=[...nav.querySelectorAll("a")].map(a=>document.getElementById(a.getAttribute("href").slice(1)));
  return targets.every(Boolean)&&targets.slice(1).every((target,i)=>Boolean(targets[i].compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING));
 }),"jump links match actual vertical section order");
 // At a phone viewport the jump links occupy a single accessible scroll strip.
 const jump=page.locator(".kundli-jump");
 const jumpMetrics=await jump.evaluate(nav=>{
  const links=[...nav.querySelectorAll("a")],first=links[0].getBoundingClientRect();
  return {wrap:getComputedStyle(nav).flexWrap,overflow:getComputedStyle(nav).overflowX,scrollable:nav.scrollWidth>nav.clientWidth,
   sameRow:links.every(a=>Math.abs(a.getBoundingClientRect().top-first.top)<1),
   touchTargets:links.every(a=>a.getBoundingClientRect().height>=44)};
 });
 assert.deepEqual(jumpMetrics,{wrap:"nowrap",overflow:"auto",scrollable:true,sameRow:true,touchTargets:true});
 await jump.locator("a").last().focus();
 assert.ok(await jump.evaluate(nav=>nav.scrollLeft>0),"keyboard focus reveals the final jump link");
 await jump.evaluate(nav=>{nav.scrollLeft=0;});
 // A real touch activation must navigate to the selected section.
 await jump.locator('a[href="#graha-heading"]').tap();
 await page.waitForFunction(()=>location.hash==="#graha-heading"&&Math.abs(document.getElementById("graha-heading").getBoundingClientRect().top)<100);
 await page.locator(".kundli-back-top").tap();
 await page.waitForFunction(()=>location.hash==="#result-top"&&Math.abs(document.getElementById("result-top").getBoundingClientRect().top)<100);

 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"navigation does not overflow the page");
 assert.equal(await page.locator(".kundli-back-top").isVisible(),true);
 // Public preview must not contain the development report export.
 assert.equal(await page.locator("#export-report-data, #report-data-status").count(),0);
 assert.equal(await page.locator("button").filter({hasText:"गणना डेटा सहेजें"}).count(),0);


 await page.locator("#dasha-run").click();
 assert.ok((await page.locator("#dasha-output .dasha-period").count())>=1&&(await page.locator("#dasha-output .dasha-period").count())<=2);
 const full=page.locator("#mahadasha-overview");
 assert.equal(await full.getAttribute("open"),null);
 const fullRows=await full.locator("tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
 assert.ok(fullRows.length===9||fullRows.length===10);
 assert.match(fullRows[0][1],/^01-01-2026 12:00:00$/);
 assert.equal(fullRows.filter(r=>r[3]==="वर्तमान").length,1);
 for(let i=1;i<fullRows.length;i++)assert.equal(fullRows[i][1],fullRows[i-1][2],"continuous mahadasha timeline");
 assert.equal(await full.locator("tbody tr:visible").count(),0);
 await full.locator("summary").click();
 assert.equal(await full.locator("tbody tr:visible").count(),fullRows.length);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"full timeline mobile overflow");
 await full.locator("summary").click();
 assert.match(await page.locator("#dasha-output").textContent(),/आगामी 365 दिनों/);
 const active=page.locator(".active-dasha");
 assert.match(await active.textContent(),/12-12-2026/);
 assert.match(await active.textContent(),/समय क्षेत्र: भारत/);
 assert.doesNotMatch(await active.textContent(),/गणना समय \(UTC\)/);
 assert.equal(await active.locator(".active-dasha-grid strong").count(),3);
 const worship=active.locator("#dasha-devotion");
 assert.equal(await worship.getAttribute("open"),null);
 await worship.locator("summary").click();
 assert.match(await worship.textContent(),/अवतार-संबंध|अधिदेवता-संबंध/);
 assert.doesNotMatch(await worship.textContent(),/भगवान् बुद्ध/);
 assert.match(await worship.textContent(),/विशेष दशा-शान्ति का विधान नहीं/);
 const currentLords=await active.locator(".active-dasha-grid strong").allTextContents();
 // The optional daily transit uses exactly the selected Vimshottari convention
 // at the same instant as the existing current-period card (12:00 IST).
 await page.locator("#gochara-date").fill("2026-12-12");
 await page.locator("#gochara-run").click();
 const gochara=page.locator("#gochara-output");
 assert.equal(await gochara.locator(".gochara-phal h4").textContent(),"गोचर फल-सार");
 assert.equal(await gochara.locator(".gochara-phal-group li").count(),8);
 const gocharaDetail=gochara.locator(".gochara-evidence");
 assert.equal(await gocharaDetail.getAttribute("open"),null);
 assert.equal(await gocharaDetail.locator(":scope > .table-wrap tbody tr").count(),9);
 await gocharaDetail.locator(":scope > summary").click();
 assert.match(await gochara.innerText(),/जन्मराशि:.*गोचर चन्द्र:.*तारा:/);
 assert.ok((await gochara.innerText()).includes("चयनित दिन की दशा: "+currentLords[0]+" — "+currentLords[1]));
 // Both entry points render identical Moon-relative evidence for the same
 // real birth sign, current node model and selected snapshot.
 const birthSign=(await gochara.innerText()).match(/जन्मराशि: ([^·]+) · गोचर चन्द्र:/)[1].trim();
 await page.locator("#rashi-gochara-sign").selectOption({label:birthSign});
 await page.locator("#rashi-gochara-node").selectOption(await page.locator("#node").inputValue());
 await page.locator("#rashi-gochara-date").fill("2026-12-12");
 await page.locator("#rashi-gochara-run").click();
 assert.deepEqual(await rashiOnly.locator(".gochara-phal-group li").allTextContents(),await gochara.locator(".gochara-phal-group li").allTextContents());
 assert.deepEqual(await rashiOnly.locator(".gochara-modifiers li").allTextContents(),await gochara.locator(".gochara-modifiers li").allTextContents());
 assert.match(await gochara.locator(".gochara-changes").innerText(),/11-12-2026 से 12-12-2026/);
 assert.deepEqual(await rashiOnly.locator(".gochara-changes li").allTextContents(),await gochara.locator(".gochara-changes li:not([data-kind='tara'])").allTextContents());
 assert.deepEqual(
  await rashiOnly.locator(".gochara-evidence > .table-wrap tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent))),
  await gochara.locator(".gochara-evidence > .table-wrap tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)))
 );
 await page.locator("#rashi-gochara-date").fill("2026-01-01");
 await page.locator("#rashi-gochara-run").click();
 assert.match(await rashiOnly.locator(".gochara-changes").innerText(),/पिछली तुलनीय दोपहर उपलब्ध नहीं/);
 assert.equal(await rashiOnly.locator(".gochara-phal-group li").count(),8);
 await page.locator("#rashi-gochara-date").fill("2027-01-01");
 await page.locator("#rashi-gochara-date").dispatchEvent("change");
 assert.equal(await rashiOnly.locator("tbody tr").count(),0);
 await page.locator("#rashi-gochara-sign").selectOption("");
 const ga=gochara.locator("#gochara-ashtakavarga");
 assert.equal(await ga.getAttribute("open"),null);
 await ga.locator("summary").click();
 const actual=await ga.locator("tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
 const birthBav=await av.locator("details tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
 const savMap=await av.locator(":scope > .table-wrap tbody tr").evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
 assert.equal(actual.length,9);
 for(let i=0;i<actual.length;i++){
  const [name,sign,bav,sav,lord,mark]=actual[i];
  const natalRow=birthBav.find(r=>r[0]===sign);
  assert.ok(natalRow);
  assert.equal(sav,savMap.find(r=>r[0]===sign)[1]);
  if(i<7){assert.equal(bav,natalRow[i+1]);assert.ok(["प्राप्त","प्राप्त नहीं"].includes(mark));assert.notEqual(lord,"—");}
  else{assert.deepEqual([bav,lord,mark],["—","—","—"]);}
 }
 await page.locator("#gochara-date").fill("2027-01-01");
 await page.locator("#gochara-date").dispatchEvent("change");
 assert.equal(await gochara.locator("tbody tr").count(),0);
 await page.locator("#gochara-run").click();
 assert.equal(await gochara.locator(".gochara-evidence > .table-wrap tbody tr").count(),9);
 assert.match(await page.locator("#gochara-status").textContent(),/01-01-2027/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"gochara mobile overflow");



 for(const lord of currentLords.slice(0,2))assert.ok((await worship.textContent()).includes(lord));

 assert.ok((await active.locator(".active-dasha-grid small").allTextContents()).every(v=>/\d{2}-\d{2}-\d{4} \d{2}:\d{2}:\d{2} से \d{2}-\d{2}-\d{4} \d{2}:\d{2}:\d{2}/.test(v)));

 assert.equal(await page.locator("#dasha-method").inputValue(),"nakshatra-time");
 assert.equal(await page.locator("#dasha-output > details").first().locator("summary").textContent(),"जन्म नक्षत्र का भयात–भभोग");
 const byTime=await page.locator("#dasha-status").textContent();
 await page.locator("#dasha-method").selectOption("lunar-arc");
 assert.equal(await active.count(),0);
 assert.equal(await page.locator("#dasha-output .dasha-period").count(),0);
 await page.locator("#dasha-run").click();
 assert.ok((await page.locator("#dasha-output .dasha-period").count())>=1&&(await page.locator("#dasha-output .dasha-period").count())<=2);
 assert.notEqual(await page.locator("#dasha-status").textContent(),byTime);
 await page.locator("#dasha-method").selectOption("nakshatra-time");
 await page.locator("#dasha-run").click();
 await page.locator("#dasha-output .dasha-period summary").first().click();
 assert.ok(await page.locator("#dasha-output .dasha-period").first().locator("tbody tr").count()>0);
 const panel=page.locator(".dasha-period").first().locator(".pratyantar-panel");
 assert.equal(await panel.locator("select").count(),0);
 await panel.locator("summary").click();
 await panel.locator("select").waitFor({state:"visible"});
 assert.ok(await panel.locator("tbody tr").count()>0);
 const count=await panel.locator("select option").count();
 if(count>1){await panel.locator("select").selectOption(String(count-1));assert.ok(await panel.locator("tbody tr").count()>0);}

 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"feature mobile overflow");

 // Historical birth date: the TT offset was different from today's.
 await page.locator("#date").fill("1985-01-01");
 assert.equal(await page.locator("#devotion-output").textContent(),"");
 assert.equal(await page.locator("#classical-yogas-output").textContent(),"");
 assert.equal(await page.locator("#graha-classical-output tbody tr").count(),0);
 assert.equal(await page.locator("#birth-panchang-output dd").count(),0);
 assert.equal(await page.locator("#bhava-chart").count(),0);
 assert.equal(await page.locator("#extra-chart svg").count(),0);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.equal(await page.locator("#grahas tr").count(),9);
 const details=await page.locator("#details dd").allTextContents();
 assert.equal(Number(details[2]),54.184);
 assert.match(details[4],/IERS|iers\.org/);
 await page.locator("#sensitivity-run").click();
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),6);
 for(const [date,source] of [["1971-12-31",/IERS/],["1962-07-01",/IERS/],["1961-07-01",/reconstructed UT1/],["1950-01-01",/historical Delta T/],["1900-01-01",/historical Delta T/]]){
  await page.locator("#date").fill(date);
  assert.equal(await page.locator("#results").isVisible(),false);
  await page.locator('button[type="submit"]').click();
  await page.locator("#results").waitFor({state:"visible"});
  assert.equal(await page.locator("#grahas tr").count(),9);
  assert.equal(await page.locator("#d1 [data-house]").count(),12);
  assert.equal(await page.locator("#d9 [data-house]").count(),12);
  const d=await page.locator("#details dd").allTextContents();
  assert.match(d[4],source);
  if(date<"1961-01-01")assert.match(await page.locator("#details dt").first().textContent(),/UT1/);
  if(date==="1950-01-01"){
   await page.locator("#dasha-run").click();
   assert.ok((await page.locator("#dasha-output .dasha-period").count())>=1&&(await page.locator("#dasha-output .dasha-period").count())<=2);
   assert.match(await page.locator("#dasha-output > details").first().locator("summary").textContent(),/भयात/);
   assert.equal(await page.locator(".active-dasha-grid strong").count(),3);
  }
 }
 // The adjacent civil date is valid input; earlier dates remain disallowed.
 await page.locator("#date").fill("1899-12-30");
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.equal(await page.locator("#date").evaluate(e=>e.validity.rangeUnderflow),true);
 await page.locator("#example").click();
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#node").selectOption("True");
 assert.equal(await identity.locator("dd").count(),0);
 assert.equal(await page.locator("#ashtakavarga-output tbody tr").count(),0);
 assert.equal(await page.locator("#gochara-output tbody tr").count(),0);
 assert.equal(await page.locator("#dasha-output .dasha-period").count(),0);
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),0);
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#lat").fill("80");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.match(await page.locator("#status").textContent(),/ध्रुवीय क्षेत्र/);
 await page.locator("#example").click();
 await page.locator("#date").fill("2024-11-03");
 await chooseTime("01:30:00");
 await page.locator("#clock-period").selectOption("AM");
 if(!await page.locator("#advanced-birth").evaluate(el=>el.open))await page.locator("#advanced-birth summary").click();
 await page.locator("#zone").fill("America/New_York");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#fold-label").isVisible(),true);
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator("#fold").selectOption("1");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#lagna-degree").textContent(),/लग्न स्फुट: .+ \d+°\d{2}′\d{2}″/);
 await page.locator("#clear-birth").click();
 assert.equal(await page.locator("#results").isVisible(),false);
 for(const id of ["date","clock-hour","clock-minute","place","lat","lon"])assert.equal(await page.locator("#"+id).inputValue(),"");
 assert.equal(await page.locator("#lagna-degree").textContent(),"");
 assert.equal(await page.locator("#fold-label").isVisible(),false);
 assert.equal(await page.locator("#birth-identity dd").count(),0);
 assert.deepEqual(external,[]);
 assert.deepEqual(errors,[]);
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 console.log("Mobile preview: real provider, both charts, node switch, error clearing, DST fold, no HTTP requests/storage");

 // Opening a result anchor must not invent birth data or calculate until requested.
 const deep=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 await deep.goto(pathToFileURL(path.resolve("preview/index.html")).href+"#sensitivity-heading");
 assert.equal(await deep.locator("#results").isVisible(),false);
 assert.equal(await deep.locator("#date").inputValue(),"");
 await deep.locator("#example").click();
 await deep.locator("#results").waitFor({state:"visible"});
 await deep.waitForFunction(()=>{const r=document.getElementById("sensitivity-heading").getBoundingClientRect();return r.top>=-2&&r.top<innerHeight/2;});
 await deep.close();
 // Separate desktop context keeps existing mobile SVG geometry snapshots intact.
 const wide=await browser.newPage({viewport:{width:1100,height:800}});
 await wide.goto(pathToFileURL(path.resolve("preview/index.html")).href);
 await wide.locator("#example").click();
 await wide.locator("#results").waitFor({state:"visible"});
 await wide.locator("#chart-zoom").click();
 assert.equal(await wide.locator("#d1").evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
 assert.equal(await wide.locator("#chart-zoom-note").isVisible(),false);
 await wide.setViewportSize({width:360,height:800});
 await wide.locator("#chart-zoom-note").waitFor({state:"visible"});
 await wide.setViewportSize({width:1100,height:800});
 await wide.locator("#chart-zoom-note").waitFor({state:"hidden"});
 await wide.close();

 // A failed or slow font must not silently print using fallback glyphs.
 for(const fail of [false,true]){
  const fontsPage=await browser.newPage({viewport:{width:360,height:800},isMobile:true});
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await fontsPage.route("https://ourhindudharm.github.io/Kundli/**",async route=>{
   const file=new URL(route.request().url()).pathname.split("/").pop()||"index.html";
   const types={"index.html":"text/html; charset=utf-8","style.css":"text/css","bundle.js":"application/javascript","devanagari-5.3.2.woff2":"font/woff2"};
   if(file==="devanagari-5.3.2.woff2"){
    await gate;
    if(fail)return route.abort();
   }
   return Object.hasOwn(types,file)?route.fulfill({contentType:types[file],body:readFileSync("preview/"+file)}):route.abort();
  });
  try{
   await fontsPage.goto("https://ourhindudharm.github.io/Kundli/",{waitUntil:"domcontentloaded"});
   await fontsPage.locator("#example").click();
   await fontsPage.locator("#results").waitFor({state:"visible"});
   assert.equal(await fontsPage.locator("#print-kundli").isEnabled(),false);
   await fontsPage.evaluate(()=>{
    window.__prints=0;window.print=()=>{window.__prints++;};
    document.getElementById("print-kundli").dispatchEvent(new Event("click"));
   });
   assert.equal(await fontsPage.evaluate(()=>window.__prints),0);
   release();
   await fontsPage.waitForFunction(state=>document.getElementById("print-kundli").dataset.fontState===state,fail?"error":"ready");
   assert.equal(await fontsPage.locator("#print-kundli").isEnabled(),!fail);
   if(fail){
    assert.match(await fontsPage.locator("#print-font-status").textContent(),/फ़ॉन्ट नहीं लोड हुआ/);
    await fontsPage.evaluate(()=>document.getElementById("print-kundli").dispatchEvent(new Event("click")));
    assert.equal(await fontsPage.evaluate(()=>window.__prints),0);
   }else{
    await fontsPage.locator("#print-kundli").click();
    assert.equal(await fontsPage.evaluate(()=>window.__prints),1);
   }
  }finally{release();await fontsPage.close();}
 }
 console.log("Print font gate: delayed load and rejected download verified");

 // Simulate the exact cross-origin Blogger/Pages pair without external traffic.
 const embed=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 await embed.route("https://ourhindudharm.blogspot.com/p/janam-kundli.html",route=>route.fulfill({contentType:"text/html; charset=utf-8",body:"<!doctype html><meta name='viewport' content='width=device-width, initial-scale=1'>"+readFileSync("integration/blogger-preview.html","utf8")}));
 await embed.route("https://ourhindudharm.github.io/Kundli/**",route=>{
  const file=new URL(route.request().url()).pathname.split("/").pop()||"index.html";
  const types={"index.html":"text/html; charset=utf-8","style.css":"text/css","bundle.js":"application/javascript","devanagari-5.3.2.woff2":"font/woff2"};
  if(file==="index.html"){
   const pageSource=readFileSync("preview/index.html","utf8")
    .replace('href="style.css"','href="style.css?v=0123456789abcdef1234"')
    .replace('src="bundle.js"','src="bundle.js?v=fedcba9876543210abcd"');
   return route.fulfill({contentType:types[file],body:pageSource});
  }
  return Object.hasOwn(types,file)?route.fulfill({contentType:types[file],body:readFileSync("preview/"+file)}):route.abort();
 });
 await embed.goto("https://ourhindudharm.blogspot.com/p/janam-kundli.html");
 const frame=embed.frameLocator("#ohd-kundli-frame");
 await embed.waitForFunction(()=>document.querySelector("#ohd-kundli-frame").style.height!=="1050px");
 const before=await embed.locator("#ohd-kundli-frame").evaluate(e=>e.offsetHeight);
 // Single tap must calculate and resize the embedded preview.
 await frame.locator("#example").click();
 await frame.locator("#results").waitFor({state:"visible"}).catch(async e=>{throw Error(e.message+"; status: "+await frame.locator("#status").textContent());});
 assert.equal(await frame.locator("#print-kundli").isVisible(),true);
 assert.equal(await frame.locator("#print-embed-note").count(),0);
 // Wait for adaptive iframe height and font layout before tapping a moving button.
 await embed.waitForFunction(h=>document.querySelector("#ohd-kundli-frame").offsetHeight>h+200,before);
 const child=embed.frames().find(f=>f.url().startsWith("https://ourhindudharm.github.io/Kundli/"));
 assert.ok(child);
 await child.evaluate(async()=>{
  await document.fonts.ready;
  window.__printCalls=0;window.__printClicks=0;
  window.print=()=>{window.__printCalls++;};
  document.getElementById("print-kundli").addEventListener("click",()=>window.__printClicks++);
 });
 // An expanding cross-origin frame has its own viewport as well as the
 // outer mobile viewport. Bring the actual button into the outer viewport
 // and wait for stable layout, then use a real touchscreen tap.
 const printButton=frame.locator("#print-kundli");
 await printButton.scrollIntoViewIfNeeded();
 const frameBox=await embed.locator("#ohd-kundli-frame").boundingBox();
 const buttonBox=await printButton.boundingBox();
 assert.ok(frameBox&&buttonBox);
 await embed.evaluate(y=>window.scrollTo({top:window.scrollY+y-innerHeight/2,behavior:"instant"}),buttonBox.y+buttonBox.height/2);
 await embed.waitForFunction(()=>{
  const f=document.getElementById("ohd-kundli-frame");
  const now=[f.getBoundingClientRect().top,f.offsetHeight,window.scrollY].join(":");
  if(window.__ohdLayoutSample===now)window.__ohdStableFrames=(window.__ohdStableFrames||0)+1;
  else{window.__ohdLayoutSample=now;window.__ohdStableFrames=0;}
  return window.__ohdStableFrames>=4;
 });
 const tapBox=await printButton.boundingBox();
 assert.ok(tapBox);
 const x=tapBox.x+tapBox.width/2,y=tapBox.y+tapBox.height/2;
 assert.ok(await embed.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==="ohd-kundli-frame",{x,y}),"print button center reaches the embedded frame");
 await embed.touchscreen.tap(x,y);
 await child.waitForFunction(()=>window.__printCalls===1,{},{timeout:10000}).catch(async e=>{
  const state=await child.evaluate(()=>({clicks:window.__printClicks,calls:window.__printCalls,resultsHidden:document.getElementById("results").hidden}));
  throw Error(e.message+"; actual iframe print tap state "+JSON.stringify(state));
 });
 assert.equal(await child.evaluate(()=>window.__printClicks),1,"one real iframe tap reaches print button");
 assert.equal(await child.evaluate(()=>window.__printCalls),1,"The in-frame print button invokes the frame print function");
 assert.equal(embed.url(),"https://ourhindudharm.blogspot.com/p/janam-kundli.html");
 assert.equal(embed.context().pages().length,1);
 assert.equal(await embed.locator("#ohd-kundli-embed a[target=_blank]").count(),0);
 // Verify real touch navigation moves the outer cross-origin viewport too.
 await frame.locator('.kundli-jump a[href="#graha-heading"]').tap();
 await child.waitForFunction(()=>location.hash==="#graha-heading");
 let grahaVisible=false;
 for(let attempt=0;attempt<30;attempt++){
  const box=await frame.locator("#graha-heading").boundingBox();
  if(box&&box.y>=-5&&box.y<300){grahaVisible=true;break;}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 assert.ok(grahaVisible,"embedded graha heading is visible in the outer mobile viewport");
 assert.equal(embed.url(),"https://ourhindudharm.blogspot.com/p/janam-kundli.html");


 await embed.waitForFunction(h=>document.querySelector("#ohd-kundli-frame").offsetHeight>h+200,before);
 const after=await embed.locator("#ohd-kundli-frame").evaluate(e=>e.style.height);
 await embed.evaluate(()=>window.postMessage({type:"ohd-kundli-height",height:9999},"*"));
 assert.equal(await embed.locator("#ohd-kundli-frame").evaluate(e=>e.style.height),after);
 console.log("Blogger cross-origin preview: real chart, adaptive height, unrelated message rejected");

 // Simulate the platform's private port, local response and offline print renderer.
 // The same calculated form stays open without exposing report text to window messaging.
 const key=Buffer.from(await embed.evaluate(()=>[...crypto.getRandomValues(new Uint8Array(32))]));
 await embed.route("https://ourhindudharm.github.io/Kundli/.ohd-print-key",route=>{
  assert.equal(route.request().headers()["x-ohd-print"],"2");
  return route.fulfill({headers:{"X-OHD-Print":"2","Cache-Control":"no-store"},body:key});
 });
 await embed.evaluate(()=>{
  window.hostEvents=[];
  const target=document.querySelector("#ohd-kundli-frame").contentWindow;
  const origin="https://ourhindudharm.github.io";
  addEventListener("message",e=>{
   if(e.source!==target||e.origin!==origin)return;
   window.hostEvents.push(JSON.stringify(e.data));
   if(e.data!=="ohd-print-ready-v2")return;
   const channel=new MessageChannel();
   channel.port1.onmessage=e=>{window.sealed=e.data;channel.port1.postMessage("opened");};
   target.postMessage("ohd-print-channel-v2",origin,[channel.port2]);
  });
  target.postMessage("ohd-print-probe-v2",origin);
 });
 await child.waitForFunction(()=>document.querySelector("#print-kundli").textContent==="PDF सहेजें",null,{timeout:8000});
 await child.evaluate(()=>document.querySelector("#print-kundli").click());
 assert.equal(await embed.evaluate(()=>window.sealed),undefined,"Synthetic button click cannot export");
 await printButton.tap();
 await embed.waitForFunction(()=>!!window.sealed,null,{timeout:8000});
 const payload=await embed.evaluate(()=>window.sealed);
 assert.doesNotMatch(payload,/पिथौरागढ़|<section|जन्म/);
 assert.ok(payload.length<1000000);
 assert.doesNotMatch(await embed.evaluate(()=>JSON.stringify(window.hostEvents)),/पिथौरागढ़|<section|जन्म|v2\./);
 const [tag,nonce,bytes]=payload.split(".");
 assert.equal(tag,"v2");
 const {webcrypto}=await import("node:crypto");
 const imported=await webcrypto.subtle.importKey("raw",key,"AES-GCM",false,["decrypt"]);
 const html=Buffer.from(await webcrypto.subtle.decrypt({name:"AES-GCM",iv:Buffer.from(nonce,"base64")},imported,Buffer.from(bytes,"base64"))).toString();
 assert.ok(html.startsWith("<style>")&&html.includes("data:font/woff2;base64,"));
 assert.doesNotMatch(html,/<form\b|<script\b|<iframe\b|<input\b|<button\b|id="kundli-screen"|Asia\/Kolkata|मूल गणना रिपोर्ट/);
 assert.match(html,/पिथौरागढ़/);
 const offline=await browser.newPage({viewport:{width:360,height:800},isMobile:true,javaScriptEnabled:false});
 const loads=[];
 offline.on("request",r=>{if(/^https?:/.test(r.url()))loads.push(r.url());});
 await offline.emulateMedia({media:"print"});
 const preamble='<!doctype html><html lang="hi"><head><meta charset="utf-8"><title>जन्मपत्रिका | OurHinduDharm</title><meta http-equiv="Content-Security-Policy" content="default-src \u0027none\u0027; style-src \u0027unsafe-inline\u0027; img-src data:; font-src data:; base-uri \u0027none\u0027; form-action \u0027none\u0027">';
 await offline.setContent(preamble+html);
 assert.equal(await offline.title(),"जन्मपत्रिका | OurHinduDharm");
 await offline.evaluate(()=>document.fonts.ready);
 assert.equal(await offline.locator("svg:visible").count(),4);
 assert.equal(await offline.locator("#patrika-grahas tr:visible").count(),9);
 assert.equal(await offline.locator("#patrika-current-period tbody tr").count(),3);
 assert.ok(await offline.evaluate(()=>[...document.fonts].some(f=>f.status==="loaded")));
 assert.equal(await offline.locator("#patrika-values").textContent(),await child.locator("#patrika-values").textContent());
 const appPdf=await offline.pdf({preferCSSPageSize:true,printBackground:true});
 assert.equal((appPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,2);
 if(proofDir)writeFileSync(path.join(proofDir,"janma-patrika-app.pdf"),appPdf);
 assert.deepEqual(loads,[]);
 await offline.close();
 assert.equal(await child.evaluate(()=>window.__printCalls),1);
 assert.equal(embed.url(),"https://ourhindudharm.blogspot.com/p/janam-kundli.html");
 assert.equal(await frame.locator("#results").isVisible(),true);
 console.log("Blogger to app port and offline two-page print verified");

 // Long allowed personal values must stay legible on two sheets.
 // Keep this stress fixture separate from the standard two-page proofs.
 if(proofDir){
  const stress=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
  try{
   await stress.goto(pathToFileURL(path.resolve("preview/index.html")).href);
   await stress.locator("#example").click();
   await stress.locator("#results").waitFor({state:"visible"});
   await stress.locator(".patrika-personal summary").click();
   for(const [field,n,marker] of [["name",60,"NAMEEND"],["gotra",40,"GOTRAEND"],["father",60,"FATHEREND"],["mother",60,"MOTHEREND"]]){
    const value="W".repeat(n-marker.length-1)+" "+marker;
    await stress.locator("#patrika-"+field).fill(value);
   }
   await stress.locator("#place").fill("W".repeat(91)+" PLACEEND");
   await stress.locator("#advanced-birth summary").click();
   await stress.locator("#lat").fill("29.5828");
   await stress.locator("#lon").fill("80.2182");
   await stress.locator("#zone").fill("Asia/Kolkata");
   await stress.locator('button[type="submit"]').click();
   await stress.locator("#results").waitFor({state:"visible"});
   await stress.waitForFunction(()=>document.getElementById("print-kundli").dataset.fontState==="ready");
   await stress.emulateMedia({media:"print"});
   await stress.evaluate(()=>document.fonts.ready);
   assert.ok(await stress.locator("#patrika-values dd").evaluateAll(cells=>cells.every(e=>e.scrollWidth<=e.clientWidth+1)),"Long personal values wrap within their own fields");
   assert.equal(await stress.locator("#patrika-grahas tr:visible").count(),9);
   for(const style of ["north","south"]){
    assert.equal(await stress.locator("#janma-patrika").evaluate(e=>e.classList.contains("patrika-compact")),true);
    const h=await stress.locator("#janma-patrika").evaluate(e=>e.getBoundingClientRect().height);
    const geometry=await stress.locator(".patrika-frame").evaluate(e=>[...e.children].map(n=>({name:n.className||n.id||n.tagName,height:n.getBoundingClientRect().height})));
    console.log("Maximum-length "+style+" print geometry",JSON.stringify({h,geometry}));
    assert.ok(h<273*96/25.4,"Maximum-length "+style+" cover fits printable A4: "+h+"px");
    assert.ok(await stress.locator("#patrika-values dd").evaluateAll(cells=>cells.every(e=>e.scrollWidth<=e.clientWidth+1)));
    for(const id of ["patrika-d1","patrika-chandra","patrika-d9","patrika-bhava"])assert.ok(await stress.locator("#"+id+" svg").evaluate(e=>e.getBoundingClientRect().width>=60*96/25.4-.5),"Readable long-detail chart");
    const longPdf=await stress.pdf({preferCSSPageSize:true,printBackground:true});
    assert.equal((longPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,2);
    writeFileSync(path.join(proofDir,"janma-patrika-long-"+style+".pdf"),longPdf);
    if(style==="north"){
     await stress.emulateMedia({media:"screen"});
     await stress.locator("#chart-style").selectOption("south");
     await stress.emulateMedia({media:"print"});
     await stress.evaluate(()=>document.fonts.ready);
    }
   }
  }finally{await stress.close();}
 }
}finally{await browser.close()}
