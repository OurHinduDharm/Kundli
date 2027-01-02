import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const script=fileURLToPath(new URL("../scripts/fetch-iers-c04.sh",import.meta.url));
const primary="https://datacenter.iers.org/data/254/eopc04_20u24.1962-now.txt";
const mirror="https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now";
test("official C04 download succeeds, falls back, or fails closed",()=>{
 const dir=mkdtempSync(join(tmpdir(),"ohd-iers-"));
 try{
  // Synthetic bytes exercise only network selection; actual audits still validate real C04.
  writeFileSync(join(dir,"curl"),`#!/usr/bin/env bash
set -eu
url=""
out=""
while [[ $# -gt 0 ]]; do
 case "$1" in
   https://*) url="$1"; shift;;
   -o) out="$2"; shift 2;;
   *) shift;;
 esac
done
if [[ "$url" == "${primary}" && "$MODE" == primary ]]; then
 printf primary > "$out"
elif [[ "$url" == "${mirror}" && "$MODE" == mirror ]]; then
 printf mirror > "$out"
elif [[ "$url" == "${primary}" && "$MODE" == mirror ]]; then
 # Empty success must not prevent the valid fallback.
 : > "$out"
else
 printf partial > "$out"
 exit 28
fi
`,{mode:0o755});
  for(const [mode,expected] of [["primary",primary],["mirror",mirror],["fail",null]]){
   const output=join(dir,mode+".txt");
   const r=spawnSync("bash",[script,output],{encoding:"utf8",env:{...process.env,PATH:dir+":"+process.env.PATH,MODE:mode}});
   if(expected){
    assert.equal(r.status,0,r.stderr);
    assert.equal(r.stdout.trim(),expected);
    assert.equal(readFileSync(output,"utf8"),mode);
   }else{
    assert.equal(r.status,1);
    assert.equal(r.stdout,"");
    assert.ok(!existsSync(output));
   }
   assert.ok(readdirSync(dir).every(name=>!name.startsWith(mode+".txt.part.")));
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
