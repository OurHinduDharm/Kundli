import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("city attribution retains source and license without external iframe navigation",()=>{
 const html=readFileSync(new URL("../preview/index.html",import.meta.url),"utf8");
 const footer=html.match(/<footer[^>]*id="city-attribution"[^>]*>([\s\S]*?)<\/footer>/i)?.[1];
 assert.ok(footer,"city attribution footer is present");
 assert.match(footer,/<summary>शहर सूची: GeoNames \(CC BY 4\.0\)<\/summary>/);
 assert.match(footer,/OurHinduDharm Panchang से पुनः उपयोग/);
 const lines=footer.split("\n").map(line=>line.trim());
 assert.deepEqual(lines.slice(3,5),[
  "स्रोत: https://www.geonames.org/<br>",
  "लाइसेंस: https://creativecommons.org/licenses/by/4.0/"
 ]);
 assert.doesNotMatch(footer,/<a\b|\bhref\s*=|\bonclick\s*=/i);
 // Keep the useful in-page navigation untouched.
 assert.match(html,/<a href="#birth-form"/);
});
