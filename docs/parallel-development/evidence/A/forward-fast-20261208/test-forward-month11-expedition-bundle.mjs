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
  if(!b){console.log('REMOTE '+p+' '+h);const r=JSON.parse(gh('repos/'+repoName+'/git/blobs/'+h));assert.equal(r.sha,h);b=Buffer.from(r.content,'base64');assert.equal(b.length,r.size)}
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

const facilityPath='public/soldiers/modern/facility-capability.js';
const facilityOriginal=effective(facilityPath).toString('utf8');
const anchor='export function applyFacilityCapability(input,step,data){';
assert.equal(facilityOriginal.split(anchor).length,2);
const startingHandler=`
// Isolated test: observe an original pre-existing starting facility, not build it.
 if(step?.facilityEvidence?.mode==='starting-base-well-v1'){
  const fail=reason=>({ok:false,world:input,reason});
  const proof=data.startingWellEvidence;
  if(!proof||proof.facility!=='STR_WELL'||proof.sourceSha!==step.facilityEvidence.sourceSha||
     proof.sourceSha!=='__RAW_SHA__'||step.facilityEvidence.facility!=='STR_WELL'||
     step.assumption!==true||typeof step.reason!=='string'||!step.reason||
     !step.items||Object.keys(step.items).length||step.funds!==0||
     Object.hasOwn(step,'mapLootEvidence')||!Array.isArray(step.functions)||
     JSON.stringify(step.functions)!==JSON.stringify(['WELL','SHOP'])||
     JSON.stringify(proof.functions)!==JSON.stringify(['WELL','SHOP'])||
     !same(data.baseFacilityFunctions?.STR_WELL?.provides||[],proof.functions))
   return fail('starting facility evidence mismatch');
  if(input.pendingFree)return fail('pending free research');
  if(input.facilities?.has('STR_WELL')||proof.functions.every(k=>input.baseFunctions.has(k)))
   return fail('starting well already observed');
  const world=structuredClone(input);
  world.facilities.add('STR_WELL');for(const k of proof.functions)world.baseFunctions.add(k);
  return {ok:true,world,assumed:true,notes:['Original startingBase WELL observed, assumed retained; no construction or resource injection']};
 }
`;
const rawForPatch=readFileSync('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul');
const rawWellSha=sha(rawForPatch);
const effectiveFacility=Buffer.from(facilityOriginal.replace(anchor,anchor+startingHandler.replace('__RAW_SHA__',rawWellSha)));
overrides.set(facilityPath,effectiveFacility);
console.log('STAGE isolated facility evidence handler '+sha(effectiveFacility));


