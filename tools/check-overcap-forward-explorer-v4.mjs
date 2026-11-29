import assert from "node:assert/strict";
import fs from "node:fs";
import {availableRoutes,matchesReplay} from "../public/soldiers/modern/forward-training.js";
const d=JSON.parse(fs.readFileSync("public/data/overcap-forward-training-explorer-v4.json","utf8"));
assert.equal(d.schema,"ATLAS_FORWARD_TRAINING_EXPLORER_V4_27");
assert.equal(d.cases.length,48);
assert.equal(d.actualGameCertified,false);assert.equal(d.normalizationComplete,false);
for(const c of d.cases){
 assert(c.frontier.length>0);
 assert.equal(availableRoutes(c,0,0)[0].path.length,0);
 for(const r of c.frontier){
  assert.equal(d.statKeys.filter(k=>k!=="mana").reduce((n,k)=>n+r.effective[k],0),r.score);
  assert(!c.frontier.some(q=>q.score>=r.score&&q.days<=r.days&&q.cost<=r.cost&&(q.score>r.score||q.days<r.days||q.cost<r.cost)));
  assert(availableRoutes(c,r.cost,r.days).includes(r));
 }
}
const c=d.cases.find(c=>c.id==="STR_SOLDIER_M:MAX");
assert.equal(availableRoutes(c,80000,114)[0].score,889);
assert.equal(availableRoutes(c,0,0)[0].score,711);
for(const r of d.runs){
 assert(matchesReplay(r,c,c.best));
 assert(!matchesReplay(r,c,c.baseline));
}
assert.equal(d.runs.reduce((n,r)=>n+r.members.length,0),12);
const html=fs.readFileSync("public/soldiers/modern/forward-training.html","utf8"),js=fs.readFileSync("public/soldiers/modern/forward-training.js","utf8");
for(const id of [...js.matchAll(/\$\("([a-zA-Z]+)"\)/g)].map(m=>m[1]))assert(html.includes('id="'+id+'"'),"MISSING_CONTROL:"+id);
assert(fs.readFileSync("public/soldiers/modern/index.html","utf8").includes('href="./forward-training.html"'));
console.log("PASS explorer data, Pareto constraints, replay matching, controls and navigation");
