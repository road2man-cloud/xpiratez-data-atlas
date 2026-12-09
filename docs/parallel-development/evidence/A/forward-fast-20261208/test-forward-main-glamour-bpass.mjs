import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {runInNewContext} from 'node:vm';
import {inflateRawSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
const base='ba7b60805fe0bb059717d239ad7507fd4175cd45',repo='D:/workspace/xpz-c-repro-67f89425.git';
const repoName='road2man-cloud/xpiratez-data-atlas',root='file:///xpz-a-forward-v2-virtual/';
const local=(name)=>readFileSync(new URL(name,import.meta.url));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const opts={maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','pipe']};
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],opts);
const gh=(path)=>execFileSync('gh',['api',path],opts);
const cache=new Map(),pins=new Map(),overrides=new Map();
function bytes(p){
 if(!cache.has(p)){
  const h=git(repo,'rev-parse',base+':'+p).toString().trim();assert.match(h,/^[a-f0-9]{40}$/);
  let b;for(const dir of [repo,'D:/xpiratez-data-atlas']){try{b=git(dir,'cat-file','blob',h);break}catch{}}
  if(!b){const r=JSON.parse(gh('repos/'+repoName+'/git/blobs/'+h));assert.equal(r.sha,h);b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
  assert.equal(hash(b),h,p);cache.set(p,b);pins.set(p,h);
 }
 return cache.get(p);
}
function effective(p){return overrides.get(p)||bytes(p)}
function artifact(id,expectedZip,expectedJson){
 const zip=gh('repos/'+repoName+'/actions/artifacts/'+id+'/zip');assert.equal(sha(zip),expectedZip);
 let e=-1;for(let i=zip.length-22;i>=Math.max(0,zip.length-65557);i--)if(zip.readUInt32LE(i)===0x06054b50&&i+22+zip.readUInt16LE(i+20)===zip.length){e=i;break}
 assert(e>=0);let p=zip.readUInt32LE(e+16),found=[];
 for(let i=0;i<zip.readUInt16LE(e+10);i++){
  assert.equal(zip.readUInt32LE(p),0x02014b50);
  const method=zip.readUInt16LE(p+10),compressed=zip.readUInt32LE(p+20),plain=zip.readUInt32LE(p+24),nl=zip.readUInt16LE(p+28),xl=zip.readUInt16LE(p+30),cl=zip.readUInt16LE(p+32),off=zip.readUInt32LE(p+42),name=zip.toString('utf8',p+46,p+46+nl);p+=46+nl+xl+cl;
  if(!name.endsWith('.json'))continue;
  assert.equal(zip.readUInt32LE(off),0x04034b50);const start=off+30+zip.readUInt16LE(off+26)+zip.readUInt16LE(off+28),chunk=zip.subarray(start,start+compressed);
  const b=method===0?chunk:inflateRawSync(chunk,{maxOutputLength:64*1024*1024});assert.equal(b.length,plain);assert.equal(sha(b),expectedJson);found.push(JSON.parse(b));
 }
 assert.equal(found.length,1);return found[0];
}
const corePath='public/research-v2/forward/forward-core.js',frontierPath='public/research-v2/forward/incremental-lab-frontier.mjs';
const modes=['old','new','actual'];
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},load(url,c,next){if(!url.startsWith(root))return next(url,c);const [mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-a-forward-v2-virtual/'.length)).split('/');assert(modes.includes(mode));const p=parts.join('/');return {format:'module',source:mode!=='old'&&p===corePath?local('forward-core-v3.js'):mode!=='old'&&p===frontierPath?local('incremental-lab-frontier-v3.mjs'):effective(p),shortCircuit:true}}});

// Reconstruct the previously verified hardened engine in memory, without
// modifying C's repository or the existing A checkout.
const bReport=JSON.parse(gh('repos/'+repoName+'/git/blobs/7b6de4c255e9fb712990fb8ffc92467cb2b8fb12'));
const reportBytes=Buffer.from(bReport.content,'base64');assert.equal(hash(reportBytes),'7b6de4c255e9fb712990fb8ffc92467cb2b8fb12');
assert.equal(sha(reportBytes),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');
const reportName='b-report.json';
const fs={readFileSync:p=>p===reportName?reportBytes:effective(p),writeFileSync:(p,b)=>overrides.set(p,Buffer.from(b))};
for(const p of ['tools/apply-test-XPZ-A-0003-residence-shared-patch.mjs','tools/apply-test-XPZ-A-0003-residence-hardened-patch.mjs']){
 const code=bytes(p).toString('utf8').replace(/^import .*;$/gm,'');
 runInNewContext(code,{fs,assert,createHash,Buffer,process:{argv:['node',p,reportName]},console},{filename:p});
}
for(const [p,h] of [['public/soldiers/modern/origin-witness.js','3236dac8e093d8e27f8e482c24dc6f77b5bb888c'],['public/soldiers/modern/specimen-supply.js','818530649330018a2731985ab25ea6b33bff9077'],['public/soldiers/modern/campaign-proof.js','dd18606f2102e564cfbafb52052210cdafbded6c']])assert.equal(hash(effective(p)),h);
const a=artifact(16080087626,'3bd09e8856ef3e4e158a2ac19d878d60e47db69f2fd52b937641c92ea346e0b3','93318a5d1131850a427549bf055f90b0af546885631cb92eceb99fbec40b9ca3');
assert(a.ok&&a.after.actions===2146&&a.after.research===1429&&!a.actualGameCertified);
console.log('ARTIFACT verified '+a.schema+' '+a.after.actions);
const page=new URL('actual/public/soldiers/modern/',root),missing=[];
globalThis.fetch=async input=>{
 const u=new URL(input instanceof Request?input.url:String(input),page);
 assert(u.href.startsWith(root+'actual/public/'),u.href);
 const p=decodeURIComponent(u.pathname.slice('/xpz-a-forward-v2-virtual/actual/'.length));
 try{return new Response(bytes(p),{status:200})}catch(e){missing.push(p);return new Response(null,{status:404})}
};
const old=await import(root+'old/'+corePath),fast=await import(root+'actual/'+corePath);
const {loadRuntime}=await import(root+'actual/public/db-runtime.js');
const {loadOriginRows}=await import(root+'actual/public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await import(root+'actual/public/branch-soldier-catalog.js');
const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await(await fetch('../../data/soldier-source-catalog.json')).json();
const archive=await loadOriginRows(modern,catalog);assert(modern.originRows?.length,archive.errors.join('; '));
const registry=await loadBranchSoldierResults();assert.equal(modern.meta.source.metadataSha256,registry.sourceMetadataSha256);
const data={...fast.prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
const projected={...data,itemSupply:{...data.itemSupply}};
for(const p of a.projection){
 const copy=structuredClone(data.itemSupply[p.id]);projected.itemSupply[p.id]=copy;
 const src=copy.mapLoot.sources.filter(x=>x.terrain===p.terrain&&x.block===p.block&&x.placement==='fixedOnBlock');assert.equal(src.length,1);assert.equal(src[0].count,p.count);
 const paths=src[0].missionPaths.filter(x=>x.script===p.script&&x.deployment===p.deployment);assert.equal(paths.length,1);assert.deepEqual(paths[0].monthWeights,p.before);paths[0].monthWeights=p.after;
}
const book='STR_BOOK_OF_SORCERY',house='STR_LOC_GDX_HOUSE_DONE',stage='STR_LOC_GDX_HOUSE',b=a.residenceProjection;
const residence={...projected,missionResearchSources:{...projected.missionResearchSources,[house]:projected.missionResearchSources[house].map(x=>x.deployment===stage?{...x,scripts:[b.mission],startingCondition:'STR_STARCON_NOLANDTANKS'}:x)},itemSupply:{...projected.itemSupply,[book]:{...(projected.itemSupply[book]??{}),exists:true,mapLoot:{sourceCount:1,sources:[b.map],possiblyTruncated:false}}},b35Residence:b.bounty};
const {residenceProjectionVerified}=await import(root+'actual/public/soldiers/modern/specimen-supply.js');
assert(residenceProjectionVerified(residence));assert.deepEqual(missing,[]);


const s=fast.restoreForwardSession(residence,a.route),rules=residence.researchRules,index=fast.makeForwardIndex(residence);
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const digest=w=>sha(JSON.stringify(stable(w)));
const start=s.current();assert.equal(digest(start),a.worldDigest);assert.equal(start.researched.size,1429);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const beforeGoals=goals.filter(id=>active(start,id)),baseCount=s.actionCount(),baseClaims=[...start.mapClaimKeys],rootActive=[...start.researched].filter(id=>active(start,id));
const readyRoot=fast.forwardLabCandidates(index,start).filter(fast.directlyReady);
assert.equal(readyRoot.length,128);






const priorBytes=local('forward-raw-tec-zan-result.json');assert.equal(sha(priorBytes),'40314f5a62e9888a5ee0e5b92a13065f981207b8683cde82fb2b0d9bcd52a1a5');
const prior=JSON.parse(priorBytes),scope=d=>digest({metadata:d.meta.source,sourceIds:d.sourceItemIds,researchRules:d.researchRules,itemSupply:d.itemSupply,eventResearchSources:d.eventResearchSources,missionResearchSources:d.missionResearchSources,bounty:d.b35Residence,careerReplayPolicies:d.careerReplayPolicies});
assert.equal(scope(residence),prior.identity.priorScope);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
for(const [p,h] of Object.entries(prior.sourceBlobs))assert.equal(hash(bytes(p)),h,p);
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
for(const [file,h] of Object.entries(prior.rawPins))assert.equal(sha(readFileSync(rawRoot+'/'+file)),h);
const recovery={...residence,itemSupply:{...residence.itemSupply}};
for(const p of prior.projections)recovery.itemSupply[p.id]={...(residence.itemSupply[p.id]??{}),exists:true,mapLoot:{sourceCount:1,sources:[p.source],possiblyTruncated:false}};
assert.equal(scope(recovery),prior.identity.newScope);









{
const pb=local('forward-main-wiz-contact-result.json');assert.equal(sha(pb),'9e5fed5b79dd5decc44cdf134d55a2f7c1f9bd76a5b3b38419adf56d21f39c5f');const prev=JSON.parse(pb);
const dino='STR_BOUNTY_HUNTING_PRIZE_DINOSAUR',dRaw=readFileSync(rawRoot+'/Piratez.rul'),dLines=dRaw.toString('utf8').split(/\r?\n/),dAt=dLines.lastIndexOf('  - name: '+dino),dEnd=dLines.findIndex((x,i)=>i>dAt&&/^  - |^[A-Za-z]/.test(x)),dBlock=dLines.slice(dAt,dEnd);
assert.deepEqual(dBlock,['  - name: '+dino,'    category: STR_TROPHIES','    requires:','      - '+dino+'_PREQ','    space: 0','    time: 5','    cost: 0','    requiredItems:','      STR_TROPHY_CREDIT_JACK: 800','    refund: true']);
assert(recovery.sourceItemIds.has(dino)&&!recovery.itemSupply[dino]);assert(!Object.values(recovery.itemSupply).some(x=>(x.manufacture||[]).some(r=>r.id===dino)));
const dinoProof={line:dAt+1,rawSha:sha(dRaw),recipe:{id:dino,requires:[dino+'_PREQ'],requiredItems:{STR_TROPHY_CREDIT_JACK:800},requiresBaseFunc:[],cost:0,quantity:1,implicit:true}};
const projectedDino={...recovery,itemSupply:{...recovery.itemSupply,[dino]:{exists:true,manufacture:[dinoProof.recipe]}}};


assert.deepEqual(dinoProof,prev.dinoProof);assert.equal(scope(projectedDino),prev.scope);
const prefix=[...a.route.steps,...prev.route],q=fast.restoreForwardSession(projectedDino,{...a.route,steps:prefix});assert.equal(q.actionCount(),3056);assert.equal(q.current().researched.size,2209);assert.equal(digest(q.current()),prev.summary.finalWorldDigest);
const initial=q.current(),protectedIds=[...initial.researched].filter(id=>active(initial,id)),logs=[],stock=id=>q.current().items[id]||0;
const G='STR_GLAMOUR',Z='STR_TROPHY_CREDIT_GOBLIN_ZAXX',M='STR_TROPHY_CREDIT_MUTANT_ALLIANCE',H='STR_BOUNTY_HUNTING_PRIZE_HAND_MORTAR',C='STR_BOUNTY_HUNTING_PRIZE_CITY_PASS',B='STR_BOUNTY_HUNTING_B_PASS';
const raw=readFileSync(rawRoot+'/Piratez.rul'),rr=raw.toString('utf8').split(/\r?\n/),fr=readFileSync(rawRoot+'/Piratez_Factions.rul'),ff=fr.toString('utf8').split(/\r?\n/);
function block(lines,tag,id,last=false){let key='  - '+tag+': '+id,i=last?lines.lastIndexOf(key):lines.indexOf(key),j=lines.findIndex((x,k)=>k>i&&/^  - |^[A-Za-z]/.test(x));assert(i>=0&&j>i,id);return {line:i+1,lines:lines.slice(i,j)};}
const closures=[H,C,B].map(id=>{let b=block(rr,'name',id),i=b.lines.indexOf('    disables:'),ids=b.lines.slice(i+1).filter(x=>/^      - /.test(x)).map(x=>x.trim().slice(2));assert.deepEqual(ids,rules[id].disables);return {id,ids,...b};});
const safe=w=>!w.pendingFree&&protectedIds.every(id=>active(w,id)||w.disabled.has(id)&&closures.some(c=>c.ids.includes(id)&&active(w,c.id)))&&initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k));
function attempt(step,tag,want){const mark=q.actionCount(),h=digest(q.current()),r=q.append(step);let ok=r.ok,reason=r.reason??null;if(ok&&q.current().pendingFree){const t=q.current().pendingFree;ok=false;for(const id of t.choices.filter(x=>!q.current().disabled.has(x))){const n=q.actionCount(),fr=q.append({type:'freeResearch',source:t.source,research:id,assumeOutcome:t.choices.length>1});if(fr.ok&&safe(q.current())){ok=true;break;}while(q.actionCount()>n)q.undo();}if(!ok)reason='free token unresolved';}if(ok&&!safe(q.current())){ok=false;reason='unexpected active loss';}if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}logs.push({tag,step,ok,reason,added:q.actionCount()-mark});if(want!==undefined)assert.equal(ok,want,tag+': '+reason);return ok;}
const cp=await import(root+'actual/public/soldiers/modern/campaign-proof.js');
const opts=[['STR_SECTOID_EXPLORER','STR_SECTOID_EXPLORER_SALVAGE',300000,2,'STR_BOUNTY_HUNTING_PRIZE_SAYA'],['STR_GUILD_ATTENDANT','STR_GUILD_ATTENDANT_SALVAGE',300000,2,'STR_BOUNTY_HUNTING_PRIZE_SAYA'],['STR_GUILD_PILOT','STR_GUILD_PILOT_SALVAGE',300000,2,'STR_BOUNTY_HUNTING_PRIZE_SAYA'],['STR_RAIDER_BOSS','STR_RAIDER_BOSS_SALVAGE',1000000,6,'STR_CONTACT_MERCENARIES'],['STR_HUMAN_NOBLEWOMAN','STR_HUMAN_NOBLEWOMAN_WORKERY',1600000,10,'STR_BOUNTY_HUNTING_PRIZE_SAYA']];
const options=opts.map(([id,recipe,price,qty,req])=>{const buy=block(ff,'type',id),man=block(rr,'name',recipe),r=projectedDino.itemSupply[G].manufacture.find(x=>x.id===recipe),s=projectedDino.itemSupply[id];assert(buy.lines.includes('    costBuy: '+price)&&buy.lines.includes('      - '+req)&&!buy.lines.some(x=>/monthlyBuyLimit|requiresBuyBaseFunc|requiresBuyCountry/.test(x)));assert.equal(s.buyCost,price);assert(man.lines.includes('      '+id+': 1')&&man.lines.includes('      STR_GLAMOUR: '+qty));const i=man.lines.indexOf('    producedItems:'),outputs=Object.fromEntries(man.lines.slice(i+1).filter(x=>/^      STR_\w+: \d+$/.test(x)).map(x=>{const [k,v]=x.trim().split(': ');return [k,Number(v)];}));const indexed=cp.indexedFixedProduction(projectedDino,recipe);return {id,recipe,price,qty,req,buy,man,outputs,indexed,exact:digest(outputs)===digest(indexed),eligible:active(initial,req)&&r.requires.every(k=>active(initial,k))&&r.requiresBaseFunc.every(k=>initial.baseFunctions.has(k)),time:Number(man.lines.find(x=>/^    time: /.test(x)).trim().split(': ')[1])};});
console.log('OPTIONS '+JSON.stringify(options.map(({id,eligible,exact,outputs,indexed})=>({id,eligible,exact,outputs,indexed}))));
const before={glamour:stock(G),goblin:stock(Z),alliance:stock(M),funds:initial.funds,prereqs:[H,C,B].map(id=>({id,active:active(initial,id+'_PREQ'),missing:rules[id+'_PREQ'].dependencies.filter(k=>!active(initial,k)),indexed:!!projectedDino.itemSupply[id]}))};
console.log('BEFORE '+JSON.stringify(before));
const chosen=options.filter(x=>x.eligible&&x.exact).sort((a,b)=>a.price/a.qty-b.price/b.qty)[0];
let purchaseCount=0,manufactureHours=0,projectionAudit=[];
if(chosen){const {id,recipe,qty,price,outputs,time}=chosen;const buy=(count)=>({type:'purchaseSpecimen',item:id,count,assumeAvailability:true}),make=(count)=>({type:'manufacture',item:G,recipe,count});
const origStock=stock(id),f=q.current().funds;attempt(buy(1),'purchase-single',true);assert.equal(stock(id),origStock+1);assert.equal(q.current().funds,f-price);
const old=Object.fromEntries(Object.keys(outputs).map(k=>[k,stock(k)]));attempt(make(1),'salvage-single',true);assert.equal(stock(id),origStock);for(const [k,n] of Object.entries(outputs))assert.equal(stock(k),old[k]+n,k);
purchaseCount=1;manufactureHours=time;
const needZ=Math.ceil(Math.max(0,1000-stock(Z))/10),needM=Math.ceil(Math.max(0,1200-stock(M))/10),need=750+needZ+needM,remaining=Math.max(0,Math.ceil((need-stock(G))/qty));
console.log('PLAN '+JSON.stringify({needZ,needM,need,remaining,cost:remaining*price+(needZ+needM)*100000}));
if(q.current().funds>=remaining*price+(needZ+needM)*100000){let left=remaining;while(left>0){const n=Math.min(left,50),f=q.current().funds,before=stock(id),old=Object.fromEntries(Object.keys(outputs).map(k=>[k,stock(k)]));if(!attempt(buy(n),'purchase-batch:'+n))break;assert.equal(stock(id),before+n);assert.equal(q.current().funds,f-n*price);if(!attempt(make(n),'salvage-batch:'+n))break;assert.equal(stock(id),before);for(const [k,v] of Object.entries(outputs))assert.equal(stock(k),old[k]+v*n,k);purchaseCount+=n;manufactureHours+=time*n;left-=n;}
if(stock(G)>=need){for(const [item,recipe,count] of [[Z,'STR_BOUNTY_HUNTING_DONATION_GOBLIN_ZAXX',needZ],[M,'STR_BOUNTY_HUNTING_DONATION_MUTANT_ALLIANCE',needM]]){if(count)attempt({type:'manufacture',item,recipe,count},'donation:'+item,true);}
for(const [id,credit,cost] of [[H,Z,1000],[C,M,1200],[B,G,750]]){if(!active(q.current(),id+'_PREQ')){logs.push({tag:'preq:'+id,ok:false,reason:'precondition missing',missing:rules[id+'_PREQ'].dependencies.filter(k=>!active(q.current(),k))});continue;}if(!projectedDino.itemSupply[id]){logs.push({tag:'index:'+id,ok:false,reason:'missing itemSupply'});continue;}if(!attempt({type:'manufacture',item:id,recipe:id,count:1},'prize:'+id))continue;attempt({type:'research',id},'research:'+id);}
if(active(q.current(),B)&&!active(q.current(),'STR_WIZ_003'))attempt({type:'research',id:'STR_WIZ_003'},'wiz003');
}}}
const final=q.current(),route=q.exportRoute().steps;assert(safe(final));const verify=fast.restoreForwardSession(projectedDino,{...a.route,steps:route});assert.equal(digest(verify.current()),digest(final));
const summary={priorActions:3056,priorResearch:2209,actions:q.actionCount(),research:final.researched.size,added:[...final.researched].filter(id=>!initial.researched.has(id)).sort(),lost:protectedIds.filter(id=>!active(final,id)),goals:goals.filter(id=>active(final,id)),month:final.month,finalWorldDigest:digest(final),funds:final.funds,glamour:stock(G),goblin:stock(Z),alliance:stock(M),purchases:purchaseCount,manufactureHours,chosen:chosen?.id??null,passMissing:rules[B+'_PREQ'].dependencies.filter(k=>!active(final,k)),wizMissing:rules.STR_WIZ_003.dependencies.filter(k=>!active(final,k)),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={schema:'XPZ_A_MAIN_GLAMOUR_BPASS_V1',priorSha:sha(pb),scope:scope(projectedDino),dinoProof,rawSha:sha(raw),factionSha:sha(fr),options,closures,before,summary,logs,route:route.slice(a.route.steps.length),newSuffix:route.slice(3056),sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-main-glamour-bpass-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify({summary,logs}));
}