const originPath='public/soldiers/modern/origin-witness.js',originOriginal=effective(originPath).toString('utf8');
const invAnchor="if(step.type==='externalInputs'){";
assert.equal(originOriginal.split(invAnchor).length,2);
const inventoryHandler=`
      if(Object.hasOwn(step,'startingInventoryEvidence')){
        const p=data.startingJunkEvidence,e=step.startingInventoryEvidence;
        if(!p||e?.mode!=='starting-junk-v1'||e.sourceSha!==p.sourceSha||e.sourceSha!=='__SHA__'||
           p.item!=='STR_JUNK_PILE'||p.count!==16||step.assumption!==true||!step.reason||
           JSON.stringify(step.items)!==JSON.stringify({STR_JUNK_PILE:16})||
           !Array.isArray(step.functions)||step.functions.length||step.funds!==0||
           Object.hasOwn(step,'facilityEvidence')||Object.hasOwn(step,'mapLootEvidence'))
          throw Error('starting inventory evidence mismatch');
        if(world.pendingFree||world.startingJunkObserved||Number(world.items.STR_JUNK_PILE||0)!==0)
          throw Error('starting junk already observed or stock conflict');
        world.items.STR_JUNK_PILE=16;world.startingJunkObserved=true;
        return {ok:true,world,assumed:true,notes:['Original startingBase junk stock, assumed retained until first use; bounded one-time observation']};
      }
`;
const effectiveOrigin=Buffer.from(originOriginal.replace(invAnchor,invAnchor+inventoryHandler.replace('__SHA__',rawWellSha)));
overrides.set(originPath,effectiveOrigin);
const saleId='STR_LOOTBOX_MRSHAN',saleRaw=rawForPatch.toString('utf8').split(/\r?\n/),saleAt=saleRaw.indexOf('  - type: '+saleId),saleEnd=saleRaw.findIndex((line,i)=>i>saleAt&&/^  - |^[A-Za-z]/.test(line));assert(saleAt>=0&&saleEnd>saleAt);
const saleBlock=saleRaw.slice(saleAt,saleEnd);assert.deepEqual(saleBlock.filter(x=>/^    costSell: /.test(x)),['    costSell: 100000']);assert(!saleBlock.some(x=>/^    (requires|requiresSell|canSell|sellable):/.test(x)));
const saleProof={item:saleId,price:100000,sourceSha:rawWellSha,line:saleAt+1};
const saleHandler=`
      if(Object.hasOwn(step,'inventorySaleEvidence')){
        const e=step.inventorySaleEvidence,p=data.inventorySaleProof;
        if(!p||p.item!=='STR_LOOTBOX_MRSHAN'||p.price!==100000||p.sourceSha!=='__SHA__'||e?.mode!=='raw-cost-sell-v1'||e.item!==p.item||e.price!==p.price||e.sourceSha!==p.sourceSha||e.count!==1||step.assumption!==true||!step.reason||step.funds!==0||Object.keys(step.items||{}).length||!Array.isArray(step.functions)||step.functions.length||Object.hasOwn(step,'mapLootEvidence')||Object.hasOwn(step,'facilityEvidence')||Object.hasOwn(step,'startingInventoryEvidence'))throw Error('sale evidence mismatch');
        if(world.pendingFree||!Number.isSafeInteger(world.funds)||world.funds<0||!Number.isSafeInteger(world.items[p.item])||world.items[p.item]<1)throw Error('sale inventory/funds mismatch');
        world.items[p.item]-=1;world.funds+=p.price;
        return {ok:true,world,assumed:true,notes:['Conditional base-store sale at explicit original costSell; market UI/availability not certified']};
      }
`;
const saleEngine=Buffer.from(effectiveOrigin.toString('utf8').replace(invAnchor,invAnchor+saleHandler.replace('__SHA__',rawWellSha)));
overrides.set(originPath,saleEngine);
const bundleIds=['STR_EXPEDITION_DEBRIEF','STR_LOOTBOX_EXPEDITION_EX'];
function parseMap(text){const out={};if(!text.trim())return out;for(const part of text.split(',')){const m=part.trim().match(/^([A-Z0-9_]+): (\d+)$/);assert(m,part);assert(!Object.hasOwn(out,m[1]));out[m[1]]=Number(m[2]);}return out;}
const bundleProof=Object.fromEntries(bundleIds.map(id=>{
 const at=saleRaw.indexOf('  - name: '+id),end=saleRaw.findIndex((line,i)=>i>at&&/^  - |^[A-Za-z]/.test(line)),b=saleRaw.slice(at,end);assert(at>=0&&end>at);
 const field=k=>{const i=b.indexOf('    '+k+':');assert(i>=0,k);let j=i+1;while(j<b.length&&/^      /.test(b[j]))j++;return b.slice(i+1,j);};
 const parseRows=k=>parseMap(field(k).map(x=>x.trim()).join(','));
 const random=field('randomProducedItems').map(line=>{const m=line.match(/^      - \[(\d+), \{(.*)\}\]$/);assert(m,line);return {weight:Number(m[1]),items:parseMap(m[2])};});
 assert(b.includes('    cost: 0'));assert.deepEqual(field('requires'),['      - STR_EXPEDITIONS']);assert(!b.some(x=>x.includes('requiresBaseFunc:')));
 return [id,{line:at+1,sourceSha:rawWellSha,requires:['STR_EXPEDITIONS'],cost:0,inputs:parseRows('requiredItems'),fixed:parseRows('producedItems'),random,total:random.reduce((a,b)=>a+b.weight,0)}];
}));
assert.equal(bundleProof.STR_EXPEDITION_DEBRIEF.total,58);assert.equal(bundleProof.STR_LOOTBOX_EXPEDITION_EX.total,21);
const campaignPath='public/soldiers/modern/campaign-proof.js',campaignOriginal=effective(campaignPath).toString('utf8'),bundleAnchor='function manufacture(world,step,data){';assert.equal(campaignOriginal.split(bundleAnchor).length,2);
const bundleHandler=`
  if(Object.hasOwn(step,'productionBundleEvidence')){
    const ev=step.productionBundleEvidence,p=data.productionBundleProof?.[step.recipe],expected=__PROOF__[step.recipe];
    if(!p||!expected||JSON.stringify(p)!==JSON.stringify(expected)||ev?.mode!=='raw-production-bundle-v1'||ev.sourceSha!==p.sourceSha||!Number.isSafeInteger(ev.row)||ev.row<0||ev.row>=p.random.length||step.count!==1||step.assumeOutcome!==true||Object.keys(step).some(k=>!['type','item','recipe','count','assumeOutcome','productionBundleEvidence'].includes(k))||Object.keys(ev).some(k=>!['mode','sourceSha','row'].includes(k)))return fail('blocked','production bundle evidence mismatch');
    const random=p.random[ev.row],outputs={...p.fixed};
    for(const [id,n] of Object.entries(random.items))outputs[id]=(outputs[id]||0)+n;
    if(!Object.hasOwn(outputs,step.item))return fail('blocked','selected target not in bundle');
    const research=haveResearch(world,p.requires);if(research)return fail('blocked',research);
    const money=pendingFunds(world,p.cost);if(money)return fail('conditional',money);
    if(Object.entries(p.inputs).some(([id,n])=>own(world.items,id)<n))return fail('blocked','bundle material shortage');
    if(Object.entries(outputs).some(([id,n])=>!data.sourceItemIds.has(id)||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(own(world.items,id)-(p.inputs[id]||0)+n)))return fail('blocked','bundle output invalid');
    useItems(world,p.inputs,1);if(world.funds!==undefined)world.funds-=p.cost;
    for(const [id,n] of Object.entries(outputs))world.items[id]=own(world.items,id)+n;
    return {kind:'applied',assumed:true,notes:['Pinned raw production bundle row '+ev.row+' '+random.weight+'/'+p.total]};
  }
`;
const bundleEngine=Buffer.from(campaignOriginal.replace(bundleAnchor,bundleAnchor+bundleHandler.replace('__PROOF__',JSON.stringify(bundleProof))));
overrides.set(campaignPath,bundleEngine);


