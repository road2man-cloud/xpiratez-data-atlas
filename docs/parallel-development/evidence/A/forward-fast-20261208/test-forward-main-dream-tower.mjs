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
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},load(url,c,next){if(!url.startsWith(root))return next(url,c);const [mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-a-forward-v2-virtual/'.length)).split('/');assert(modes.includes(mode));const p=parts.join('/');return {format:'module',source:mode!=='old'&&p===corePath?local('forward-core-v4.js'):mode!=='old'&&p==='public/research-v2/forward/mission-recovery-v1.mjs'?local('mission-recovery-v1.mjs'):mode!=='old'&&p===frontierPath?local('incremental-lab-frontier-v3.mjs'):effective(p),shortCircuit:true}}});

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
const full=[...a.route.steps,...latestW.route],q=fast.restoreForwardSession(projectedDream,{...a.route,steps:full});assert.equal(q.actionCount(),3111);assert.equal(q.current().researched.size,2227);assert.equal(digest(q.current()),latestW.summary.finalWorldDigest);
const initial=q.current(),protectedIds=[...initial.researched].filter(id=>active(initial,id)),logs=[],stock=id=>q.current().items[id]||0;
const safe=w=>!w.pendingFree&&protectedIds.every(id=>active(w,id))&&initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k));
function attempt(step,tag,want){const mark=q.actionCount(),h=digest(q.current()),r=q.append(step);let ok=r.ok,reason=r.reason??null;if(ok&&q.current().pendingFree){const t=q.current().pendingFree;ok=false;for(const id of t.choices.filter(x=>!q.current().disabled.has(x))){const n=q.actionCount(),f=q.append({type:'freeResearch',source:t.source,research:id,assumeOutcome:t.choices.length>1});if(f.ok&&safe(q.current())){ok=true;break;}while(q.actionCount()>n)q.undo();}if(!ok)reason='free token unresolved';}if(ok&&!safe(q.current())){ok=false;reason='unexpected active loss';}if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}logs.push({tag,step,ok,reason,added:q.actionCount()-mark});console.log('STEP '+JSON.stringify(logs.at(-1)));if(want!==undefined)assert.equal(ok,want,tag+': '+reason);return ok;}
const {applyMissionRecovery,dreamTowerReceiptKey}=await import(root+'actual/public/research-v2/forward/mission-recovery-v1.mjs');
const step={type:'missionRecovery',mission,script,month:38,receiptKey:dreamTowerReceiptKey,assumeOutcome:true,assumeFullVictory:true,assumeIntactRecovery:true,assumeTransport:true};
assert.equal(initial.month,37);assert(active(initial,gate));attempt(step,'reject-wrong-month',false);
attempt({type:'advanceMonth',month:38},'month38',true);
const bad=structuredClone(q.current());bad.researched.delete(gate);assert(!applyMissionRecovery(bad,step,projectedDream).ok);
assert(!applyMissionRecovery(q.current(),step,projectedWiz).ok);
attempt({...step,items:{[bio]:99}},'reject-injected-items',false);attempt({...step,assumeFullVictory:false},'reject-no-full-victory',false);
const bStocks=Object.fromEntries(Object.keys(proof.items).map(id=>[id,stock(id)])),f0=q.current().funds;attempt(step,'dream-tower-full-victory',true);for(const id of Object.keys(proof.items))assert.equal(stock(id),bStocks[id]+1);assert.equal(q.current().funds,f0);attempt(step,'reject-duplicate',false);
const dup=structuredClone(q.current());dup.month=39;assert(!applyMissionRecovery(dup,{...step,month:39},projectedDream).ok);
for(const id of [med,mc,ac,bio,'STR_DREAM_SEED','STR_TEC_177'])if(!active(q.current(),id)){const n=stock(id);if(attempt({type:'research',id},'research:'+id,true)&&rules[id].destroyItem)assert.equal(stock(id),n-1);}
const targets=[gate,med,mc,ac,bio,'STR_DREAM_SEED','STR_TEC_177','STR_TEC_180_PREQ','STR_TEC_081','STR_TEC_180','STR_TEC_182_PREQ','STR_TEC_182','STR_TEC_109_PREQ2','STR_TEC_109_PREQ','STR_TEC_109','STR_TEC_110','STR_TEC_183_DEP','STR_TEC_190'];
const status=()=>targets.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:stock(id),missing:(rules[id]?.dependencies??[]).filter(k=>!active(q.current(),k)),functions:(rules[id]?.requiresBaseFunc??[]).filter(k=>!q.current().baseFunctions.has(k)),rule:rules[id]}));
const idx=fast.makeForwardIndex(projectedDream);console.log('POST_DREAM '+JSON.stringify(status()));
if(!active(q.current(),'STR_TEC_180')&&active(q.current(),'STR_TEC_180_PREQ')&&active(q.current(),'STR_TEC_081')){
 attempt({type:'advanceMonth',month:39},'tec180-next-month',true);
 const grant=fast.forwardGrantCandidates(idx,q.current(),{researchId:'STR_TEC_180'}).find(x=>x.step?.event==='STR_TEC_180'&&x.step?.script==='STR_TEC_180');
 if(grant)attempt(grant.step,'event:TEC180');
}
for(const id of ['STR_TEC_182','STR_TEC_109','STR_TEC_190'])if(!active(q.current(),id)&&!q.current().disabled.has(id)&&rules[id]?.dependencies.every(k=>active(q.current(),k)))attempt({type:'research',id},'research:'+id);
const final=q.current(),route=q.exportRoute().steps;assert(safe(final));const summary={priorActions:3111,priorResearch:2227,actions:q.actionCount(),research:final.researched.size,added:[...final.researched].filter(id=>!initial.researched.has(id)).sort(),lost:protectedIds.filter(id=>!active(final,id)),goals:goals.filter(id=>active(final,id)),month:final.month,finalWorldDigest:digest(final),funds:final.funds,states:status(),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={schema:'XPZ_A_MAIN_DREAM_TOWER_V1',priorSha:sha(latestWBytes),priorScope:latestW.scope,scope:dreamScope,evidence,summary,logs,route:route.slice(a.route.steps.length),newSuffix:route.slice(3111),sourceBlobs:Object.fromEntries(pins),codePins:{core:sha(local('forward-core-v4.js')),adapter:sha(local('mission-recovery-v1.mjs'))}};
writeFileSync(new URL('forward-main-dream-tower-pending.json',import.meta.url),JSON.stringify({...report,independentReplay:false},null,2)+'\n',{flag:'wx'});console.log('EXECUTED '+JSON.stringify(summary));
const verify=fast.restoreForwardSession(projectedDream,{...a.route,steps:route});assert.equal(digest(verify.current()),digest(final));report.independentReplay=true;writeFileSync(new URL('forward-main-dream-tower-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify({summary,logs}));
}
