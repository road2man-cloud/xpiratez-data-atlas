import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-plasma-lookup-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'007794705e7af50c7f2e0f2db468d761a9493999cf940ea108869c172a13ef66');
assert.equal(sha(readFileSync(new URL('forward-main-plasma-lookup-v1-result.json',import.meta.url))),'91dd87e6b34f2416bc8c558971f19dd3ab922c213f3c7d302d1ef10c7478d6d0');
for(const n of ['forward-main-gdx-ritual-v1-pending.json','forward-main-gdx-ritual-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__gdxRitualTransform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevAuto.route]});",String.raw`
const prevPlasmaBytes=local('forward-main-plasma-lookup-v1-result.json'),prevPlasma=JSON.parse(prevPlasmaBytes);
assert.equal(sha(prevPlasmaBytes),'91dd87e6b34f2416bc8c558971f19dd3ab922c213f3c7d302d1ef10c7478d6d0');assert(prevPlasma.independentReplay);
assert.deepEqual(plasmaProof,prevPlasma.freshProof.plasmaLookup);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevPlasma.route]});
`);
 edit("assert.equal(q.actionCount(),3321);assert.equal(q.current().researched.size,2349);assert.equal(digest(q.current()),prevAuto.summary.finalWorldDigest);","assert.equal(q.actionCount(),3325);assert.equal(q.current().researched.size,2353);assert.equal(digest(q.current()),prevPlasma.summary.finalWorldDigest);");
 const start=t.indexOf("console.log('PLASMA BEFORE "),end=t.indexOf("console.log('CHAIN AFTER ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
{
const g113='STR_GDX_113',g114='STR_GDX_114',g115='STR_GDX_115',g117a='STR_GDX_117A',g117='STR_GDX_117',sorc='STR_CORPSE_DOCTOR_X_SORCERESS',wife='STR_DOCTOR_X_A60';
const gs=[{id:g113,gates:['STR_GDX_110','STR_GDX_150','STR_SHADOW_DESCENT',shadow,'STR_TANNHAUSER_GATES']},{id:g114,gates:['STR_ANG_010',g113]}];
const gp=gs.map(({id,gates})=>{const e=topBlocks(eventLines,'name',id)[0],s=topBlocks(eventLines,'type',id)[0];assert(e.lines.includes('    researchList: ['+id+']')&&s.lines.includes('        '+id+': 100')&&s.lines.includes('    executionOdds: 100')&&s.lines.includes('    firstMonth: 0')&&s.lines.includes('       '+wife+': true'));assert.deepEqual(s.lines.slice(s.lines.indexOf('    researchTriggers:')+1,s.lines.indexOf('    itemTriggers:')),gates.map(x=>'       '+x+': true').concat('       '+id+': false'));return {id,gates,event:e,script:s};});
const wr=rawBlock(wife),cr=rawBlock(sorc),mr=rawBlock(g115,true);assert.deepEqual(pSpawn.researchRules[wife].getOneFreeProtected[g114],[g115]);assert(wr.lines.includes('      '+g114+':')&&wr.lines.includes('        - '+g115)&&!pSpawn.researchRules[wife].destroyItem);
assert(mr.lines.includes('      - '+g117a)&&mr.lines.includes('      '+wife+': 1')&&mr.lines.includes('      '+sorc+': 1'));assert(cr.lines.includes('    spawnedItem: '+g117)&&cr.lines.includes('      - '+g117a)&&cr.lines.includes('      - '+g117));
freshProof.gdxRitual={events:gp,wife:wr,recipe:mr,corpse:cr,policy:'A60 retained through GDX115; only new ritual prerequisite GDX117A may close as explicitly defined; all prior active research protected. Conditional event outcomes, no actual rescue certification.'};
const state=()=>[wife,g113,g114,g115,g117a,sorc,g117,'STR_DOCTOR_X_A70','STR_VAMPIRE_ESSENCE'].map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:stock(id),missing:missing(id)}));
console.log('GDX BEFORE '+JSON.stringify(state()));
assert(active(q.current(),shadow)&&stock(wife)===1);
if(!active(q.current(),g113)||!active(q.current(),g114))assert(apply({type:'advanceMonth',month:q.current().month+1},'gdx-event-month'));
for(const x of gp){if(active(q.current(),x.id))continue;assert(x.gates.every(id=>active(q.current(),id))&&stock(wife)===1);assert(apply({type:'eventResearch',research:x.id,event:x.id,script:x.id,assumeOutcome:true},x.id));}
if(!active(q.current(),g115)){
 const n=q.actionCount(),h=digest(q.current()),r=q.append({type:'repeatResearch',id:wife,assumeAvailability:true});
 assert(r.ok,r.reason);const pending=q.current().pendingFree;assert(pending?.choices.includes(g115));const f=q.append({type:'freeResearch',source:pending.source,research:g115,assumeOutcome:pending.choices.length>1});
 assert(f.ok&&safe(q.current())&&active(q.current(),g115)&&stock(wife)===1);probes.push({tag:'protected:GDX115',ok:true,added:q.actionCount()-n});
}
plan(g117a);
if(active(q.current(),g117a)&&!stock(sorc)&&!active(q.current(),sorc)){
 const rec=(pSpawn.itemSupply[sorc]?.manufacture??[]).find(x=>x.id===g115);console.log('RITUAL RECIPE '+JSON.stringify(rec));
 if(rec&&stock(wife)&&q.current().baseFunctions.has('MED')&&q.current().baseFunctions.has('PSION')){assert(apply({type:'manufacture',item:sorc,recipe:g115,count:1},'sorceress-ritual'));assert.equal(stock(wife),0);assert.equal(stock(sorc),1);}
}
if(stock(sorc)&&!active(q.current(),sorc)){
 assert(!protectedIds.includes(g117a));if(apply({type:'research',id:sorc},'sorceress-study')){assert(q.current().disabled.has(g117a));assert.equal(stock(sorc),0);}
}
console.log('GDX AFTER '+JSON.stringify(state()));
if(active(q.current(),sorc)){
 const reward=q.itemRewards(g117).find(x=>x.sourceType==='research'&&x.source===sorc);
 console.log('GDX117 RECEIPT '+JSON.stringify(reward??null));
 if(reward&&!stock(g117)){assert(apply(reward.step,'gdx117-receipt'));assert.equal(stock(g117),1);const n=q.actionCount();assert(!q.append(reward.step).ok&&q.actionCount()===n);}
}
console.log('GDX FINAL '+JSON.stringify(state()));
}
`+t.slice(end);
 edit('priorActions:3321,priorResearch:2349','priorActions:3325,priorResearch:2353');
 edit('priorSha:sha(prevAutoBytes),scope:digest({prior:prevAuto.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevPlasmaBytes),scope:digest({prior:prevPlasma.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3321)','newSuffix:route.slice(3325)');
 t=t.replaceAll('forward-main-plasma-lookup-v1-pending.json','forward-main-gdx-ritual-v1-pending.json').replaceAll("new URL('forward-main-plasma-lookup-v1-result.json'","new URL('forward-main-gdx-ritual-v1-result.json'").replace('XPZ_A_MAIN_PLASMA_LOOKUP_V1','XPZ_A_MAIN_GDX_RITUAL_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-plasma-lookup-v1-pending.json','forward-main-plasma-lookup-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__gdxRitualTransform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