console.log('STAGE isolated inventory handler '+sha(effectiveOrigin));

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
console.log('STAGE importing engine');
const old=await import(root+'old/'+corePath),fast=await import(root+'actual/'+corePath);
console.log('STAGE engine imported');
const {loadRuntime}=await import(root+'actual/public/db-runtime.js');
const {loadOriginRows}=await import(root+'actual/public/soldiers/modern/comparison-main.js');
const {loadBranchSoldierResults}=await import(root+'actual/public/branch-soldier-catalog.js');
console.log('STAGE loading modern catalog');
const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await(await fetch('../../data/soldier-source-catalog.json')).json();
console.log('STAGE modern catalog loaded');
console.log('STAGE loading origin rows');
const archive=await loadOriginRows(modern,catalog);assert(modern.originRows?.length,archive.errors.join('; '));
console.log('STAGE loading branch registry');
const registry=await loadBranchSoldierResults();assert.equal(modern.meta.source.metadataSha256,registry.sourceMetadataSha256);
console.log('STAGE preparing data');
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



const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const digest=w=>sha(JSON.stringify(stable(w))),active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const priorBytes=local('forward-raw-tec-zan-result.json');assert.equal(sha(priorBytes),'40314f5a62e9888a5ee0e5b92a13065f981207b8683cde82fb2b0d9bcd52a1a5');
const prior=JSON.parse(priorBytes),scope=d=>digest({metadata:d.meta.source,sourceIds:d.sourceItemIds,researchRules:d.researchRules,itemSupply:d.itemSupply,eventResearchSources:d.eventResearchSources,missionResearchSources:d.missionResearchSources,bounty:d.b35Residence,careerReplayPolicies:d.careerReplayPolicies});
assert.equal(scope(residence),prior.identity.priorScope);assert.equal(sha(local('forward-core-v3.js')),prior.identity.core);assert.equal(sha(local('incremental-lab-frontier-v3.mjs')),prior.identity.frontier);
console.log('STAGE pinned blobs '+Object.keys(prior.sourceBlobs).length);
for(const [p,h] of Object.entries(prior.sourceBlobs)){console.log('PIN '+p);assert.equal(hash(bytes(p)),h,p);}
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
for(const [file,h] of Object.entries(prior.rawPins))assert.equal(sha(readFileSync(rawRoot+'/'+file)),h);
const recovery={...residence,itemSupply:{...residence.itemSupply}};
for(const p of prior.projections)recovery.itemSupply[p.id]={...(residence.itemSupply[p.id]??{}),exists:true,mapLoot:{sourceCount:1,sources:[p.source],possiblyTruncated:false}};
assert.equal(scope(recovery),prior.identity.newScope);

