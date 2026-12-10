import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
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
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},load(url,c,next){if(!url.startsWith(root))return next(url,c);const [mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-a-forward-v2-virtual/'.length)).split('/');assert(modes.includes(mode));const p=parts.join('/');return {format:'module',source:mode!=='old'&&p===corePath?local('forward-core-v5.js'):mode!=='old'&&p==='public/research-v2/forward/priss-bounty-v1.mjs'?local('priss-bounty-v1.mjs'):mode!=='old'&&p==='public/research-v2/forward/mission-recovery-v1.mjs'?local('mission-recovery-v1.mjs'):mode!=='old'&&p===frontierPath?local('incremental-lab-frontier-v3.mjs'):effective(p),shortCircuit:true}}});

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

const oldBundleSource=local('test-forward-month11-expedition-bundle.mjs'),oldBundleResultBytes=local('forward-month11-expedition-bundle-result.json');
assert.equal(sha(oldBundleSource),'5e5ca1305645b49791c87256fc0ef31b2b99cbbad3311bcdfce81b3627bd217f');assert.equal(sha(oldBundleResultBytes),'be60a41e1cd10c92b56a07d4cbc9ab0d7d2e13ff9bc4150cb870f86c98231ffe');
const oldBundleResult=JSON.parse(oldBundleResultBytes);assert(oldBundleResult.replayed);
const bundleRaw=readFileSync((process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset')+'/Piratez.rul'),bundleRawSha=sha(bundleRaw),bundleRawLines=bundleRaw.toString('utf8').split(/\r?\n/);
const bundleIds=['STR_EXPEDITION_DEBRIEF','STR_LOOTBOX_EXPEDITION_EX'];
function parseMap(text){const out={};if(!text.trim())return out;for(const part of text.split(',')){const m=part.trim().match(/^([A-Z0-9_]+): (\d+)$/);assert(m,part);assert(!Object.hasOwn(out,m[1]));out[m[1]]=Number(m[2]);}return out;}
const bundleProof=Object.fromEntries(bundleIds.map(id=>{
 const at=bundleRawLines.indexOf('  - name: '+id),end=bundleRawLines.findIndex((line,i)=>i>at&&/^  - |^[A-Za-z]/.test(line)),b=bundleRawLines.slice(at,end);assert(at>=0&&end>at);
 const field=k=>{const i=b.indexOf('    '+k+':');assert(i>=0,k);let j=i+1;while(j<b.length&&/^      /.test(b[j]))j++;return b.slice(i+1,j);};
 const parseRows=k=>parseMap(field(k).map(x=>x.trim()).join(','));
 const random=field('randomProducedItems').map(line=>{const m=line.match(/^      - \[(\d+), \{(.*)\}\]$/);assert(m,line);return {weight:Number(m[1]),items:parseMap(m[2])};});
 assert(b.includes('    cost: 0'));assert.deepEqual(field('requires'),['      - STR_EXPEDITIONS']);assert(!b.some(x=>x.includes('requiresBaseFunc:')));
 return [id,{line:at+1,sourceSha:bundleRawSha,requires:['STR_EXPEDITIONS'],cost:0,inputs:parseRows('requiredItems'),fixed:parseRows('producedItems'),random,total:random.reduce((a,b)=>a+b.weight,0)}];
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



assert.deepEqual(bundleProof,oldBundleResult.bundleProof);assert.equal(sha(bundleEngine),oldBundleResult.campaignHandlerSha);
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

const latestBytes=local('forward-main-glamour-bpass-result.json');assert.equal(sha(latestBytes),'18adc2128a2eec2bb3af1628d26eb9486b8981b2ddb066f9556575c8d7c2beef');const latest=JSON.parse(latestBytes);
assert.equal(scope(projectedDino),latest.scope);
const prefix=[...a.route.steps,...latest.route];
// The baseline digest is checked after projecting the exact original recipes, avoiding a redundant replay.
const G='STR_GLAMOUR',Z='STR_TROPHY_CREDIT_GOBLIN_ZAXX',M='STR_TROPHY_CREDIT_MUTANT_ALLIANCE',B='STR_BOUNTY_HUNTING_B_PASS',W='STR_WIZ_003';
const prize=n=>'STR_BOUNTY_HUNTING_PRIZE_'+n;
const products=[['BLACK_ADDER',Z,150],['HARPOON_CARBINE',Z,300],['MAGNUM',Z,575],['OGRE_SHOTGUN',Z,900],['SILENCED_PISTOL',M,325],['DURATHREAD',M,400],['HAND_MORTAR',Z,1000],['CITY_PASS',M,1200]].map(([n,credit,cost])=>({id:prize(n),credit,cost}));products.push({id:B,credit:G,cost:750});
const rr=dRaw.toString('utf8').split(/\r?\n/);
function rawBlock(id,last=false){let key='  - name: '+id,i=last?rr.lastIndexOf(key):rr.indexOf(key),j=rr.findIndex((x,k)=>k>i&&/^  - |^[A-Za-z]/.test(x));assert(i>=0&&j>i,id);return {line:i+1,lines:rr.slice(i,j)}}
const projectedPass={...projectedDino,itemSupply:{...projectedDino.itemSupply}},proofs=[];
for(const {id,credit,cost} of products){
 const b=rawBlock(id,true),r=rawBlock(id),pre=rawBlock(id+'_PREQ');
 assert.deepEqual(b.lines,['  - name: '+id,'    category: STR_TROPHIES','    requires:','      - '+id+'_PREQ','    space: 0','    time: 5','    cost: 0','    requiredItems:','      '+credit+': '+cost,'    refund: true']);
 const dep=pre.lines.filter(x=>/^      - /.test(x)).map(x=>x.trim().slice(2));assert.deepEqual(dep,rules[id+'_PREQ'].dependencies);
 const ds=r.lines.slice(r.lines.indexOf('    disables:')+1);const end=ds.findIndex(x=>!/^      - /.test(x));const disables=(end<0?ds:ds.slice(0,end)).map(x=>x.trim().slice(2));assert.deepEqual(disables,rules[id].disables);
 assert(projectedDino.sourceItemIds.has(id),id);
 const recipe={id,requires:[id+'_PREQ'],requiredItems:{[credit]:cost},requiresBaseFunc:[],cost:0,quantity:1,implicit:true};
 const existing=projectedDino.itemSupply[id]?.manufacture?.find(x=>x.id===id);
 if(existing){assert.deepEqual(existing.requires,recipe.requires);assert.deepEqual(existing.requiredItems,recipe.requiredItems);assert.equal(existing.cost,0);assert.equal(existing.quantity,1);}
 else{const old=projectedPass.itemSupply[id]??{};assert(!Object.values(projectedDino.itemSupply).some(x=>(x.manufacture||[]).some(r=>r.id===id)));projectedPass.itemSupply[id]={...old,exists:true,manufacture:[...(old.manufacture||[]),recipe]};}
 proofs.push({id,credit,cost,manufacture:b,research:r,pre,dep,disables,recipe,added:!existing});
}

const priorBBytes=local('forward-main-bpass-prizes-result.json');assert.equal(sha(priorBBytes),'a0df14d970bc0820564089059fa8f7ad0bf0ce6ea6a890fd26099f25b9193cc1');const priorB=JSON.parse(priorBBytes);assert.deepEqual(proofs,priorB.proofs);assert.equal(scope(projectedPass),priorB.scope);assert(priorB.independentReplay);
const factionRaw=readFileSync(rawRoot+'/Piratez_Factions.rul'),fl=factionRaw.toString('utf8').split(/\r?\n/),planetRaw=readFileSync(rawRoot+'/Piratez_Planet.rul'),pl=planetRaw.toString('utf8').split(/\r?\n/),mapRaw=readFileSync(rawRoot+'/Piratez_Mapscripts.rul'),ml=mapRaw.toString('utf8').split(/\r?\n/);
function topBlocks(lines,tag,id){return lines.flatMap((x,i)=>x==='  - '+tag+': '+id?[{line:i+1,lines:lines.slice(i,lines.findIndex((y,j)=>j>i&&/^  - |^[A-Za-z]/.test(y)))}]:[]);}
const mask='STR_BLACK_MASK',cave='STR_WIZ_081',villa='STR_LOC_MAGE_VILLA',caves='STR_LOC_CRYPTEK_CAVES';
function missionProof(script,mission,region,race,pos,neg,odds){
 const sc=topBlocks(fl,'type',script);assert.equal(sc.length,1);
 const required=['    missionWeights:','      0:','        '+mission+': 100','    regionWeights:','      0:','        '+region+': 100','    useTable: false','    researchTriggers:','      '+pos+': true','      '+neg+': false','    executionOdds: '+odds];
 assert.deepEqual(sc[0].lines.slice(1,1+required.length),required);
 const m=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    raceWeights:'));assert(m);assert.deepEqual(m.lines.slice(1,7),['    objective: 3','    spawnZone: 0','    raceWeights:','      0:','          '+race+': 100','    waves: *dummyWave']);
 const dep=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    data:'));assert(dep);
 const d=fl.indexOf('    waves: &dummyWave');assert.deepEqual(fl.slice(d,d+6),['    waves: &dummyWave','      - ufo: dummy','        count: 1','        trajectory: CA_SPAWN','        timer: 1000','        objective: true']);
 const regionBlock=topBlocks(pl,'type',region)[0];assert(regionBlock?.lines.includes('    missionZones:'));
 return {script:sc[0],mission:m,deployment:dep,region:regionBlock,startingCondition:dep.lines.find(x=>x.startsWith('    startingCondition: ')).trim().split(': ')[1],path:{script,mission,deployment:mission,race,wave:1,firstMonth:0,lastMonth:-1,executionOdds:odds,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[pos],researchNegative:[neg],itemPositive:[],itemNegative:[]}};
}
const vp=missionProof('redMageQuestVilla',villa,'REGION_MAGE_VILLA','STR_CULT_OF_CHERNOBOG','STR_WIZ_003','STR_WIZ_005',50);
assert(vp.script.lines.includes('    maxRuns: 3')&&vp.script.lines.includes('    varName: VAR_MAGE_VILLA'));
const ranks=vp.deployment.lines.map((x,i)=>/^      - alienRank: /.test(x)?i:-1).filter(i=>i>=0),rankIndex=ranks.findIndex(i=>vp.deployment.lines[i]==='      - alienRank: 0'),rank=vp.deployment.lines.slice(ranks[rankIndex],ranks[rankIndex+1]);
assert.deepEqual(rank.slice(0,6),['      - alienRank: 0','        lowQty: 1','        highQty: 1','        dQty: 0','        percentageOutsideUfo: 0','        itemSets:']);
const itemSets=[];for(const line of rank.slice(6)){if(line==='          -')itemSets.push([]);else if(/^            - STR_/.test(line))itemSets.at(-1).push(line.trim().slice(2));}
assert.equal(itemSets.length,5);assert(itemSets.every(xs=>xs.filter(x=>x===mask).length===1));
const item=topBlocks(rr,'type',mask)[0];assert(item&&item.lines.includes('    recoveryPoints: 5')&&!item.lines.some(x=>/recover: false|recoverable: false|fixedWeapon: true|isFixed: true/.test(x)));
const source={placement:'deploymentItemSet',count:1,deployment:villa,deploymentRow:rankIndex+1,itemLevels:[0,1,2,3,4],oncePerCampaign:true,missionPaths:[vp.path]};
const cp=missionProof('redMageCryptekCaves',caves,'REGION_CRYPTEK_CAVES','STR_ZOMBIE_SMART','STR_WIZ_080','STR_WIZ_101',25);
assert(cp.deployment.lines.includes('      - CAVES_CRYPTEK_A'));
const terrain=topBlocks(pl,'name','CRYPTEK')[0],caveTerrain=topBlocks(pl,'name','CAVES_CRYPTEK_A')[0],map=topBlocks(ml,'type','CAVE_CRYPTEK_A')[0];
assert(terrain&&caveTerrain.lines.includes('    script: CAVE_CRYPTEK_A'));const blockIndex=terrain.lines.indexOf('      - name: CRYPTEK_00');assert(blockIndex>=0);assert.deepEqual(terrain.lines.slice(blockIndex,blockIndex+6),['      - name: CRYPTEK_00','        width: 20','        length: 20','        items:','          STR_WIZ_081:','            - [9, 3, 3]']);
const mi=map.lines.indexOf('      terrain: CRYPTEK');assert(mi>=0);assert.deepEqual(map.lines.slice(mi-4,mi+1),['    - type: addBlock','      size: 2','      rects:','        - [0, 4, 2, 2]','      terrain: CRYPTEK']);
const beforeIndex={mask:projectedPass.itemSupply[mask]??null,cave:projectedPass.itemSupply[cave]??null,tec:projectedPass.itemSupply.STR_TEC_110??null};console.log('INDEX '+JSON.stringify(beforeIndex).slice(0,14000));
const projectedWiz={...projectedPass,itemSupply:{...projectedPass.itemSupply}};
function addSource(id,source){assert(projectedPass.sourceItemIds.has(id));const old=projectedPass.itemSupply[id]??{},map=old.mapLoot??{},sources=map.sources??[];projectedWiz.itemSupply[id]={...old,exists:true,mapLoot:{...map,sourceCount:sources.length+1,sources:[...sources,source]}};}
addSource(mask,source);
// Fixed-block legacy verifier requires an explicit eligible month, unlike deployment equipment.
// Preserve only the tested positive month from the original open-ended 0:100 table.
const caveSource={placement:'fixedOnBlock',count:1,terrain:'CRYPTEK',block:'CRYPTEK_00',missionPaths:[{...cp.path,monthWeights:[{month:37,weight:100}]}]};
addSource(cave,caveSource);
const evidenceProof={mask:{source,mission:vp.script,missionRule:vp.mission,startingCondition:vp.startingCondition,rankLine:vp.deployment.line+ranks[rankIndex],rank,itemSets,item},cave:{source:caveSource,mission:cp.script,missionRule:cp.mission,startingCondition:cp.startingCondition,terrainLine:terrain.line,blockLine:terrain.line+blockIndex,block:terrain.lines.slice(blockIndex,blockIndex+6),mapscriptLine:map.line+mi-4,mapscript:map.lines.slice(mi-4,mi+1)},rawPins:{'Piratez.rul':sha(dRaw),'Piratez_Factions.rul':sha(factionRaw),'Piratez_Planet.rul':sha(planetRaw),'Piratez_Mapscripts.rul':sha(mapRaw)}};

const latestWBytes=local('forward-main-villa-cave-result.json');assert.equal(sha(latestWBytes),'8aea4bcd5be2a18ed8031f1feac16d93f5a0ee48ffec605471120158932d9ddb');const latestW=JSON.parse(latestWBytes);
assert.equal(scope(projectedWiz),latestW.scope);assert.deepEqual(evidenceProof,latestW.proofs);assert(latestW.independentReplay);
const armorRaw=readFileSync(rawRoot+'/Piratez_Armors.rul'),al=armorRaw.toString('utf8').split(/\r?\n/);
const script='SeaDreamTower',mission='STR_SEA_LOC_DREAM_TOWER',gate='STR_MISSION_SEA_DREAM_TOWER',race='STR_DEEP_ONE_UNDERWATER',med='STR_AQUATOID_MEDIC',mc='STR_DEEP_ONE_9_CORPSE_BATTLE',ac='STR_AQUAMAN_CORPSE',bio='STR_TLETH_BIOCOMPUTER',aqua='STR_AQUAMAN_TERRORIST';
const sc=topBlocks(fl,'type',script)[0],mr=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    raceWeights:')),dep=topBlocks(fl,'type',mission).find(b=>b.lines.includes('    data:'));
assert.deepEqual(sc.lines.slice(0,12),['  - type: SeaDreamTower','    missionWeights:','      0:','        STR_SEA_LOC_DREAM_TOWER: 100','    regionWeights:','      0:','        REGION_SEA_DREAM_TOWER: 100','    useTable: false','    researchTriggers:','      STR_MISSION_SEA_DREAM_TOWER: true','    executionOdds: 50','    startDelay: 1000']);
assert.deepEqual(mr.lines.slice(1,7),['    objective: 3','    spawnZone: 0','    raceWeights:','      0:','          STR_DEEP_ONE: 100','    waves: *dummyWave']);
for(const line of ['    startingCondition: STR_STARCON_SEA','    depth: [1, 1]','    objectiveType: 23 #objective = tiles of MCD 23','    customUfo: STR_SEA_DREAM_TOWER','    unlockedResearch: STR_AQUATOIDS_ANGERED'])assert(dep.lines.includes(line),line);
const rankRows=[1,3].map(n=>{const i=dep.lines.indexOf('      - alienRank: '+n);assert(i>=0);return {line:dep.line+i,lines:dep.lines.slice(i,i+5)}});
assert.deepEqual(rankRows[0].lines,['      - alienRank: 1','        lowQty: 4','        highQty: 7','        dQty: 1','        percentageOutsideUfo: 80']);assert.deepEqual(rankRows[1].lines,['      - alienRank: 3','        lowQty: 1','        highQty: 3','        dQty: 1','        percentageOutsideUfo: 100']);
const raceRow=topBlocks(fl,'id',race)[0];const members=raceRow.lines.filter(x=>/^      - STR_/.test(x)).map(x=>x.trim().slice(2).split(/\s+/)[0]);assert.equal(members[1],med);assert.equal(members[3],aqua);
const medUnit=topBlocks(fl,'type',med).find(b=>b.lines.includes('    armor: DEEP_ONE_ARMOR_P9')),aquaUnit=topBlocks(fl,'type',aqua).find(b=>b.lines.includes('    armor: DEEP_ONE_ARMOR_P3'));
assert(medUnit&&aquaUnit);const medItem=topBlocks(fl,'type',med).find(b=>b.lines.includes('    liveAlien: true')),mcItem=topBlocks(fl,'type',mc)[0],acItem=topBlocks(fl,'type',ac)[0],acBattle=topBlocks(fl,'type','STR_DEEP_ONE_3_CORPSE_BATTLE')[0];
assert(medItem.lines.includes('    recover: true'));for(const b of [mcItem,acItem,acBattle])assert(b&&!b.lines.some(x=>/recover: false|recoverCorpse: false/.test(x)));
const medArmor=topBlocks(al,'type','DEEP_ONE_ARMOR_P9')[0],aquaArmor=topBlocks(al,'type','DEEP_ONE_ARMOR_P3')[0];
assert(medArmor.lines.includes('      - '+mc)&&!medArmor.lines.some(x=>/^    corpseGeo:/.test(x)));assert(aquaArmor.lines.includes('      - STR_DEEP_ONE_3_CORPSE_BATTLE')&&aquaArmor.lines.includes('    corpseGeo: '+ac));
const bioItem=topBlocks(rr,'type',bio)[0];assert(bioItem.lines.includes('    specialType: 87')&&!bioItem.lines.some(x=>/^    recoveryDividers:/.test(x)));
const otherSpecial=[];for(const f of readdirSync(rawRoot).filter(x=>x.toLowerCase().endsWith('.rul'))){const lines=readFileSync(rawRoot+'/'+f,'utf8').split(/\r?\n/);for(let i=0;i<lines.length;i++)if(/^\s+specialType:\s*87\s*(?:#.*)?$/.test(lines[i]))otherSpecial.push({file:f,line:i+1});}assert.deepEqual(otherSpecial,[{file:'Piratez.rul',line:61244}]);
const ufo=topBlocks(fl,'type','STR_SEA_DREAM_TOWER').find(b=>b.lines.includes('      name: USO_COMMTOWER'));
const datasets=['BLANKS','USOEXT2','USOEXT3','SEAORGANIC1XPZ','SEAORGANIC2XPZ','GRUNGE5'];assert.deepEqual(ufo.lines.slice(ufo.lines.indexOf('      mapDataSets:')+1,ufo.lines.indexOf('      mapBlocks:')),datasets.map(x=>'        - '+x));
assert.deepEqual(ufo.lines.slice(ufo.lines.indexOf('      mapBlocks:')+1,ufo.lines.indexOf('      mapBlocks:')+4),['        - name: USO_PYRAMID','          width: 30','          length: 30']);
const mcdPins=[],special=new Map();let offset=0;const modRoot=rawRoot.replace(/[\\/]Ruleset[\\/]?$/i,'');
for(const name of datasets){const file=readdirSync(modRoot+'/TERRAIN').find(x=>x.toUpperCase()===name+'.MCD');assert(file);const b=readFileSync(modRoot+'/TERRAIN/'+file);assert.equal(b.length%62,0);const hits=[];for(let j=0;j<b.length/62;j++)if(b[j*62+59]===87){hits.push(j);special.set(offset+j,{name,index:j});}mcdPins.push({file,sha256:sha(b),offset,records:b.length/62,hits});offset+=b.length/62;}
const mapFile=readdirSync(modRoot+'/MAPS').find(x=>x.toUpperCase()==='USO_PYRAMID.MAP'),mb=readFileSync(modRoot+'/MAPS/'+mapFile);assert.deepEqual([...mb.slice(0,3)],[30,30,8]);assert.equal(mb.length,3+30*30*8*4);
const tileHits={};for(const n of mb.subarray(3))if(special.has(n))tileHits[n]=(tileHits[n]||0)+1;
assert.deepEqual(tileHits,{49:2,89:2,90:2});const specialTileCount=Object.values(tileHits).reduce((a,b)=>a+b,0);
// Independently pin the inspected upstream source reference (not native game binary proof).
const nativeRef='f0134ef8065799c7723953d64b565f7832bfd782';
const nativeTests={
 'src/Mod/MapDataSet.cpp':['unsigned char Target_Type;','to->setSpecialType((int)mcd.Target_Type, (TilePart)mcd.Tile_Type);'],
 'src/Mod/RuleTerrain.cpp':['if (*id < mdf->getSize())','*id -= mdf->getSize();','return mdf->getObject(*id);'],
 'src/Mod/Armor.cpp':['_corpseGeoName = _corpseBattleNames.at(0);','mod->loadName(_type, _corpseGeoName, reader["corpseGeo"]);'],
 'src/Battlescape/BattlescapeGenerator.cpp':['_alienRace = _alienRace + "_UNDERWATER";'],
 'src/Battlescape/DebriefingState.cpp':['corpseUnit->getArmor()->getCorpseGeoscape()','size_t specialType = battle->getTile(i)->getMapData(tp)->getSpecialType();','addItemsToBaseStores(ds->item, base, ds->qty, false);']
};
const nativePins={};for(const [file,checks] of Object.entries(nativeTests)){const r=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+file+'?ref='+nativeRef));const b=Buffer.from(r.content,'base64');assert.equal(hash(b),r.sha);for(const line of checks)assert(b.toString('utf8').includes(line),file+': '+line);nativePins[file]={blob:r.sha,sha256:sha(b),checks};}
const proof={schema:'XPZ_DREAM_TOWER_SOURCE_V1',mission,script,gate,odds:50,race,depth:1,medicsMin:4,aquamenMin:1,specialType:87,specialTileCount,earliestTestMonth:38,items:{[med]:1,[mc]:1,[ac]:1,[bio]:1}};
for(const id of Object.keys(proof.items))assert(projectedWiz.sourceItemIds.has(id),id);
const evidence={proof,rawPins:{'Piratez.rul':sha(dRaw),'Piratez_Factions.rul':sha(factionRaw),'Piratez_Armors.rul':sha(armorRaw)},missionScript:sc,missionRule:mr,deployment:{line:dep.line,lines:dep.lines.slice(0,dep.lines.indexOf('    data:')),rankRows},raceRow,medUnit,aquaUnit,medItem,mcItem,acItem,acBattle,medArmor,aquaArmor,bioItem,ufo,mcdPins,map:{file:mapFile,sha256:sha(mb),tileHits},nativeRef,nativePins,limitations:['upstream source reference not native game binary verification','special tiles must remain intact; full victory and transport assumed','no direct mission research grant; no other loot credited']};
const projectedDream={...projectedWiz,dreamTowerRecovery:proof};const dreamScope=digest({prior:scope(projectedWiz),proof,evidence,core:sha(local('forward-core-v4.js')),adapter:sha(local('mission-recovery-v1.mjs'))});

const priorDreamBytes=local('forward-main-dream-tower-result.json'),priorDream=JSON.parse(priorDreamBytes);assert.equal(sha(priorDreamBytes),'9662dc2ca828a3353d6b1dbc8117b6a9d3aab5abdb5abe08290f4ee8c5940669');assert.equal(priorDream.scope,dreamScope);assert.deepEqual(priorDream.evidence,evidence);assert(priorDream.independentReplay);
const stages=['STR_LOC_TEC_BASE_TUNNELS','STR_LOC_TEC_BASE_COURTYARD','STR_LOC_TEC_BASE_BRAIN'],prissScript='technocracyAuroraPRISSComplex',done='STR_TEC_BASE_DONE',tec110='STR_TEC_110',tec183='STR_TEC_183',recipeId='STR_TEC_110_183',outA='STR_TEC_110A';
const ms=topBlocks(fl,'type',prissScript)[0],m=topBlocks(fl,'type',stages[0]).find(x=>x.lines.includes('    raceWeights:')),ds=stages.map(id=>topBlocks(fl,'type',id).find(x=>x.lines.includes('    data:')));
assert.deepEqual(ms.lines.slice(0,14),['  - type: technocracyAuroraPRISSComplex','    missionWeights:','      0:','        STR_LOC_TEC_BASE_TUNNELS: 100','    regionWeights:','      0:','        REGION_LOC_TEC_BASE: 100','    researchTriggers:','      STR_TEC_109: true','      STR_TEC_BASE_DONE: false','    useTable: false','    executionOdds: 100','    startDelay: 4000','    randomDelay: 33000']);
assert.deepEqual(m.lines.slice(1,7),['    objective: 3','    spawnZone: 0','    raceWeights:','      0:','          STR_TECHNOCRACY: 100','    waves: *dummyWave']);
for(let i=0;i<2;i++){assert(ds[i].lines.includes('    nextStage: '+stages[i+1]));assert(!ds[i].lines.some(x=>/^    (missionBountyItem|unlockedResearch):/.test(x)));}
assert(ds[0].lines.includes('    startingCondition: STR_STARCON_UNDERGROUND'));assert(ds[2].lines.includes('    unlockedResearch: '+done)&&ds[2].lines.includes('    missionBountyItem: '+tec110)&&!ds[2].lines.some(x=>/^    (nextStage|missionBountyItemCount):/.test(x)));
const region=topBlocks(pl,'type','REGION_LOC_TEC_BASE')[0];assert(region.lines.includes('        - [321, 321, -76.7, -76.7, -86]'));
const manuf=rawBlock(recipeId,true);assert.deepEqual(manuf.lines,['  - name: STR_TEC_110_183','    category: STR_SPECIAL_PROJECT','    requires:','      - STR_TEC_110_183','    space: 0','    time: 100','    cost: 0','    requiredItems:','      STR_TEC_110: 1','    producedItems:','      STR_TEC_110A: 1','      STR_TEC_183: 1','    refund: true']);
assert.deepEqual(rules[tec183].disables,[recipeId]);assert.equal(rules[tec183].destroyItem,false);assert.deepEqual(rules[tec110].requiresBaseFunc,['STUDY']);
const nativeMore={};for(const [file,checks] of Object.entries({
 'src/Battlescape/DebriefingState.cpp':['if (success && ruleDeploy && base)','save->handleResearchUnlockedByMissions(research, _game->getMod(), ruleDeploy);','int bountyQty = std::max(1, ruleDeploy->getMissionBountyItemCount());','addItemsToBaseStores(bountyItem, base, bountyQty, true);'],
 'src/Battlescape/BattlescapeState.cpp':['nextStage = ruleDeploy->getNextStage();','if (!nextStage.empty() && inExitArea && !isPreview)','_save->setMissionType(nextStage);','bgen.nextStage();'],
 'src/Savegame/SavedGame.cpp':['haveReserchVector(unlocked, research)','these research topics are on the "unlocked list", *don\'t* check the dependencies!','isResearched(research->getRequirements(), considerDebugMode)','projectToTest->getCost() == 0','handleResearchUnlockedByMissions']
})){const r=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+file+'?ref='+nativeRef)),b=Buffer.from(r.content,'base64');assert.equal(hash(b),r.sha);for(const x of checks)assert(b.toString('utf8').includes(x),file+' '+x);nativeMore[file]={blob:r.sha,sha256:sha(b),checks};}
const prissProof={schema:'XPZ_PRISS_SOURCE_V1',stages,script:prissScript,gate:'STR_TEC_109',done,item:tec110,count:1,odds:100,race:'STR_TECHNOCRACY',earliestTestMonth:40};
const priorMission=projectedDream.missionResearchSources[done]??[];console.log('PRIOR_MISSION '+JSON.stringify(priorMission));
const msPath={script:prissScript,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:100,monthWeights:[{month:0,weight:100}],researchPositive:['STR_TEC_109'],researchNegative:[done],itemPositive:[],itemNegative:[]};
const projectedPriss={...projectedDream,prissBounty:prissProof,missionResearchSources:{...projectedDream.missionResearchSources,[done]:[...priorMission.filter(x=>x.deployment!==stages[2]),{deployment:stages[2],reward:'mission-success',startingCondition:'STR_STARCON_UNDERGROUND',scripts:[msPath]}]},itemSupply:{...projectedDream.itemSupply}};
const recipe={id:recipeId,requires:[recipeId],requiresBaseFunc:[],requiredItems:{[tec110]:1},cost:0,quantity:1,implicit:false};
const cp2=await import(root+'actual/public/soldiers/modern/campaign-proof.js');
const recipeBefore=cp2.indexedFixedProduction(projectedDream,recipeId);console.log('RECIPE_BEFORE '+JSON.stringify(recipeBefore));
for(const id of [tec183,outA]){assert(projectedDream.sourceItemIds.has(id));const old=projectedDream.itemSupply[id]??{},existing=(old.manufacture??[]).find(x=>x.id===recipeId);
 if(existing){assert.deepEqual(existing.requires,recipe.requires);assert.deepEqual(existing.requiredItems,recipe.requiredItems);assert.deepEqual(existing.requiresBaseFunc,[]);assert.equal(existing.cost,0);assert.equal(existing.quantity,1);}
 else projectedPriss.itemSupply[id]={...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]};
}
assert.deepEqual(cp2.indexedFixedProduction(projectedPriss,recipeId),{[outA]:1,[tec183]:1});
const prissEvidence={proof:prissProof,script:ms,mission:m,deployments:ds,region,manufacture:manuf,recipeBefore,recipeAfter:cp2.indexedFixedProduction(projectedPriss,recipeId),nativeRef,nativeMore};
const prissScope=digest({prior:dreamScope,projection:scope(projectedPriss),prissEvidence,core:sha(local('forward-core-v5.js')),adapter:sha(local('priss-bounty-v1.mjs'))});

const priorPrissBytes=local('forward-main-priss-tec190-result.json'),priorPriss=JSON.parse(priorPrissBytes);assert.equal(sha(priorPrissBytes),'3bd9d196f8e556dce5ba01537b0f95f29c238a7c231f77cf2bdb22f56b722e5d');assert.equal(priorPriss.scope,prissScope);assert.deepEqual(priorPriss.prissEvidence,prissEvidence);assert(priorPriss.independentReplay);
const illegal='STR_ILLEGAL_DATA',knights='STR_ORIGINAL_KNIGHTS_OF_CYDONIA',proc='STR_ILLEGAL_DATA_PROCUREMENT',batt='STR_NUCLEAR_BATT';
const ir=rawBlock(illegal),fr=ir.lines.slice(ir.lines.indexOf('    getOneFree:')+1).filter(x=>/^      - /.test(x)).map(x=>x.trim().slice(2));assert.equal(fr.length,26);assert(fr.includes(knights));assert.deepEqual(fr,rules[illegal].getOneFree);assert(ir.lines.includes('    needItem: true')&&ir.lines.includes('    destroyItem: true')&&ir.lines.includes('    requiresBaseFunc: [CPU]'));assert.equal(rules[illegal].cost,5);
const pr=rawBlock(proc,true);assert.deepEqual(pr.lines,['  - name: STR_ILLEGAL_DATA_PROCUREMENT','    category: STR_HACKING','    requires:','      - STR_ILLEGAL_DATA_PROCUREMENT','    space: 0','    time: 10','    cost: 0','    requiresBaseFunc: [CULT]','    requiredItems:','      STR_NUCLEAR_BATT: 1','    producedItems:','      STR_ILLEGAL_DATA: 1','    listOrder: 15649']);
const originalSupply=projectedPriss.itemSupply[illegal]??null;
const projectedKnights={...projectedPriss,itemSupply:{...projectedPriss.itemSupply}};
const irRecipe={id:proc,requires:[proc],requiresBaseFunc:['CULT'],requiredItems:{[batt]:1},cost:0,quantity:1,implicit:false};
const existing=originalSupply?.manufacture?.find(x=>x.id===proc);
if(existing){for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(existing[k],irRecipe[k]);}
else {assert(projectedPriss.sourceItemIds.has(illegal));projectedKnights.itemSupply[illegal]={...originalSupply,exists:true,manufacture:[...(originalSupply?.manufacture??[]),irRecipe]};}
const eventRaw=readFileSync(rawRoot+'/Piratez_Events.rul'),el=eventRaw.toString('utf8').split(/\r?\n/);
const seven=topBlocks(el,'type','STR_THE_MAGNIFICIENT_SEVEN_EVENT')[0],gdxEvent=topBlocks(el,'type','STR_GDX_135_EVENT')[0],zanScript=topBlocks(fl,'type','LabyrinthusNoctisMissionA')[0];
assert(seven.lines.includes('    firstMonth: 11')&&seven.lines.includes('    lastMonth: 11'));assert(gdxEvent.lines.some(x=>x.trim()===knights+': true'));
const nativeFile='src/Savegame/SavedGame.cpp';const nr=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+nativeFile+'?ref='+nativeRef)),nb=Buffer.from(nr.content,'base64');assert.equal(hash(nb),nr.sha);assert(nb.toString('utf8').includes('hasUndiscoveredGetOneFree(research, true)'));
const knProof={research:ir,procurement:pr,freeCandidates:fr,limitedEvent:seven,gdxEvent,zanScript,eventRawSha:sha(eventRaw),nativeRef,nativeBlob:nr.sha,recipeAdded:!existing};
const knScope=digest({prior:prissScope,projection:scope(projectedKnights),knProof});

const knightPrevBytes=local('forward-main-illegal-knights-result.json'),knightPrev=JSON.parse(knightPrevBytes);
assert.equal(sha(knightPrevBytes),'f71da505a59d29a0f97bb29e9c67f8244e6329511a9d1c6478e194ec7ae5f6a4');assert.equal(knightPrev.scope,knScope);assert.deepEqual(knightPrev.knProof,knProof);assert(knightPrev.independentReplay);

const revivePrevBytes=local('forward-main-knight-revive-result.json'),revivePrev=JSON.parse(revivePrevBytes);
assert.equal(sha(revivePrevBytes),'7d63c5db0942738d5a84115c24b9b09af3ca21a6b259dec0a4aae796ec20cf6e');assert(revivePrev.independentReplay);assert.equal(revivePrev.scope,digest({prior:knScope,sourceProof:revivePrev.sourceProof}));
const wiz4='STR_WIZ_004',wiz5='STR_WIZ_005',wiz6='STR_WIZ_006',tann='STR_TANNHAUSER_GATES',apass='STR_BOUNTY_HUNTING_A_PASS',mage='STR_NAZI_MAGE',high='STR_LOC_HIGH_CASTLE',nazis='STR_NAZIS';
const villaUfo=topBlocks(fl,'type',villa).find(b=>b.lines.includes('      name: VILLA')),vs=topBlocks(ml,'type','MAGE_VILLA')[0];assert(villaUfo&&vs);const vi=villaUfo.lines.indexOf('        - name: VILLA_00'),si=vs.lines.indexOf('      UFOName: STR_LOC_MAGE_VILLA');assert(vi>=0&&si>=1);
assert.deepEqual(villaUfo.lines.slice(vi,vi+6),['        - name: VILLA_00','          width: 30','          length: 30','          items:','            STR_WIZ_004:','              - [14, 11, 5]']);assert.equal(villaUfo.lines.filter(x=>/^        - name: /.test(x)).length,1);
assert.deepEqual(vs.lines.slice(si-1,si+3),['    - type: addUFO','      UFOName: STR_LOC_MAGE_VILLA','      rects:','        - [1, 1, 3, 3]']);
assert(vp.deployment.lines.includes('    script: MAGE_VILLA'));assert(vp.script.lines.includes('    maxRuns: 3'));
const mageRace=topBlocks(fl,'id',nazis)[0],mageMembers=mageRace.lines.filter(x=>/^      - STR_/.test(x)).map(x=>x.trim().slice(2).split(/\s+/)[0]);assert.equal(mageMembers[14],mage);
const hcScript=topBlocks(fl,'type','manFromHighCastle')[0],hcMission=topBlocks(fl,'type',high).find(b=>b.lines.includes('    raceWeights:')),hcDep=topBlocks(fl,'type',high).find(b=>b.lines.includes('    data:'));assert(hcScript.lines.includes('    executionOdds: 18')&&hcScript.lines.includes('      '+apass+': true'));assert(hcMission.lines.includes('          STR_NAZIS: 100'));const hi=hcDep.lines.indexOf('      - alienRank: 14');assert.deepEqual(hcDep.lines.slice(hi,hi+5),['      - alienRank: 14','        lowQty: 1','        highQty: 1','        dQty: 0','        percentageOutsideUfo: 0']);const mageItem=topBlocks(fl,'type',mage).find(b=>b.lines.includes('    liveAlien: true'));assert(mageItem.lines.includes('    recover: true'));
const nativeFile2='src/Battlescape/BattlescapeGenerator.cpp',nn=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+nativeFile2+'?ref='+nativeRef)),nbytes=Buffer.from(nn.content,'base64');assert.equal(hash(nbytes),nn.sha);assert(nbytes.toString('utf8').includes('ufoTerrain = _game->getMod()->getUfo(command->getUFOName())->getBattlescapeTerrainData();'));
const villaSource={placement:'fixedOnBlock',count:1,terrain:'VILLA',block:'VILLA_00',missionPaths:[{...vp.path,monthWeights:[{month:41,weight:100}]}]};
const projectedVilla={...projectedKnights,itemSupply:{...projectedKnights.itemSupply}};assert(projectedKnights.sourceItemIds.has(wiz4));
const wo=projectedKnights.itemSupply[wiz4]??{},wm=wo.mapLoot??{};projectedVilla.itemSupply[wiz4]={...wo,exists:true,mapLoot:{...wm,sourceCount:(wm.sources??[]).length+1,sources:[...(wm.sources??[]),villaSource]}};
const villaProof={source:villaSource,rawUfo:villaUfo,rawMapScript:vs,rawMission:vp.script,rawDeploymentScript:vp.deployment.lines.find(x=>x==='    script: MAGE_VILLA'),nativeRef,nativeBlob:nn.sha,nativeSha:sha(nbytes),mage:{race:mageRace,mission:hcMission,script:hcScript,rankLine:hcDep.line+hi,rank:hcDep.lines.slice(hi,hi+5),item:mageItem}};
const villaScope=digest({prior:revivePrev.scope,projection:scope(projectedVilla),villaProof});

const apPrevBytes=local('forward-main-villa-wiz006-result.json'),apPrev=JSON.parse(apPrevBytes);
assert.equal(sha(apPrevBytes),'ed02cc0d7282243fbaa216ca3878abe9b17b8be17bbf005e65cf5257ec023109');assert(apPrev.independentReplay);assert.equal(apPrev.scope,villaScope);assert.deepEqual(apPrev.villaProof,villaProof);
const cruise='STR_PIRATE_CRUISE_DONE',cruiseDep='STR_LOC_PIRATE_CRUISE',cruiseScript='pirateCruise',books='STR_BOUNTY_HUNTING_PRIZE_WIZ_BOOKS',credit='STR_TROPHY_CREDIT_WIZ_BIZ',donate='STR_BOUNTY_HUNTING_DONATION_WIZ_BIZ',lib='STR_LIBER_OCCULTIS',g='STR_GLAMOUR';
const cs=topBlocks(fl,'type',cruiseScript)[0],cm=topBlocks(fl,'type',cruiseDep).find(b=>b.lines.includes('    raceWeights:')),cd=topBlocks(fl,'type',cruiseDep).find(b=>b.lines.includes('    data:'));
assert.deepEqual(cs.lines.slice(0,14),['  - type: pirateCruise','    missionWeights:','      0:','        STR_LOC_PIRATE_CRUISE: 100','    regionWeights:','      0:','        REGION_PIRATE_CRUISE: 100','    useTable: false','    executionOdds: 23','    researchTriggers:','      STR_BOUNTY_HUNTING_B_PASS: true','      STR_CONTACT_DR_WANG: true','    startDelay: 1000','    randomDelay: 40000']);
assert.deepEqual(cm.lines.slice(1,7),['    objective: 3','    spawnZone: 0','    raceWeights:','      0:','          STR_DEEP_ONE: 100','    waves: *dummyWave']);
assert(cd.lines.includes('    unlockedResearch: '+cruise)&&cd.lines.includes('    startingCondition: STR_STARCON_SEA_SURFACE')&&!cd.lines.some(x=>/^    nextStage:/.test(x)));
const cr=topBlocks(pl,'type','REGION_PIRATE_CRUISE')[0];assert(cr?.lines.includes('    missionZones:'));
const projectedA={...projectedVilla,missionResearchSources:{...projectedVilla.missionResearchSources},itemSupply:{...projectedVilla.itemSupply}};
const cruisePrior=projectedVilla.missionResearchSources[cruise]??[];projectedA.missionResearchSources[cruise]=[...cruisePrior.filter(x=>x.deployment!==cruiseDep),{deployment:cruiseDep,reward:'mission-success',startingCondition:'STR_STARCON_SEA_SURFACE',scripts:[{script:cruiseScript,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:23,monthWeights:[{month:0,weight:100}],researchPositive:['STR_BOUNTY_HUNTING_B_PASS','STR_CONTACT_DR_WANG'],researchNegative:[],itemPositive:[],itemNegative:[]}]}];
const recipeProofs=[];
for(const [id,input,n] of [[books,credit,1000],[apass,g,1600]]){
 const block=rawBlock(id,true);assert.deepEqual(block.lines,['  - name: '+id,'    category: STR_TROPHIES','    requires:','      - '+id+'_PREQ','    space: 0','    time: 5','    cost: 0','    requiredItems:','      '+input+': '+n,'    refund: true']);
 const old=projectedA.itemSupply[id]??{},r={id,requires:[id+'_PREQ'],requiresBaseFunc:[],requiredItems:{[input]:n},cost:0,quantity:1,implicit:true},existing=(old.manufacture??[]).find(x=>x.id===id);assert(projectedA.sourceItemIds.has(id));
 if(existing){for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(existing[k],r[k]);}else projectedA.itemSupply[id]={...old,exists:true,manufacture:[...(old.manufacture??[]),r]};recipeProofs.push({block,added:!existing,recipe:r});
}
const donationBlock=rawBlock(donate,true);assert.deepEqual(donationBlock.lines,['  - name: '+donate,'    category: STR_TROPHIES','    requires:','      - STR_CUSTOMER_WIZ_BIZ','    space: 0','    time: 5','    cost: 0','    requiredItems:','      STR_LIBER_OCCULTIS: 1','    producedItems:','      STR_TROPHY_CREDIT_WIZ_BIZ: 500','    refund: true']);
const dr={id:donate,requires:['STR_CUSTOMER_WIZ_BIZ'],requiresBaseFunc:[],requiredItems:{[lib]:1},cost:0,quantity:500,implicit:false},oldc=projectedA.itemSupply[credit]??{},ec=(oldc.manufacture??[]).find(x=>x.id===donate);if(ec){for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(ec[k],dr[k]);}else{assert(projectedA.sourceItemIds.has(credit));projectedA.itemSupply[credit]={...oldc,exists:true,manufacture:[...(oldc.manufacture??[]),dr]};}
const apProof={cruise:{script:cs,mission:cm,deployment:{line:cd.line,lines:cd.lines.slice(0,cd.lines.indexOf('    data:'))},region:cr,prior:cruisePrior},recipeProofs,donationBlock,donationAdded:!ec};
const apScope=digest({prior:villaScope,projection:scope(projectedA),apProof});

const gatePrevBytes=local('forward-main-apass-gates-result.json'),gatePrev=JSON.parse(gatePrevBytes);
assert.equal(sha(gatePrevBytes),'5e778655451f2786e84aefc1105d7056c685e146d8e98bab15a8a4769ed1914d');assert(gatePrev.independentReplay);assert.equal(gatePrev.scope,apScope);assert.deepEqual(gatePrev.apProof,apProof);
const exp='STR_EXPEDITION_RESEARCH',debrief='STR_EXPEDITION_DEBRIEF',reports='STR_EXPEDITION_REPORTS',wander='STR_WANDERER_VICTIM',scroll='STR_SCROLL_E4',altarGate='STR_MISSION_LOKNAR_ALTAR',emGate='STR_MISSION_PIR_EMANSION';
const countries=['STR_LATIN_EMPIRE','STR_VENEZUELA','STR_TURAN','STR_JAPAN'];
const eitem=topBlocks(rr,'type',exp)[0],er=rawBlock(debrief,true),rep=rawBlock(reports);assert(eitem.lines.includes('    costBuy: 50000')&&eitem.lines.includes('      - STR_EXPEDITION_RESEARCH_INCOMPLETE'));assert(er.lines.includes('      STR_EXPEDITION_RESEARCH: 1')&&er.lines.includes('      STR_EXPEDITION_REPORTS: 1')&&er.lines.includes('      - [2, {STR_WANDERER_VICTIM: 1}]'));assert(countries.every(id=>rep.lines.includes('      - '+id)));
const altarScript=topBlocks(fl,'type','loknarAltar')[0],altarDep=topBlocks(fl,'type','STR_LOC_LOKNAR_ALTAR').find(b=>b.lines.includes('    data:')),altarMap=topBlocks(ml,'type','CAVE_ALTAR_D')[0],altarTerrain=topBlocks(pl,'name','LOKNAR_ALTAR_CAVES')[0];
assert(altarScript.lines.includes('      '+altarGate+': true')&&altarScript.lines.includes('    executionOdds: 33'));assert(altarDep.lines.includes('      - CAVES_ALTAR_D'));assert(topBlocks(pl,'name','CAVES_ALTAR_D')[0].lines.includes('    script: CAVE_ALTAR_D'));assert(altarMap.lines.includes('      terrain: LOKNAR_ALTAR_CAVES'));const ai=altarTerrain.lines.indexOf('      - name: LOKNARALTAR_04');assert.deepEqual(altarTerrain.lines.slice(ai,ai+6),['      - name: LOKNARALTAR_04','        width: 20','        length: 20','        items:','          STR_SCROLL_E4:','            - [8, 9, 2]']);
const emScript=topBlocks(fl,'type','emansionRobbery')[0],emDep=topBlocks(fl,'type','STR_LOC_EMANSION').find(b=>b.lines.includes('    data:')),emMap=topBlocks(ml,'type','EMANSION')[0],emTerrain=topBlocks(pl,'name','EMANSION')[0];assert(emScript.lines.includes('      '+emGate+': true')&&emScript.lines.includes('    executionOdds: 13'));assert(emDep.lines.includes('      - EMANSION'));assert(emMap.lines.includes('      groups: 7'));const ei=emTerrain.lines.indexOf('      - name: EMANS06');assert(ei>=0);const eb=emTerrain.lines.slice(ei,emTerrain.lines.findIndex((x,i)=>i>ei&&/^      - name: /.test(x)));assert(eb.includes('        groups: 7')&&eb.includes('          STR_LIBER_OCCULTIS:')&&eb.includes('            - [3, 2, 7]'));
const projectedR={...projectedA,itemSupply:{...projectedA.itemSupply}};
function path(script,mission,odds,gate,month){return {script,mission,deployment:mission,firstMonth:0,lastMonth:-1,executionOdds:odds,monthWeights:[{month,weight:100}],researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[]};}
function addMap(id,source){assert(projectedA.sourceItemIds.has(id));const old=projectedR.itemSupply[id]??{},m=old.mapLoot??{};projectedR.itemSupply[id]={...old,exists:true,mapLoot:{...m,sourceCount:(m.sources??[]).length+1,sources:[...(m.sources??[]),source]}};}
const scrollSource={placement:'fixedOnBlock',terrain:'LOKNAR_ALTAR_CAVES',block:'LOKNARALTAR_04',count:1,missionPaths:[path('loknarAltar','STR_LOC_LOKNAR_ALTAR',33,altarGate,43)]};
const bookSource={placement:'fixedOnBlock',terrain:'EMANSION',block:'EMANS06',count:1,missionPaths:[path('emansionRobbery','STR_LOC_EMANSION',13,emGate,43),path('emansionRobbery','STR_LOC_EMANSION',13,emGate,44)]};
addMap(scroll,scrollSource);addMap(lib,bookSource);
const supplyProof={eitem,er,rep,scroll:{source:scrollSource,script:altarScript,block:altarTerrain.lines.slice(ai,ai+6),map:altarMap},books:{source:bookSource,script:emScript,block:eb,map:emMap},rawPins:{factions:sha(factionRaw),planet:sha(planetRaw),maps:sha(mapRaw),piratez:sha(dRaw)}};
const supplyScope=digest({prior:apScope,projection:scope(projectedR),supplyProof});

const supplyPrevBytes=local('forward-main-apass-supply-result.json'),supplyPrev=JSON.parse(supplyPrevBytes);
assert.equal(sha(supplyPrevBytes),'3b7de432cef00c06d2284d4689bc0e76dbd34116a62224b3599188aeb849795a');assert(supplyPrev.independentReplay);assert.equal(supplyPrev.scope,supplyScope);assert.deepEqual(supplyPrev.supplyProof,supplyProof);
const oldCountryBytes=local('forward-month11-expedition-country-result.json'),oldCountry=JSON.parse(oldCountryBytes);assert.equal(sha(oldCountryBytes),'a4118738eb74db135642757c8f337c2363a505b8613e438d59bb17e91673e9d8');
const nativeProductionPath='src/Savegame/Production.cpp',nativeProduction=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+nativeProductionPath+'?ref='+nativeRef)),npBytes=Buffer.from(nativeProduction.content,'base64');assert.equal(hash(npBytes),nativeProduction.sha);
const npText=npBytes.toString('utf8');for(const t of ['for (const auto& i : _rules->getProducedItems())','// Random manufacture','int roll = RNG::generate(1, totalWeight);','for (const auto& i : itemSet.second)','b->getStorageItems()->addItem(i.first, i.second);'])assert(npText.includes(t),t);
const countryProof={priorBundleSha:sha(oldBundleResultBytes),priorCountrySha:sha(oldCountryBytes),bundleProof,campaignHandlerSha:sha(bundleEngine),nativeProduction:{ref:nativeRef,blob:nativeProduction.sha,sha256:sha(npBytes)},reportRule:rep,purchaseRule:eitem};
const projectedCountry={...projectedR,productionBundleProof:bundleProof};
const countryScope=digest({prior:supplyScope,countryProof});

