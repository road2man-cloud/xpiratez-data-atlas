import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {addSource,applyCorpse,step,patchCore} from './knight-gnome-recovery-v1.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-knight-fast-a70-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'c7bc50382e70a7bfc92b4482541fd55a05347edcc1375b667172f3da83177e4f');
for(const n of ['forward-main-knight-gnome-v1-pending.json','forward-main-knight-gnome-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
globalThis.__xpzGnomeApply=applyCorpse;globalThis.__xpzGnomePatch=patchCore;globalThis.__xpzGnomeAdd=addSource;globalThis.__xpzGnomeStep=step;
globalThis.__gnomeTransform=function(t){
 function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("globalThis.__xpzA70CorePatch(local('forward-core-v5.js'))","globalThis.__xpzGnomePatch(globalThis.__xpzA70CorePatch(local('forward-core-v5.js')))");
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevA70.route]});",String.raw`
const prevFastBytes=local('forward-main-knight-fast-a70-v1-result.json'),prevFast=JSON.parse(prevFastBytes);
assert.equal(sha(prevFastBytes),'e671ae67f5281b1b2cb54850bdfc0ce887b87ed446493760552ca44dd2d1c46b');assert(prevFast.independentReplay);
pSpawn=globalThis.__xpzGnomeAdd(pSpawn);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevFast.route]});
`);
 edit("assert.equal(q.actionCount(),3337);assert.equal(q.current().researched.size,2365);assert.equal(digest(q.current()),prevA70.summary.finalWorldDigest);","assert.equal(q.actionCount(),3339);assert.equal(q.current().researched.size,2366);assert.equal(digest(q.current()),prevFast.summary.finalWorldDigest);");
 const start=t.indexOf("const k60='STR_DOCTOR_X_KNIGHT_60'"),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
freshProof.knightGnome=pSpawn.gnomeKnightProof;
const a70='STR_DOCTOR_X_A70',corp='STR_CORPSE_DOCTOR_X_KNIGHT_GEO',k50='STR_DOCTOR_X_KNIGHT_50',k60='STR_DOCTOR_X_KNIGHT_60',ka='STR_ARMOR_DOCTOR_X_KNIGHT',urn='STR_JADE_URN',ess='STR_VAMPIRE_ESSENCE',bait='STR_MISSION_DEMON_BAIT',pre=bait+'_PREQ';
const statusK=()=>[a70,corp,k50,k60,ka,urn,ess,'STR_GNOME_TECH',pre,bait,'STR_DEMON_BAIT_TRAP_DONE'].map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}));
console.log('GNOME BEFORE '+JSON.stringify(statusK()));
if(!active(q.current(),pre)&&active(q.current(),'STR_GNOME_TECH')&&active(q.current(),'STR_OTHER_DIMENSIONS'))apply({type:'eventResearch',research:pre,event:'STR_LOC_DEMON_BAIT',script:'STR_LOC_DEMON_BAIT',assumeOutcome:true},'demon-bait-event');
if(active(q.current(),pre)&&!active(q.current(),bait))apply({type:'research',id:bait},'demon-bait-study');
if(!active(q.current(),bait)&&!active(q.current(),'STR_GNOME_TECH')){plan('STR_GNOME_TECH');if(active(q.current(),'STR_GNOME_TECH')&&!active(q.current(),pre)){apply({type:'eventResearch',research:pre,event:'STR_LOC_DEMON_BAIT',script:'STR_LOC_DEMON_BAIT',assumeOutcome:true},'demon-bait-event');if(active(q.current(),pre))apply({type:'research',id:bait},'demon-bait-study');}}
if(active(q.current(),bait)&&stock(a70)===1&&!stock(corp)){
 const rr=globalThis.__xpzGnomeStep(q.current().month);
 if(apply(rr,'gnome-knight-corpse')){assert.equal(stock(a70),0);assert.equal(stock(corp),1);assert(!q.append(rr).ok);}
}
if(stock(corp)&&!active(q.current(),corp))apply({type:'research',id:corp},'knight-corpse-study');
if(stock(corp)&&active(q.current(),corp)){
 console.log('REVIVE STOCK '+JSON.stringify({urn:stock(urn),ess:stock(ess),recipes:pSpawn.itemSupply[k50]?.manufacture,urnRandom:pSpawn.itemSupply[urn]?.randomManufacture}));
 const recipes=pSpawn.itemSupply[urn]?.randomManufacture??[];
 const r=recipes.find(x=>x.id==='STR_LOOTBOX_ARCANE_EX');
 if(r&&stock(urn)<12&&(r.requires??[]).every(id=>active(q.current(),id))&&(r.requiresBaseFunc??[]).every(id=>q.current().baseFunctions.has(id))&&Object.entries(r.requiredItems??{}).every(([id,n])=>stock(id)>=n))apply({type:'manufacture',item:urn,recipe:r.id,count:1,assumeOutcome:true},'urn-extract');
 if(stock(urn)>=12&&stock(ess)>=1&&q.current().baseFunctions.has('PSION')){if(apply({type:'manufacture',item:k50,recipe:k50+'_REVIVE',count:1},'knight50-revive'))apply({type:'research',id:k50},'knight50-study');}
}
if(active(q.current(),k50)){plan(ka);if(stock(ka)&&stock(k50)&&!stock(k60))apply({type:'manufacture',item:k60,recipe:k60,count:1},'knight60-upgrade');if(stock(k60)&&!active(q.current(),k60))apply({type:'research',id:k60},'knight60-study');}
console.log('GNOME AFTER '+JSON.stringify(statusK()));
`+t.slice(end);
 edit('priorActions:3337,priorResearch:2365','priorActions:3339,priorResearch:2366');
 edit('priorSha:sha(prevA70Bytes),scope:digest({prior:prevA70.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevFastBytes),scope:digest({prior:prevFast.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3337)','newSuffix:route.slice(3339)');
 return t.replaceAll('forward-main-knight-fast-a70-v1-pending.json','forward-main-knight-gnome-v1-pending.json').replaceAll("new URL('forward-main-knight-fast-a70-v1-result.json'","new URL('forward-main-knight-gnome-v1-result.json'").replace('XPZ_A_MAIN_KNIGHT_FAST_A70_V1','XPZ_A_MAIN_KNIGHT_GNOME_V1');
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-knight-fast-a70-v1-pending.json','forward-main-knight-fast-a70-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');const anchor="return t.replaceAll('forward-main-a70-rescue-v1-pending.json'";assert.equal(s.split(anchor).length,2);s=s.replace(anchor,"return globalThis.__gnomeTransform(t.replaceAll('forward-main-a70-rescue-v1-pending.json'").replace("'XPZ_A_MAIN_KNIGHT_FAST_A70_V1');","'XPZ_A_MAIN_KNIGHT_FAST_A70_V1'));");return {...r,source:s};}});
await import(prior.href);
