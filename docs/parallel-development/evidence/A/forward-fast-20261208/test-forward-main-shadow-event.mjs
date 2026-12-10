import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const prior=new URL('test-forward-main-ang010-receipt.mjs',import.meta.url);
assert.equal(createHash('sha256').update(readFileSync(prior)).digest('hex'),'4bb85174ac1aa15844bbb7d0f1f756332fc03658e609d4b03df68b7971be7bf1');
let patched=0;
registerHooks({load(url,ctx,next){
 const r=next(url,ctx);if(!url.startsWith('data:text/javascript;base64,'))return r;
 let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');
 if(!s.includes('let spawnSource;const modes=')||!s.includes("const reward=q.itemRewards().find(x=>x.sourceType==='research'&&x.source===advice"))return r;
 assert.equal(++patched,1);
 const a=s.indexOf("const reward=q.itemRewards().find(x=>x.sourceType==='research'&&x.source===advice"),z=s.indexOf("if(!active(q.current(),witch)){",a);assert(a>0&&z>a);
 s=s.slice(0,a)+String.raw`
const angDoneBytes=local('forward-main-ang010-receipt-result.json'),angDone=JSON.parse(angDoneBytes);
assert.equal(sha(angDoneBytes),'f18430411693c15ab8238f98b0bdfe369a6c642a462530b51cb0677bfb1b4434');assert(angDone.independentReplay);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...angDone.route]});assert.equal(q.actionCount(),3278);assert.equal(q.current().researched.size,2316);assert.equal(digest(q.current()),angDone.summary.finalWorldDigest);
const latestWorld=q.current();protectedIds.splice(0,protectedIds.length,...[...latestWorld.researched].filter(id=>active(latestWorld,id)));
assert(active(latestWorld,'STR_ANG_010'));
const corpse='STR_CYBERDISC_CORPSE',ev='STR_AXCRAZY_VIOLENT_SPREE',es='STR_AXCRAZY_1',shadow='STR_SHADOWREALM';
const rawEv=topBlocks(eventLines,'name',ev)[0],rawEs=topBlocks(eventLines,'type',es)[0];
assert(rawEv.lines.some(x=>x.includes('randomItemList:')&&x.includes(corpse)));assert(rawEs.lines.includes('    executionOdds: 23')&&rawEs.lines.includes('        '+ev+': 100'));
assert.deepEqual(rawEs.lines.filter(x=>/^       STR_.*: (true|false)$/.test(x)),['       STR_CAPTAIN_JACKSORE: true','       STR_CAPTAIN_YESRED_NOGREEN: true']);
freshProof.shadowEvent={event:rawEv,script:rawEs,rule:rawBlock(shadow),autopsy:rawBlock(corpse),policy:'Independent alternative to parallel lootbox work; exact random reward receipt and explicit conditional event, no stock injection'};
const targets=['STR_GNOMEDISC','STR_GRAVITY_PHYSICS','STR_ATOM_POWER',shadow,'STR_GDX_113','STR_GDX_114','STR_GDX_115'];
const missing=id=>(pSpawn.researchRules[id]?.dependencies??[]).filter(k=>!active(q.current(),k));
console.log('SHADOW BEFORE '+JSON.stringify(targets.map(id=>({id,active:active(q.current(),id),missing:missing(id)}))));
if(!active(q.current(),corpse)){
 if(!stock(corpse)){
  assert(active(q.current(),'STR_CAPTAIN_JACKSORE')&&active(q.current(),'STR_CAPTAIN_YESRED_NOGREEN'));
  const m=q.current().month+1;assert(apply({type:'advanceMonth',month:m},'event-month'));
  const idx=q.actionCount();
  if(apply({type:'eventItem',event:ev,script:es,assumeOutcome:true},'corpse-event')){
   const receipt=q.itemRewards(corpse).find(x=>x.sourceIndex===idx&&x.source===ev&&x.items[corpse]===1);
   console.log('CORPSE RECEIPT '+JSON.stringify(receipt));
   if(receipt){assert(apply(receipt.step,'corpse-receipt'));assert.equal(stock(corpse),1);}
  }
 }
 if(stock(corpse))apply({type:'research',id:corpse},'corpse-autopsy');
}
for(const id of targets.slice(0,4))plan(id);
for(const id of ['STR_GDX_113','STR_GDX_114']){
 if(active(q.current(),id))continue;
 const script=topBlocks(eventLines,'type',id)[0],event=topBlocks(eventLines,'name',id)[0];
 assert(event.lines.includes('    researchList: ['+id+']')&&script.lines.includes('    executionOdds: 100'));
 const pos=script.lines.filter(x=>/^       STR_.*: true$/.test(x)).map(x=>x.trim().split(':')[0]);
 console.log('GDX GATES '+JSON.stringify({id,pos:pos.map(k=>[k,active(q.current(),k),stock(k)])}));
 if(pos.filter(k=>k!=='STR_DOCTOR_X_A60').every(k=>active(q.current(),k))&&stock('STR_DOCTOR_X_A60'))apply({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true},'event:'+id);
}
if(active(q.current(),'STR_GDX_114')&&!active(q.current(),'STR_GDX_115')){
 const n=q.actionCount(),h=digest(q.current()),r=q.append({type:'repeatResearch',id:'STR_DOCTOR_X_A60',assumeAvailability:true});let ok=false;
 if(r.ok&&q.current().pendingFree?.choices.includes('STR_GDX_115')){const t=q.current().pendingFree;const f=q.append({type:'freeResearch',source:t.source,research:'STR_GDX_115',assumeOutcome:t.choices.length>1});ok=f.ok&&active(q.current(),'STR_GDX_115')&&safe(q.current());}
 if(!ok){while(q.actionCount()>n)q.undo();assert.equal(digest(q.current()),h);}probes.push({tag:'protected-GDX115',ok,added:q.actionCount()-n});
}
assert([...latestWorld.researched].filter(id=>active(latestWorld,id)).every(id=>active(q.current(),id)));assert(latestWorld.mapClaimKeys.every(k=>q.current().mapClaimKeys.includes(k)));
console.log('SHADOW AFTER '+JSON.stringify([corpse,...targets].map(id=>({id,active:active(q.current(),id),missing:missing(id)}))));
`+s.slice(z);
 function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 edit("priorActions:3275,priorResearch:2314","priorActions:3278,priorResearch:2316");
 edit("added:[...final.researched].filter(id=>!initial.researched.has(id)).sort()","added:[...final.researched].filter(id=>!latestWorld.researched.has(id)).sort()");
 edit("priorSha:sha(redeemedBytes),scope:digest({prior:redeemed.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(angDoneBytes),scope:digest({prior:angDone.scope,projection:scope(pSpawn),freshProof})");
 edit("newSuffix:route.slice(3275)","newSuffix:route.slice(3278)");
 s=s.replaceAll('XPZ_A_MAIN_ANG010_RECEIPT_V1','XPZ_A_MAIN_SHADOW_EVENT_V1').replaceAll('forward-main-ang010-receipt-pending.json','forward-main-shadow-event-pending.json').replaceAll('forward-main-ang010-receipt-result.json','forward-main-shadow-event-result.json');
 s=s.replace("local('forward-main-shadow-event-result.json')","local('forward-main-ang010-receipt-result.json')");
 return {...r,source:s};
}});
await import(prior.href);assert.equal(patched,1);