const tb=local('forward-month11-disable-trace.json');assert.equal(sha(tb),'549eaf182b37d6e176f26d648f431e65414b2f3379d1bbb8a307ceee52cb3166');
const trace=JSON.parse(tb),pivot=trace.first[0].before.actions;assert.equal(pivot,15);


const pb=local('forward-month11-brad-result.json');assert.equal(sha(pb),'3ceadb7cef0662a843319ef8536dbc16d9d7eda2e0535cc16f1034e9b18a1f50');
const saved=JSON.parse(pb);assert.equal(saved.scopeBefore,scope(recovery));
assert.equal(rawWellSha,prior.rawPins['Piratez.rul']);
const projectedEvent={...recovery,itemSupply:{...recovery.itemSupply}};
for(const p of saved.projections){const s=projectedEvent.itemSupply[p.id],g=s.eventGrants.filter(x=>x.event===p.before.event);assert.equal(g.length,1);assert.deepEqual(g[0],p.before);projectedEvent.itemSupply[p.id]={...s,eventGrants:s.eventGrants.map(x=>x===g[0]?p.after:x)};}
assert.equal(scope(projectedEvent),saved.scopeAfter);
const raw=rawForPatch.toString('utf8').split(/\r?\n/),baseAt=raw.indexOf('startingBase:'),wellAt=raw.indexOf('  - type: STR_WELL');
assert(baseAt>=0&&wellAt>=0);
const facAt=raw.indexOf('  facilities:',baseAt),facEnd=raw.findIndex((s,i)=>i>facAt&&/^  [^ -]/.test(s));
const startFacilityLines=raw.slice(facAt,facEnd),wellStart=startFacilityLines.indexOf('    - type: STR_WELL');assert(wellStart>=0);assert.deepEqual(startFacilityLines.slice(wellStart,wellStart+3),['    - type: STR_WELL','      x: 3','      y: 3']);
const wellEnd=raw.findIndex((s,i)=>i>wellAt&&/^  - type:/.test(s)),wellLines=raw.slice(wellAt,wellEnd);
assert(wellLines.includes('    provideBaseFunc: [WELL, SHOP]'));assert(wellLines.includes('      - STR_INSPECT_MACHINERY'));
const proof={facility:'STR_WELL',functions:['WELL','SHOP'],sourceSha:rawWellSha,startingBaseLine:baseAt+1,placementLine:facAt+wellStart+1,definitionLine:wellAt+1};
const effectiveData={...projectedEvent,startingWellEvidence:proof};
const newScope=digest({priorScope:scope(projectedEvent),startingWellEvidence:proof,baseFacilityFunctions:effectiveData.baseFacilityFunctions,facilityHandlerSha:sha(effectiveFacility)});

