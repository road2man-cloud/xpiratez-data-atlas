import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-smuggler-ratman-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'97b94f91834c6724de13199d6fb594912abacd6dee4135e4526901a95a4c72ff');
assert.equal(sha(readFileSync(new URL('forward-main-smuggler-ratman-v1-result.json',import.meta.url))),'f4e799a6c68f2119aa9820cfff4a76ec33037422876d1f982b8738dd5d22d3a1');
for(const n of ['forward-main-smuggler-auto-v1-pending.json','forward-main-smuggler-auto-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__autoSmugglerTransform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevUp.route]});",String.raw`
const prevRatBytes=local('forward-main-smuggler-ratman-v1-result.json'),prevRat=JSON.parse(prevRatBytes);
assert.equal(sha(prevRatBytes),'f4e799a6c68f2119aa9820cfff4a76ec33037422876d1f982b8738dd5d22d3a1');assert(prevRat.independentReplay);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevRat.route]});
`);
 edit("assert.equal(q.actionCount(),3302);assert.equal(q.current().researched.size,2332);assert.equal(digest(q.current()),prevUp.summary.finalWorldDigest);","assert.equal(q.actionCount(),3315);assert.equal(q.current().researched.size,2342);assert.equal(digest(q.current()),prevRat.summary.finalWorldDigest);");
 const start=t.indexOf('console.log(\'RAT BEFORE '),end=t.indexOf("directClaim(comm,'specialTileRecovery');",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
const doc='STR_TEC_006',neg='STR_SMUGGLER_NEGOTIATOR';
assert.deepEqual(freshProof.ratman,prevRat.freshProof.ratman);
assert(active(q.current(),'STR_TEC_005')&&active(q.current(),'STR_TEC_053')&&active(q.current(),procurement)&&stock(doc)===1);
const docRule=rawBlock(doc);assert(docRule.lines.includes('    needItem: true')&&!docRule.lines.some(x=>/^    (cost|dependencies|requires|destroyItem):/.test(x)));
assert.equal(pSpawn.researchRules[doc].cost,0);
freshProof.autoDocument={raw:docRule,engineRef:'f0134ef8065799c7723953d64b565f7832bfd782',policy:'New real research completion queues eligible cost-zero projects; no manual zero-cost grant or observed lab flag'};
if(!active(q.current(),doc)){
 plan(doc);
 if(!active(q.current(),doc)){
  const w=q.current();
  const choices=Object.entries(pSpawn.researchRules).filter(([id,r])=>!active(w,id)&&!w.disabled.has(id)&&Number(r.cost)>0&&!r.needItem&&!r.destroyItem&&!r.repeatable&&!(r.requires??[]).length&&!(r.requiresBaseFunc??[]).length&&!(r.disables??[]).length&&!(r.reenables??[]).length&&!(r.getOneFree??[]).length&&!Object.keys(r.getOneFreeProtected??{}).length&&(r.dependencies??[]).every(k=>active(w,k))).sort((a,b)=>a[1].cost-b[1].cost||a[0].localeCompare(b[0]));
  console.log('AUTO TRIGGERS '+JSON.stringify(choices.slice(0,12).map(([id,r])=>({id,cost:r.cost}))));
  for(const [id] of choices.slice(0,8)){
   const n=q.actionCount(),h=digest(q.current());
   if(apply({type:'research',id},'auto-trigger:'+id)&&active(q.current(),doc)){freshProof.autoDocument.trigger=id;break;}
   while(q.actionCount()>n)q.undo();assert.equal(digest(q.current()),h);
  }
 }
}
console.log('AUTO DOC '+JSON.stringify({active:active(q.current(),doc),stock:stock(doc),actions:q.actionCount()}));
`+t.slice(end);
 edit('priorActions:3302,priorResearch:2332','priorActions:3315,priorResearch:2342');
 edit('priorSha:sha(prevUpBytes),scope:digest({prior:prevUp.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevRatBytes),scope:digest({prior:prevRat.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3302)','newSuffix:route.slice(3315)');
 t=t.replaceAll('forward-main-smuggler-ratman-v1-pending.json','forward-main-smuggler-auto-v1-pending.json').replaceAll("new URL('forward-main-smuggler-ratman-v1-result.json'","new URL('forward-main-smuggler-auto-v1-result.json'").replace('XPZ_A_MAIN_SMUGGLER_RATMAN_V1','XPZ_A_MAIN_SMUGGLER_AUTO_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-smuggler-ratman-v1-pending.json','forward-main-smuggler-ratman-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__autoSmugglerTransform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