const countryPrevBytes=local('forward-main-apass-countries-result.json'),countryPrev=JSON.parse(countryPrevBytes);assert.equal(sha(countryPrevBytes),'14da80f8d08aece41db04cc056320bb2afd8c627c7f552517a1aa61eaed98388');assert(countryPrev.independentReplay);assert.equal(countryPrev.scope,countryScope);assert.deepEqual(countryPrev.countryProof,countryProof);

const stockAuditBytes=local('forward-main-glamour-stock-audit.json'),stockAudit=JSON.parse(stockAuditBytes);assert.equal(sha(stockAuditBytes),'eeedebfe9843c9c0de9f1c19d03a4bb4a708ac99f1403e232517008459a0c39c');assert.equal(stockAudit.world,countryPrev.summary.finalWorldDigest);
const noble='STR_HUMAN_NOBLEWOMAN',silk='STR_SPIDER_SILK',dancer='STR_DANCER_SLAVE',sed='STR_HUMAN_NOBLEWOMAN_SEDUCE',event='STR_TROUBLESEEKING_ENEMY';
const sedRaw=rawBlock(sed,true);assert.deepEqual(sedRaw,stockAudit.recipe);const inputs={[noble]:1,[silk]:4},outputs={STR_GOVT_CORPSE:3,STR_LINGERIE:3,STR_PORN:6,[g]:15,[dancer]:1};
const sedRow={id:sed,requires:[noble,'STR_HIDDEN_DESIRES'],requiresBaseFunc:[],requiredItems:inputs,cost:0,quantity:1,implicit:false};
const projectedG={...projectedCountry,itemSupply:{...projectedCountry.itemSupply}};
const cpG=await import(root+'actual/public/soldiers/modern/campaign-proof.js');const origOutput=cpG.indexedFixedProduction(projectedCountry,sed);
assert.deepEqual(origOutput,{[g]:15,STR_LINGERIE:3,STR_GOVT_CORPSE:3,STR_PORN:6});assert(projectedG.sourceItemIds.has(dancer));const oldD=projectedG.itemSupply[dancer]??{};assert(!(oldD.manufacture??[]).some(x=>x.id===sed));projectedG.itemSupply[dancer]={...oldD,exists:true,manufacture:[...(oldD.manufacture??[]),sedRow]};
assert.deepEqual(cpG.indexedFixedProduction(projectedG,sed),outputs);
const eventBytes=readFileSync(rawRoot+'/Piratez_Events.rul'),eventLines=eventBytes.toString('utf8').split(/\r?\n/),erow=topBlocks(eventLines,'name',event)[0];
const pool=erow.lines.find(x=>x.startsWith('    randomItemList: [')).split('[')[1].split(']')[0].split(', ');assert.equal(pool.length,73);assert.equal(pool.filter(x=>x===noble).length,1);assert(erow.lines.includes('    timer: 60')&&erow.lines.includes('    timerRandom: 43400'));
const slots=['STR_CAPTAIN_JACKDUMB_EVENTS_1','STR_CAPTAIN_JACKDUMB_EVENTS_2','STR_CAPTAIN_JACKDUMB_EVENTS_3','STR_TROUBLESEEKING_2','STR_TROUBLESEEKING_3'];const slotRaw=slots.map(id=>topBlocks(eventLines,'type',id)[0]);assert(slotRaw.every(Boolean));assert(slotRaw[0].lines.includes('        '+event+': 50'));assert(slotRaw[1].lines.includes('    eventWeights: *JackdumbEvents')&&slotRaw[2].lines.includes('    eventWeights: *JackdumbEvents'));assert(slotRaw.slice(3).every(b=>b.lines.includes('        '+event+': 50')&&b.lines.includes('    executionOdds: 23')));
const bp=topBlocks(fl,'type',noble).find(b=>b.lines.includes('    costBuy: 1600000')),sp=topBlocks(rr,'type',silk)[0];assert(bp.lines.includes('      - STR_BOUNTY_HUNTING_PRIZE_SAYA')&&sp.lines.includes('    costBuy: 12000')&&sp.lines.includes('      - STR_CONTACT_MAGIC_SHOP'));
const monthlyNative={};for(const [file,checks] of Object.entries({'src/Savegame/Base.cpp':['totalCost += ruleItem->getMonthlySalary() * storeItem.second;'],'src/Mod/RuleItem.cpp':['int sellPriceCoefficient = save->getSellPriceCoefficient();','adjusted = ModScript::scriptFunc2<ModScript::SellCostItem>']})){const r=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/'+file+'?ref='+nativeRef)),b=Buffer.from(r.content,'base64');assert.equal(hash(b),r.sha);for(const t of checks)assert(b.toString('utf8').includes(t));monthlyNative[file]={blob:r.sha,sha256:sha(b),checks};}
const gProof={sedRaw,origOutput,outputs,inputs,erow,slotRaw,eventSha:sha(eventBytes),buyRaw:[bp,sp],monthlyNative};
const gScope=digest({prior:countryScope,projection:scope(projectedG),gProof});

{
const passPrevBytes=local('forward-main-glamour-apass-result.json'),passPrev=JSON.parse(passPrevBytes);assert.equal(sha(passPrevBytes),'323208b22e4d9c2fd546794eef0d7b8c8274500b12126dd282cf8f9bbe459c82');assert(passPrev.independentReplay);assert.equal(passPrev.scope,gScope);assert.deepEqual(passPrev.gProof,gProof);
const mage2='STR_NAZI_MAGE',urn2='STR_JADE_URN',high2='STR_LOC_HIGH_CASTLE',script2='manFromHighCastle';
const hs=topBlocks(fl,'type',script2)[0],hm=topBlocks(fl,'type',high2).find(b=>b.lines.includes('    raceWeights:')),hd=topBlocks(fl,'type',high2).find(b=>b.lines.includes('    data:'));
assert(hs.lines.includes('    executionOdds: 18')&&hs.lines.includes('      '+apass+': true')&&hs.lines.includes('        '+high2+': 100'));assert.deepEqual(hs.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      '+apass+': true']);assert(!hs.lines.some(x=>/^    (firstMonth|lastMonth|maxRuns|itemTriggers):/.test(x)));
assert.deepEqual(hm.lines.slice(1,12),['    objective: 3','    spawnZone: 1','    raceWeights:','      0:','          STR_NAZIS: 100','    waves:','      - ufo: STR_LOC_HIGH_CASTLE','        count: 1','        trajectory: CA_SPAWN','        timer: 1000','        objective: true']);
assert(hd.lines.includes('      - WHITE_CASTLE'));const rankIndex=hd.lines.indexOf('      - alienRank: 14');assert.deepEqual(hd.lines.slice(rankIndex,rankIndex+5),['      - alienRank: 14','        lowQty: 1','        highQty: 1','        dQty: 0','        percentageOutsideUfo: 0']);const rankRow=hd.lines.slice(0,rankIndex+1).filter(x=>/^      - alienRank: /.test(x)).length;
const nrace=topBlocks(fl,'id','STR_NAZIS')[0],members=nrace.lines.filter(x=>/^      - STR_/.test(x)).map(x=>x.trim().slice(2).split(/\s+/)[0]);assert.equal(members[14],mage2);
const live=topBlocks(fl,'type',mage2).find(b=>b.lines.includes('    liveAlien: true')),unit=topBlocks(fl,'type',mage2).find(b=>b.lines.includes('    race: STR_NAZIS'));assert(live.lines.includes('    recover: true')&&unit);
const white=topBlocks(pl,'name','WHITE_CASTLE')[0],wm=topBlocks(ml,'type','WHITE_CASTLE')[0];assert(white.lines.includes('    script: WHITE_CASTLE'));const bi=white.lines.indexOf('      - name: WHITECASTLE_04');const urnBlock=white.lines.slice(bi,bi+20);assert.deepEqual(urnBlock.slice(0,5),['      - name: WHITECASTLE_04','        width: 30','        length: 30','        groups: [5]','        items:']);assert.equal(urnBlock[5],'          STR_JADE_URN:');assert.equal(urnBlock.slice(6).filter(x=>/^            - \[/.test(x)).length,14);const wi=wm.lines.indexOf('      groups: 5');assert.deepEqual(wm.lines.slice(wi-1,wi+4),['    - type: addBlock','      groups: 5','      size: 3','      rects:','        - [0, 0, 3, 3]']);
const path2={deployment:high2,mission:high2,script:script2,race:'STR_NAZIS',wave:1,firstMonth:0,lastMonth:-1,executionOdds:18,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[apass],researchNegative:[],itemPositive:[],itemNegative:[]};
const capture2={placement:'deploymentLiveCapture',count:1,oncePerCampaign:true,captureUnit:mage2,captureRank:14,deployment:high2,deploymentRow:rankRow,missionPaths:[path2]};
const urnSource2={placement:'fixedOnBlock',count:14,terrain:'WHITE_CASTLE',block:'WHITECASTLE_04',missionPaths:[{...path2,monthWeights:[{month:48,weight:100}]}]};
const projectedHigh={...projectedG,itemSupply:{...projectedG.itemSupply}};
for(const [id,source] of [[mage2,capture2],[urn2,urnSource2]]){assert(projectedG.sourceItemIds.has(id));const old=projectedHigh.itemSupply[id]??{},m=old.mapLoot??{};projectedHigh.itemSupply[id]={...old,exists:true,mapLoot:{...m,sourceCount:(m.sources??[]).length+1,sources:[...(m.sources??[]),source]}};}
const highProof={script:hs,mission:hm,rank:{line:hd.line+rankIndex,row:rankRow,lines:hd.lines.slice(rankIndex,rankIndex+5)},race:nrace,live,unit:{line:unit.line,lines:unit.lines.slice(0,5)},urnBlock,selector:wm.lines.slice(wi-1,wi+4),capture2,urnSource2,assumptionPolicy:'User permits nonzero RNG success and sufficient research/manufacture time; all gates and stock conserved; distinct conditional mission months.'};
const highScope=digest({prior:gScope,projection:scope(projectedHigh),highProof});

{
const highPrevBytes=local('forward-main-high-castle-result.json'),highPrev=JSON.parse(highPrevBytes);assert.equal(sha(highPrevBytes),'48d5a21b22f9e46df937d2a50ba879bec76ad6c9d3988406a5040c818e584a49');assert(highPrev.independentReplay);assert.equal(highPrev.scope,highScope);assert.deepEqual(highPrev.highProof,highProof);
const a40='STR_DOCTOR_X_A40',a60='STR_DOCTOR_X_A60',marry='STR_MARRY_DR_X',g129='STR_GDX_129',ring='STR_RING',land='STR_LAND_DEED';
const mr=rawBlock(marry,true);assert.deepEqual(mr.lines,['  - name: STR_MARRY_DR_X','    category: STR_SPECIAL_PROJECT','    requiresBaseFunc: [CULT]','    requires:','      - STR_GDX_065','    space: 0','    time: 2000','    cost: 100000','    requiredItems:','      STR_DOCTOR_X_A40: 1','      STR_RING: 1','    producedItems:','      STR_DOCTOR_X_A60: 1','      STR_LAND_DEED: 1','      STR_GLAMOUR: 100','    refund: true']);
const a60raw=rawBlock(a60);assert(a60raw.lines.includes('    needItem: true')&&a60raw.lines.includes('      STR_GDX_129_PREQ:')&&a60raw.lines.includes('        - STR_GDX_129')&&a60raw.lines.includes('    spawnedItem: STR_PILLOW_BOOK'));assert.deepEqual(rules[a60].getOneFreeProtected.STR_GDX_129_PREQ,[g129]);assert(!rules[a60].destroyItem);
const pA60={...projectedHigh,itemSupply:{...projectedHigh.itemSupply}};
const originalOutput=cpG.indexedFixedProduction(projectedHigh,marry),expectedOutput={[a60]:1,[land]:1,[g]:100};
for(const [id,quantity] of Object.entries(expectedOutput)){assert(pA60.sourceItemIds.has(id));const old=pA60.itemSupply[id]??{},existing=(old.manufacture??[]).find(x=>x.id===marry);const recipe={id:marry,requires:['STR_GDX_065'],requiresBaseFunc:['CULT'],requiredItems:{[a40]:1,[ring]:1},cost:100000,quantity,implicit:false};if(existing){for(const k of Object.keys(recipe).filter(k=>k!=='implicit'))assert.deepEqual(existing[k],recipe[k]);}else pA60.itemSupply[id]={...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]};}
assert.deepEqual(cpG.indexedFixedProduction(pA60,marry),expectedOutput);
const nativeD=JSON.parse(gh('repos/MeridianOXC/OpenXcom/contents/src/Battlescape/DebriefingState.cpp?ref='+nativeRef)),nativeDB=Buffer.from(nativeD.content,'base64');assert.equal(hash(nativeDB),nativeD.sha);const nt=nativeDB.toString('utf8');assert(nt.includes('if (rule->isRecoverable() && !bi->getXCOMProperty())')&&nt.includes('addItemsToBaseStores(corpseUnit->getArmor()->getCorpseGeoscape(), base, 1, true);'));
const branchProof={mr,a60raw,originalOutput,expectedOutput,nativeDebrief:{blob:nativeD.sha,sha256:sha(nativeDB),limitation:'Corpse recovery requires recoverable non-XCOM-property body and corpseGeo mapping; transformed player vehicle eligibility not established.'}};
const branchScope=digest({prior:highScope,projection:scope(pA60),branchProof});

{
const prevBytes=local('forward-main-a60-alternate-result.json'),prev=JSON.parse(prevBytes);assert.equal(sha(prevBytes),'214e78a4ac7bf3b7f70fc22039bd98ec1fe5c2da07dfb2cebd69637635743a93');assert(prev.independentReplay);assert.equal(prev.scope,branchScope);assert.deepEqual(prev.branchProof,branchProof);
const full=[...a.route.steps,...prev.route],q=fast.restoreForwardSession(pA60,{...a.route,steps:full});assert.equal(q.actionCount(),3233);assert.equal(q.current().researched.size,2297);assert.equal(digest(q.current()),prev.summary.finalWorldDigest);
const initial=q.current(),protectedIds=[...initial.researched].filter(id=>active(initial,id)),stock=id=>q.current().items[id]||0,logs=[];
const safe=w=>!w.pendingFree&&protectedIds.every(id=>active(w,id))&&initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k));
function act(step,tag,want=true,target=null){const mark=q.actionCount(),h=digest(q.current()),r=q.append(step);let ok=r.ok,reason=r.reason??null,choices=null;if(ok&&q.current().pendingFree){const t=q.current().pendingFree;choices=[...t.choices];ok=false;for(const id of target?[target]:t.choices.filter(x=>!q.current().disabled.has(x))){const n=q.actionCount(),f=q.append({type:'freeResearch',source:t.source,research:id,assumeOutcome:t.choices.length>1});if(f.ok&&safe(q.current())){ok=true;break;}while(q.actionCount()>n)q.undo();}if(!ok)reason='unresolved free award';}else if(ok&&target&&!active(q.current(),target)){ok=false;reason='target missing';}if(ok&&!safe(q.current())){ok=false;reason='protected state loss';}if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}logs.push({tag,step,ok,reason,choices,added:q.actionCount()-mark});console.log('STEP '+JSON.stringify(logs.at(-1)));assert.equal(ok,want,tag+': '+reason);return ok;}

const evIds=['STR_GDX_150','STR_GDX_113','STR_GDX_114'],eventProof=evIds.map(id=>({id,script:topBlocks(eventLines,'type',id)[0],event:topBlocks(eventLines,'name',id)[0]}));
assert(eventProof.every(x=>x.event.lines.includes('    researchList: ['+x.id+']')&&x.script.lines.includes('    executionOdds: 100')&&x.script.lines.includes('       STR_DOCTOR_X_A60: true')));
const ids=[...evIds,'STR_SHADOWREALM','STR_ANG_010','STR_ANG_007','STR_ZOMBIE_DREAMS','STR_GDX_115','STR_GDX_117A','STR_CORPSE_DOCTOR_X_SORCERESS','STR_GDX_117','STR_ZOMBIE_CARRIE_TERRORIST','STR_VAMPIRE_ESSENCE','STR_ZOMBIE'];
const status=()=>ids.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:stock(id),missing:(rules[id]?.dependencies??[]).filter(k=>!active(q.current(),k))}));
const before=status();console.log('BEFORE '+JSON.stringify(before));
const planner=await import(root+'actual/public/soldiers/modern/logical-research-route.js'),probes=[];
function issue(trial,mark){const route=trial.exportRoute().steps,seen=new Set();let month=0;for(let i=0;i<route.length;i++){const st=route[i];if(st.type==='advanceMonth')month=st.month;if(st.type==='eventResearch'||st.type==='eventItem'){const key=month+':'+st.script;if(i>=mark&&seen.has(key))return 'duplicate monthly script';seen.add(key);}}return !safe(trial.current())?'protected conflict':route.slice(mark).some(x=>x.type==='externalInputs'&&((Object.keys(x.items||{}).length&&!x.mapLootEvidence)||Number(x.funds||0)>0))?'unproven input':null;}
function plan(id){if(active(q.current(),id)||q.current().disabled.has(id))return;const mark=q.actionCount(),h=digest(q.current());const r=planner.produceLogicalResearchRoute(id,pA60,{newSession:()=>q,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,preferMapLootEvidence:true,maxAttempts:180,maxVisits:700,maxDepth:18,maxMethods:14,maxDependencyOrders:2,maxChoiceRetries:1,deadlineMs:Date.now()+3500,retainChoicePoints:true,preferOpen:protectedIds,preserveStockResearch:protectedIds,completionIssue:trial=>issue(trial,mark)});const ok=r.kind==='conditional-replayed'&&active(q.current(),id)&&!issue(q,mark);if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}probes.push({id,ok,kind:r.kind,reason:r.reason??null,added:q.actionCount()-mark});console.log('PROBE '+JSON.stringify(probes.at(-1)));}
act({type:'advanceMonth',month:49},'month49');
if(!active(q.current(),evIds[0]))act({type:'eventResearch',research:evIds[0],event:evIds[0],script:evIds[0],assumeOutcome:true},'GDX150',true);
for(const id of ['STR_SHADOWREALM','STR_ANG_010'])plan(id);
for(const id of evIds.slice(1)){if(active(q.current(),id))continue;const p=eventProof.find(x=>x.id===id).script;const gates=p.lines.filter(x=>/^       STR_.*: true$/.test(x)).map(x=>x.trim().split(':')[0]).filter(x=>x!==a60);if(gates.every(k=>active(q.current(),k)))act({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true},'event:'+id,true);}
if(active(q.current(),'STR_GDX_114')&&!active(q.current(),'STR_GDX_115'))act({type:'repeatResearch',id:a60,assumeAvailability:true},'protected:GDX115',true,'STR_GDX_115');
const carrie='STR_ZOMBIE_CARRIE_TERRORIST',extract='STR_ZOMBIE_CARRIE_TERRORIST_EXTRACTION',essence='STR_VAMPIRE_ESSENCE',monster='STR_GDX_EVENT_MONSTER_IN_MY_BED',lady='STR_GDX_EVENT_ROMANCE_1_LADY';
const eproof=topBlocks(eventLines,'name',monster)[0],lproof=topBlocks(eventLines,'type',lady)[0],extractRaw=rawBlock(extract,true);assert(eproof.lines.some(x=>x.includes('randomItemList:')&&x.includes(carrie))&&lproof.lines.includes('        '+monster+': 75')&&lproof.lines.includes('       '+a60+': true'));assert(extractRaw.lines.includes('      '+essence+': 1')&&extractRaw.lines.includes('      '+carrie+': 1'));
const rec=(pA60.itemSupply[essence]?.manufacture??[]).find(x=>x.id===extract);console.log('EXTRACT '+JSON.stringify(rec));if(rec&&(rec.requires??[]).every(id=>active(q.current(),id))&&(rec.requiresBaseFunc??[]).every(id=>q.current().baseFunctions.has(id))&&!stock(essence)){
 if(!stock(carrie)){const m=q.current().month+1;act({type:'advanceMonth',month:m},'month:'+m);const idx=q.actionCount();act({type:'eventItem',event:monster,script:lady,assumeOutcome:true},'carrie-event');const r=q.itemRewards(carrie).find(x=>x.step.sourceIndex===idx&&x.step.source===monster);assert(r);act(r.step,'carrie-receipt');}
 const n=stock(essence),c=stock(carrie);act({type:'manufacture',item:essence,recipe:extract,count:1},'extract-essence');assert.equal(stock(essence),n+1);assert.equal(stock(carrie),c-1);
}
const final=q.current(),route=q.exportRoute().steps;assert(safe(final));const proof={eventProof,eproof,lproof,extractRaw};const newScope=digest({prior:branchScope,proof});const summary={priorActions:3233,priorResearch:2297,actions:q.actionCount(),research:final.researched.size,added:[...final.researched].filter(id=>!initial.researched.has(id)).sort(),lost:protectedIds.filter(id=>!active(final,id)),goals:goals.filter(id=>active(final,id)),month:final.month,finalWorldDigest:digest(final),funds:final.funds,actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={schema:'XPZ_A_MAIN_A60_EVENT_GATES_V1',priorSha:sha(prevBytes),scope:newScope,proof,before,after:status(),summary,logs,probes,route:route.slice(a.route.steps.length),newSuffix:route.slice(3233),sourceBlobs:Object.fromEntries(pins)};
writeFileSync(new URL('forward-main-a60-event-gates-pending.json',import.meta.url),JSON.stringify({...report,independentReplay:false},null,2)+'\n',{flag:'wx'});console.log('EXECUTED '+JSON.stringify(summary));
const verify=fast.restoreForwardSession(pA60,{...a.route,steps:route});assert.equal(digest(verify.current()),digest(final));report.independentReplay=true;writeFileSync(new URL('forward-main-a60-event-gates-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify({summary,after:status(),probes}));
}
}
}
}
