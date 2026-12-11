import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-a70-rescue-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'bd97d0c21630955aaf511279ad9f9677dc43ee383a799d81c9487aa794bdee30');
for(const n of ['forward-main-knight-fast-a70-v1-pending.json','forward-main-knight-fast-a70-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__knightFastTransform=function(t){
 function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prev117.route]});",[
 "const prevA70Bytes=local('forward-main-a70-rescue-v1-result.json'),prevA70=JSON.parse(prevA70Bytes);",
 "assert.equal(sha(prevA70Bytes),'472df5c22c0e28eb97b1add9c71c43b07b6c81924c302439c4896e1d1f017ff8');assert(prevA70.independentReplay);",
 "let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevA70.route]});"].join('\n'));
 edit("assert.equal(q.actionCount(),3334);assert.equal(q.current().researched.size,2358);assert.equal(digest(q.current()),prev117.summary.finalWorldDigest);","assert.equal(q.actionCount(),3337);assert.equal(q.current().researched.size,2365);assert.equal(digest(q.current()),prevA70.summary.finalWorldDigest);");
 const start=t.indexOf("const a70='STR_DOCTOR_X_A70',tower="),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+[
 "freshProof.a70Rescue=prevA70.freshProof.a70Rescue;",
 "const k60='STR_DOCTOR_X_KNIGHT_60',k50='STR_DOCTOR_X_KNIGHT_50',ka='STR_ARMOR_DOCTOR_X_KNIGHT';",
 "const targetsFast=['STR_REALM_OF_WIZARDRY','STR_GDX_126',ka,k50,k60];",
 "for(const id of targetsFast){if(!active(q.current(),id))plan(id);}",
 "if(!stock(k60)&&stock(k50)&&stock(ka))apply({type:'manufacture',item:k60,recipe:k60,count:1},'knight60-upgrade');",
 "if(stock(k60)&&!active(q.current(),k60))apply({type:'research',id:k60},'knight60-study');",
 "console.log('KNIGHT FAST '+JSON.stringify(targetsFast.map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));",
 "freshProof.knightFast={policy:'Existing source-bound planner only; no forced materials or research',targets:targetsFast};"
 ].join('\n')+'\n'+t.slice(end);
 edit('priorActions:3334,priorResearch:2358','priorActions:3337,priorResearch:2365');
 edit('priorSha:sha(prev117Bytes),scope:digest({prior:prev117.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevA70Bytes),scope:digest({prior:prevA70.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3334)','newSuffix:route.slice(3337)');
 return t.replaceAll('forward-main-a70-rescue-v1-pending.json','forward-main-knight-fast-a70-v1-pending.json').replaceAll("new URL('forward-main-a70-rescue-v1-result.json'","new URL('forward-main-knight-fast-a70-v1-result.json'").replace('XPZ_A_MAIN_A70_RESCUE_V1','XPZ_A_MAIN_KNIGHT_FAST_A70_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-a70-rescue-v1-pending.json','forward-main-a70-rescue-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__knightFastTransform(t);\n')};}});
await import(prior.href);