const wb=local('forward-month11-starting-well-result.json');assert.equal(sha(wb),'aea7cf2a1ed2e5502a6ac0abb4af7ff8b42fb7b898f01be796e6b6dab1b18f7c');
const well=JSON.parse(wb);assert.equal(newScope,well.scopeAfter);
const baseEnd=raw.findIndex((line,i)=>i>baseAt&&/^[A-Za-z]/.test(line)),baseLines=raw.slice(baseAt,baseEnd);
const invAt=baseLines.indexOf('  items:'),invEnd=baseLines.findIndex((line,i)=>i>invAt&&/^  [^ ]/.test(line)),invLines=baseLines.slice(invAt,invEnd);
assert.equal(invLines.filter(x=>x==='    STR_JUNK_PILE: 16').length,1);
const recipeAt=raw.indexOf('  - name: STR_JUNK_PILE_EX'),recipeEnd=raw.findIndex((line,i)=>i>recipeAt&&/^  - name:/.test(line)),recipeLines=raw.slice(recipeAt,recipeEnd);
assert(recipeAt>=0&&recipeEnd>recipeAt);
const fixed=recipeLines.slice(recipeLines.indexOf('    producedItems:')+1,recipeLines.indexOf('    randomProducedItems:'));
assert.deepEqual(fixed,['      STR_SCRAP_METAL: 15','      STR_CHEMICALS: 10','      STR_SC_WIRE: 2']);
for(const line of ['      - STR_SCHOOLING_1','    cost: 0','      STR_JUNK_PILE: 1','    time: 360'])assert(recipeLines.includes(line));
assert(!recipeLines.some(x=>x.includes('requiresBaseFunc:')));
const inventoryProof={item:'STR_JUNK_PILE',count:16,sourceSha:rawWellSha,line:baseAt+invAt+invLines.indexOf('    STR_JUNK_PILE: 16')+1};
const data2={...effectiveData,startingJunkEvidence:inventoryProof};
const scope2=digest({priorScope:newScope,inventoryProof,originHandlerSha:sha(effectiveOrigin)});



const ob=local('forward-month11-offering-event-result.json');assert.equal(sha(ob),'f8f722470dd85367aadc2806c4942f1b76ab0bafc1135fdc3335b62d9ea472ca');
const savedOffer=JSON.parse(ob);assert.equal(savedOffer.scope,scope2);
const route=[...a.route.steps.slice(0,pivot),...savedOffer.suffix];
const ev='STR_THE_MAGNIFICIENT_SEVEN_EVENT',orig='STR_ORIGINAL_KNIGHTS_OF_CYDONIA',kat='STR_KATANA';
const rawEv=readFileSync(rawRoot+'/Piratez_Events.rul','utf8').split(/\r?\n/);const at=rawEv.indexOf('  - name: '+ev),end=rawEv.findIndex((l,i)=>i>at&&/^  - (name|type):/.test(l)),block=rawEv.slice(at,end);
assert(block.includes('      STR_KATANA: 7'));assert(block.includes('    researchList: [STR_ORIGINAL_KNIGHTS_OF_CYDONIA]'));
const rawItemAt=raw.indexOf('  - type: STR_KATANA');assert(rawItemAt>=0);assert(data2.sourceItemIds.has(kat));
const existing=data2.itemSupply[kat];console.log('KATANA BEFORE '+JSON.stringify(existing??null).slice(0,3000));
const existingGrants=existing?.eventGrants||[];const oldGrant=existingGrants.find(g=>g.event===ev);
assert(!oldGrant||!oldGrant.grants.some(g=>['every','everyMulti'].includes(g.mode)&&g.count===7&&oldGrant.scriptIds.includes(ev)));
const grant={event:ev,grants:[{mode:'everyMulti',count:7}],scriptIds:[ev]};
assert(!oldGrant,'existing grant conflict requires audit');
const data3={...data2,itemSupply:{...data2.itemSupply,[kat]:{...(existing||{}),exists:true,eventGrants:[...existingGrants,grant]}}};
const scope3=digest({priorScope:scope2,projection:{id:kat,before:existing??null,after:data3.itemSupply[kat]},rawEventSha:sha(readFileSync(rawRoot+'/Piratez_Events.rul'))});

