import assert from "node:assert/strict";
import {chromium} from "playwright-core";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {readFileSync} from "node:fs";
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",headless:true,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 const errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 await page.goto(pathToFileURL(path.resolve("preview/index.html")).href);
 assert.equal(await page.locator(".kundli-hero h1").textContent(),"जन्म कुण्डली");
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

 // Single 12-hour clock: noon, midnight, explicit next-day and identical birth instant.
 await page.locator("#example").click();
 await page.locator("#date").fill("1996-07-28");
 await page.locator("#time").fill("12:55");
 assert.equal(await page.locator("#clock-period").inputValue(),"PM");
 assert.equal(await page.locator("#clock-next-day").isDisabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/28-07-1996 · 12:55/);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#birth-clock-summary").textContent(),/28-07-1996 · 12:55/);
 await page.locator("#clock-period").selectOption("AM");
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.equal(await page.locator("#clock-next-day").isEnabled(),true);
 assert.match(await page.locator("#clock-normalized").textContent(),/28-07-1996 · 00:55/);
 await page.locator("#clock-next-day").check();
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 00:55/);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#birth-clock-summary").textContent(),/29-07-1996 · 00:55/);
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
 assert.match(await page.locator("#clock-normalized").textContent(),/29-07-1996 · 12:55/);
 await page.locator("#clock-period").selectOption("AM");
 assert.equal(await page.locator("#clock-next-day").isChecked(),false);
 await page.locator("#clock-next-day").check();
 await page.locator("#date").fill("2026-12-12");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.match(await page.locator("#status").textContent(),/समर्थित अवधि/);
 await page.locator("#clear-birth").click();
 assert.equal(await page.locator("#clock-period").inputValue(),"");
 assert.equal(await page.locator("#time").inputValue(),"");
 assert.equal(await page.locator("#clock-next-day").isChecked(),false);
 assert.equal(await page.locator("#clock-next-day").isDisabled(),true);
 assert.equal(await page.locator("#clock-normalized").textContent(),"");
 assert.equal(await page.locator("#time").isDisabled(),false);
 await page.locator("#example").click();
 await page.locator("#place").fill("Pithoragarh");
 await page.locator("#place-results-label").waitFor({state:"visible"});
 const options=await page.locator("#place-results option").allTextContents();
 assert.ok(options.slice(1).some(x=>/Pithoragarh|पिथौरागढ़/i.test(x)));
 const index=options.slice(1).findIndex(x=>/Pithoragarh|पिथौरागढ़/i.test(x));
 await page.locator("#place-results").selectOption(String(index));
 assert.equal(await page.locator("#lat").inputValue(),"29.5828");
 assert.equal(await page.locator("#lon").inputValue(),"80.2182");
 assert.equal(await page.locator("#zone").inputValue(),"Asia/Kolkata");
 await page.locator("#place").fill("zzzznotacity");
 assert.equal(await page.locator("#lat").inputValue(),"");
 assert.equal(await page.locator("#lon").inputValue(),"");
 assert.equal(await page.locator("#place-results-label").isVisible(),false);
 await page.locator("#example").click();
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.equal(await page.locator("#grahas tr").count(),9);
 // Basic export is browser-local; never request payment or an external report.
 assert.equal(await page.locator("#print-kundli").isVisible(),true);
 assert.equal(await page.locator("#print-metadata").isVisible(),false);
 await page.evaluate(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
 await page.locator("#print-kundli").click();
 assert.equal(await page.evaluate(()=>window.__printCalls),1);
 await page.emulateMedia({media:"print"});
 assert.equal(await page.locator("#print-metadata").isVisible(),true);
 assert.match(await page.locator("#print-metadata").textContent(),/अयनांश/);
 assert.equal(await page.locator("#birth-form").isVisible(),false);
 assert.equal(await page.locator("#print-kundli").isVisible(),false);
 assert.equal(await page.locator("#d1 svg").isVisible(),true);
 assert.equal(await page.locator("#d9 svg").isVisible(),true);
 assert.equal(await page.locator("#grahas tr:visible").count(),9);
 assert.equal(await page.locator("#results>.feature:visible").count(),0);
 await page.emulateMedia({media:"screen"});
 assert.equal(await page.locator("#print-metadata").isVisible(),false);

 const identity=page.locator("#birth-identity");
 assert.deepEqual(await identity.locator("dt").allTextContents(),["लग्न","जन्म राशि","जन्म नक्षत्र","नवांश लग्न"]);
 const moon=page.locator("#grahas tr").filter({has:page.locator("td", {hasText:/^चन्द्र$/})});
 const cells=await moon.locator("td").allTextContents();
 const values=await identity.locator("dd").allTextContents();
 assert.equal(values[1],cells[1]);
 assert.equal(values[2],cells[3]+" · चरण "+cells[4]);
 assert.ok(values.every(Boolean));

 assert.equal(await page.locator("#d1 [data-house]").count(),12);
 assert.equal(await page.locator("#d9 [data-house]").count(),12);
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
 assert.equal(await page.locator("#graha-classical-output tbody tr").count(),0);
 const beforeClassical=await page.locator("#grahas").innerHTML();
 assert.equal(await page.locator("#classical-yogas-output").textContent(),"");
 const preYoga=await page.locator("#grahas").innerHTML();
 assert.equal(await page.locator("#devotion-output").textContent(),"");
 assert.equal(await page.locator("#dosha-output").textContent(),"");
 const preDevotion=await page.locator("#grahas").innerHTML();
 await page.locator("#devotion-run").click();
 assert.match(await page.locator("#devotion-status").textContent(),/चरकारक/);
 assert.match(await page.locator("#devotion-output").textContent(),/7 कारक मत/);
 assert.match(await page.locator("#devotion-output").textContent(),/8 कारक मत/);
 assert.equal(await page.locator("#grahas").innerHTML(),preDevotion);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"devotion mobile overflow");
 assert.equal(await page.locator("#dosha-output").textContent(),"");
 await page.locator("#dosha-run").click();
 assert.match(await page.locator("#dosha-status").textContent(),/पारंपरिक ग्रह-संयोजन/);
 assert.equal(await page.locator("#dosha-output details").count(),5);
 assert.match(await page.locator("#dosha-output").textContent(),/राहु–केतु की स्थिति/);
 assert.match(await page.locator("#dosha-output").textContent(),/चन्द्र–केतु/);
 assert.match(await page.locator("#dosha-output").textContent(),/ग्रहणजन्म विचार/);
 assert.match(await page.locator("#dosha-output").textContent(),/गण्डमूल एवं गण्डान्त/);
 assert.match(await page.locator("#dosha-output").textContent(),/अभुक्तमूल/);
 assert.match(await page.locator("#dosha-output").textContent(),/माङ्गलिक दोष/);
 assert.match(await page.locator("#dosha-output").textContent(),/पितृदोष/);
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
 assert.equal(await page.locator("#graha-classical-output details").getAttribute("open"),null);
 assert.match(await page.locator("#graha-classical-output details").textContent(),/बृहज्जातक/);
 assert.equal(await page.locator("#grahas").innerHTML(),beforeClassical);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"graha analysis mobile overflow");
 await page.locator("#birth-panchang-run").click();
 assert.deepEqual(await page.locator("#birth-panchang-output dt").allTextContents(),["जन्म वार","जन्म तिथि","नक्षत्र","योग","करण"]);
 assert.equal((await page.locator("#birth-panchang-output dd").allTextContents())[2],(await page.locator("#birth-identity dd").allTextContents())[2]);
 assert.ok(!(await page.locator("#birth-panchang-output dd").first().textContent()).includes("उपलब्ध नहीं"));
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
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"bhava mobile overflow");
 await page.locator("#sensitivity-radius").selectOption("5");
 await page.locator("#sensitivity-run").click();
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),6);
 assert.match(await page.locator("#sensitivity-status").textContent(),/11 जन्मक्षण/);
 await page.locator("#sensitivity-radius").selectOption("15");
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),0);
 await page.locator("#sensitivity-run").click();
 assert.match(await page.locator("#sensitivity-status").textContent(),/31 जन्मक्षण/);
 await page.locator("#dasha-run").click();
 assert.match(await page.locator("#dasha-status").textContent(),/अवधि चुनें/);
 await page.clock.setFixedTime(new Date("2026-12-12T06:00:00Z"));
 await page.locator("#dasha-year").selectOption("365.25");
 // The exported packet is explicit, local and based on the same chart and dasha settings.
 const downloadPromise=page.waitForEvent("download");
 await page.locator("#export-report-data").click();
 const dataFile=await downloadPromise;
 const data=JSON.parse(readFileSync(await dataFile.path(),"utf8"));
 assert.equal(data.schema,"ohd-kundli-report-data-v1");
 assert.equal(data.graha.length,9);
 assert.equal(data.houses.D1.length,12);
 assert.equal(data.houses.D9.length,12);
 assert.equal(data.sripati.placements.length,9);
 assert.equal(data.yogas.rules.length,11);
 assert.equal(data.bhavaContext.houses.length,12);
 assert.equal(data.bhavaContext.houses.flatMap(h=>h.occupants).length,9);
 assert.equal(data.doshas.pitri.rules.length,2);
 assert.equal(data.doshas.mangala.popularScreen.length,3);
 assert.equal(data.doshas.pitri.coverage,"partial");
 assert.equal(data.gandanta.rules.length,4);
 assert.equal(data.eclipseBirth.solar.status,"absent");
 assert.equal(data.nodeContext.conjunctions.length,14);
 assert.equal(data.remedyGuidance.planets.length,9);
 assert.equal(data.remedyGuidance.strengthening.status,"withheld");
 assert.deepEqual(data.remedyGuidance.strengthening.recommendations,[]);
 assert.equal(data.nodeContext.placements.length,2);
 assert.equal(data.nodeContext.rahuDashaRule.house,data.graha.find(g=>g.id.endsWith("Rahu")).house);
 assert.equal(data.eclipseBirth.lunar.status,"absent");
 assert.equal(data.gandanta.gandamula.nakshatra,data.graha.find(g=>g.id==="Moon").nakshatra);
 assert.ok(data.gandanta.rules.every(r=>["present","absent","boundary"].includes(r.status)),JSON.stringify(data.gandanta.rules));
 assert.ok(["shubha","papa","mixed","absent"].includes(data.kartari.status));
 assert.ok(Array.isArray(data.kartari.second)&&Array.isArray(data.kartari.twelfth));
 assert.equal(Object.keys(data.kartari.classification).length,9);
 assert.equal(data.devotional.length,2);
 assert.equal(data.dasha.yearDays,365.25);
 assert.equal(data.dasha.balanceMethod,"nakshatra-time");
 assert.equal(data.dasha.asOfMs,Date.parse("2026-12-12T06:00:00Z"));
 assert.match(await page.locator("#report-data-status").textContent(),/निजी जन्म विवरण/);
 await dataFile.delete();

 await page.locator("#dasha-run").click();
 assert.ok(await page.locator("#dasha-output .dasha-period").count()>=9);
 const active=page.locator(".active-dasha");
 assert.match(await active.textContent(),/12-12-2026/);
 assert.equal(await active.locator(".active-dasha-grid strong").count(),3);
 const worship=active.locator("#dasha-devotion");
 assert.equal(await worship.getAttribute("open"),null);
 await worship.locator("summary").click();
 assert.match(await worship.textContent(),/अवतार-संबंध/);
 assert.match(await worship.textContent(),/विशेष दशा-शान्ति का विधान नहीं/);
 const currentLords=await active.locator(".active-dasha-grid strong").allTextContents();
 for(const lord of currentLords.slice(0,2))assert.ok((await worship.textContent()).includes(lord));

 assert.ok((await active.locator(".active-dasha-grid small").allTextContents()).every(v=>/\d{2}-\d{2}-\d{4} से \d{2}-\d{2}-\d{4}/.test(v)));

 assert.equal(await page.locator("#dasha-method").inputValue(),"nakshatra-time");
 assert.equal(await page.locator("#dasha-output > details").first().locator("summary").textContent(),"जन्म नक्षत्र का भयात–भभोग");
 const byTime=await page.locator("#dasha-status").textContent();
 await page.locator("#dasha-method").selectOption("lunar-arc");
 assert.equal(await active.count(),0);
 assert.equal(await page.locator("#dasha-output .dasha-period").count(),0);
 await page.locator("#dasha-run").click();
 assert.ok(await page.locator("#dasha-output .dasha-period").count()>=9);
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
   assert.ok(await page.locator("#dasha-output .dasha-period").count()>=9);
   assert.match(await page.locator("#dasha-output > details").first().locator("summary").textContent(),/भयात/);
   assert.equal(await page.locator(".active-dasha-grid strong").count(),3);
  }
 }
 await page.locator("#date").fill("1899-12-31");
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.equal(await page.locator("#date").evaluate(e=>e.validity.rangeUnderflow),true);
 await page.locator("#example").click();
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 await page.locator("#node").selectOption("True");
 assert.equal(await identity.locator("dd").count(),0);
 assert.equal(await page.locator("#dasha-output .dasha-period").count(),0);
 assert.equal(await page.locator("#sensitivity-output tbody tr").count(),0);
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 await page.locator("#lat").fill("80");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#results").isVisible(),false);
 assert.match(await page.locator("#status").textContent(),/Polar/);
 await page.locator("#example").click();
 await page.locator("#date").fill("2024-11-03");
 await page.locator("#time").fill("01:30:00");
 await page.locator("#clock-period").selectOption("AM");
 await page.locator("#zone").fill("America/New_York");
 await page.locator('button[type="submit"]').click();
 assert.equal(await page.locator("#fold-label").isVisible(),true);
 assert.equal(await page.locator("#results").isVisible(),false);
 await page.locator("#fold").selectOption("1");
 await page.locator('button[type="submit"]').click();
 await page.locator("#results").waitFor({state:"visible"});
 assert.match(await page.locator("#lagna-degree").textContent(),/लग्न स्फुट: \d+\.\d{4}°/);
 await page.locator("#clear-birth").click();
 assert.equal(await page.locator("#results").isVisible(),false);
 for(const id of ["date","time","place","lat","lon"])assert.equal(await page.locator("#"+id).inputValue(),"");
 assert.equal(await page.locator("#lagna-degree").textContent(),"");
 assert.equal(await page.locator("#fold-label").isVisible(),false);
 assert.equal(await page.locator("#birth-identity dd").count(),0);
 assert.deepEqual(external,[]);
 assert.deepEqual(errors,[]);
 assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
 console.log("Mobile preview: real provider, both charts, node switch, error clearing, DST fold, no HTTP requests/storage");

 // Simulate the exact cross-origin Blogger/Pages pair without external traffic.
 const embed=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
 await embed.route("https://ourhindudharm.blogspot.com/p/janam-kundli.html",route=>route.fulfill({contentType:"text/html; charset=utf-8",body:"<!doctype html><meta name='viewport' content='width=device-width, initial-scale=1'>"+readFileSync("integration/blogger-preview.html","utf8")}));
 await embed.route("https://ourhindudharm.github.io/Kundli/**",route=>{
  const file=new URL(route.request().url()).pathname.split("/").pop()||"index.html";
  const types={"index.html":"text/html; charset=utf-8","style.css":"text/css","bundle.js":"application/javascript"};
  return Object.hasOwn(types,file)?route.fulfill({contentType:types[file],body:readFileSync("preview/"+file)}):route.abort();
 });
 await embed.goto("https://ourhindudharm.blogspot.com/p/janam-kundli.html");
 const frame=embed.frameLocator("#ohd-kundli-frame");
 await frame.locator("#example").click();
 await embed.waitForFunction(()=>document.querySelector("#ohd-kundli-frame").style.height!=="1050px");
 const before=await embed.locator("#ohd-kundli-frame").evaluate(e=>e.offsetHeight);
 // Trigger the actual form submission after the parent height has settled.
 // A moving iframe can make a coordinate click miss the submit control.
 await frame.locator("#birth-form").evaluate(form=>{
  if(!form.reportValidity())throw Error("Embedded example invalid: "+[...form.querySelectorAll(":invalid")].map(e=>e.id).join(","));
  form.requestSubmit();
 });
 await frame.locator("#results").waitFor({state:"visible"}).catch(async e=>{throw Error(e.message+"; status: "+await frame.locator("#status").textContent());});
 assert.equal(await frame.locator("#print-kundli").isVisible(),false);
 assert.equal(await frame.locator("#print-embed-note").isVisible(),true);

 await embed.waitForFunction(h=>document.querySelector("#ohd-kundli-frame").offsetHeight>h+200,before);
 const after=await embed.locator("#ohd-kundli-frame").evaluate(e=>e.style.height);
 await embed.evaluate(()=>window.postMessage({type:"ohd-kundli-height",height:9999},"*"));
 assert.equal(await embed.locator("#ohd-kundli-frame").evaluate(e=>e.style.height),after);
 console.log("Blogger cross-origin preview: real chart, adaptive height, unrelated message rejected");
}finally{await browser.close()}