const kb=local('forward-month11-katana-postgates-result.json');assert.equal(sha(kb),'49a81aec676c4acaf8b8adc5a130036066b4de9e4a5a24aecd89c819f688fdf4');
const savedKat=JSON.parse(kb);assert.equal(savedKat.scopeAfter,scope3);assert.deepEqual(savedKat.projection.after,data3.itemSupply[kat]);







const cb=local('forward-month11-alchemy-route-result.json');assert.equal(sha(cb),'03297c80bc8afbc0bda0fdb81a408f473e61e39dc0804b253bad1c27a4288ee4');
const savedCompat=JSON.parse(cb);assert.equal(savedCompat.scope,scope3);
const oldb=local('forward-month11-expedition-sale-result.json');assert.equal(sha(oldb),'e90405a48b2ab202586cc151729e814ed2f442eebf771a0a76064cac44fd78a3');const oldReport=JSON.parse(oldb);
assert.equal(sha(saleEngine),oldReport.saleHandlerSha);
const bundleData={...data3,inventorySaleProof:saleProof,productionBundleProof:bundleProof},bundleScope=digest({priorScope:oldReport.scope,bundleProof,campaignHandlerSha:sha(bundleEngine)});
const alt=[...a.route.steps.slice(0,pivot),...savedCompat.suffix];
const q=fast.restoreForwardSession(bundleData,{...a.route,steps:alt});assert.equal(q.actionCount(),331);assert.equal(digest(q.current()),savedCompat.final.hash);
const oldReplay=fast.restoreForwardSession(bundleData,{...a.route,steps:[...a.route.steps.slice(0,pivot),...oldReport.suffix]});assert.equal(digest(oldReplay.current()),oldReport.final.hash);
const indexAudit=Object.fromEntries(bundleIds.map(id=>[id,Object.entries(data3.itemSupply).flatMap(([item,s])=>[...(s.manufacture||[]).filter(r=>r.id===id).map(r=>({item,mode:'fixed',r})),...(s.randomManufacture||[]).filter(r=>r.id===id).map(r=>({item,mode:'random',r}))])]));
console.log('INDEX '+JSON.stringify(indexAudit).slice(0,10000));
const protectedIds=[orig,'STR_WE_NEED_MALE_TOUCH','STR_REJECT_THE_POWER','STR_NO_CIVILIAN_TRAFFIC','STR_OFFERING_TO_PURPLE_BLOOM','STR_GAMBLING'];
const protectedItems=['STR_KATANA','STR_HERO','STR_QUAD_ARMOR','STR_LOOTBOX_PREPPER','STR_OFFERING_TO_PURPLE_BLOOM','STR_CODEX_GOLD'];
const baseStock=Object.fromEntries(protectedItems.map(id=>[id,q.current().items[id]||0]));
const safe=()=>protectedIds.every(id=>active(q.current(),id))&&q.current().month===34&&protectedItems.every(id=>(q.current().items[id]||0)===baseStock[id])&&!q.current().pendingFree;
const attempts=[],stock=id=>q.current().items[id]||0;
function attempt(step,tag,expect){const mark=q.actionCount(),h=digest(q.current()),r=q.append(step);let ok=r.ok&&safe();let reason=r.reason??(ok?null:'protected state conflict');if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}attempts.push({tag,step,ok,reason,trace:r.trace??null});assert.equal(ok,expect,tag+': '+reason);}
const startResearch=new Set(q.current().researched),startDisabled=new Set(q.current().disabled);
const bundle=(recipe,item,row)=>({type:'manufacture',recipe,item,count:1,assumeOutcome:true,productionBundleEvidence:{mode:'raw-production-bundle-v1',sourceSha:rawWellSha,row}});
const debrief=bundle(bundleIds[0],'STR_LOOTBOX_EXPEDITION',0),apple=bundle(bundleIds[1],'STR_APPLE',0),shroom=bundle(bundleIds[1],'STR_SHROOM_RED',2);
attempt(debrief,'no-material',false);
for(const step of oldReport.newSuffix.slice(0,3))attempt(step,'sale-or-purchase',true);
attempt({...debrief,productionBundleEvidence:{...debrief.productionBundleEvidence,row:999}},'bad-row',false);
attempt({...debrief,count:2},'batch-count',false);
attempt({...debrief,assumeOutcome:false},'missing-assumption',false);
attempt({...debrief,productionBundleEvidence:{...debrief.productionBundleEvidence,sourceSha:'0'.repeat(64)}},'bad-source',false);
attempt(debrief,'debrief-1',true);attempt(debrief,'debrief-2',true);attempt(debrief,'double-consume',false);
assert.equal(stock('STR_EXPEDITION_REPORTS'),2);assert.equal(stock('STR_LOOTBOX_EXPEDITION'),2);assert.equal(stock('STR_EXPEDITION_RESEARCH'),0);
const scrap=stock('STR_SCRAP_METAL');
attempt({...apple,item:'STR_SHROOM_RED'},'mixed-output',false);
attempt(apple,'apple-bundle',true);assert.equal(stock('STR_APPLE'),10);assert.equal(stock('STR_POTATO'),25);assert.equal(stock('STR_LEEK'),15);
attempt({type:'research',id:'STR_APPLE'},'apple-research',true);
attempt(shroom,'shroom-bundle',true);assert.equal(stock('STR_SHROOM_RED'),15);assert.equal(stock('STR_SHROOM_BROWN'),15);assert.equal(stock('STR_SHROOM_WHITE'),15);
attempt({type:'research',id:'STR_SHROOM_RED'},'shroom-research',true);
attempt(shroom,'duplicate-extraction',false);
assert.equal(stock('STR_SCRAP_METAL'),scrap+2);assert.equal(stock('STR_LOOTBOX_EXPEDITION'),0);assert.equal(q.current().funds,0);
const final={actions:q.actionCount(),research:q.current().researched.size,month:q.current().month,hash:digest(q.current()),funds:q.current().funds,pendingFree:q.current().pendingFree??null,stock:Object.fromEntries(['STR_EXPEDITION_REPORTS','STR_SCRAP_METAL','STR_APPLE','STR_POTATO','STR_LEEK','STR_SHROOM_RED','STR_SHROOM_BROWN','STR_SHROOM_WHITE',...protectedItems].map(id=>[id,stock(id)]))};
const suffix=q.exportRoute().steps.slice(331),verify=fast.restoreForwardSession(bundleData,{...a.route,steps:[...alt,...suffix]});assert.equal(digest(verify.current()),final.hash);assert(safe());
const report={schema:'XPZ_A_EXPEDITION_BUNDLE_V1',priorSha:sha(cb),oldSaleSha:sha(oldb),priorScope:oldReport.scope,scope:bundleScope,saleProof,saleHandlerSha:sha(saleEngine),bundleProof,campaignHandlerSha:sha(bundleEngine),indexAudit,oldReplayPreserved:true,final,attempts,addedResearch:[...q.current().researched].filter(x=>!startResearch.has(x)).sort(),lostResearch:[...startResearch].filter(x=>!q.current().researched.has(x)),newlyDisabled:[...q.current().disabled].filter(x=>!startDisabled.has(x)),suffix:[...savedCompat.suffix,...suffix],newSuffix:suffix,replayed:true,actualGameCertified:false,productionChanged:false,finalAdmission:false};
writeFileSync(new URL('forward-month11-expedition-bundle-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('RESULT '+JSON.stringify({scope:bundleScope,handler:report.campaignHandlerSha,final,attempts:attempts.map(({tag,ok,reason})=>({tag,ok,reason})),addedResearch:report.addedResearch,lostResearch:report.lostResearch,newlyDisabled:report.newlyDisabled}));
