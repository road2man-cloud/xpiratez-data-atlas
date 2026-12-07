// XPZ-C-0001 rev52: independent producer and effective projection identity review.
// No full candidate replay; reuse exact previous virtual engines and a short fixture.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
const ref='e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b';
const pathOrigin='public/soldiers/modern/origin-witness.js';
const pathForward='public/research-v2/forward/forward-core.js';
const pathSupply='public/soldiers/modern/specimen-supply.js';
const pins={[pathOrigin]:'ec0c405197f3ecdf476c0b046d04297541a4ef43',[pathForward]:'229444f907104e9767b6c16a2f77a59d1f44e639',[pathSupply]:'09d50354f298399314a1948975908f3ba3ba3820'};
const git=(...a)=>execFileSync('git',a,{maxBuffer:192*1024*1024});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const modules=new Map(),cache=new Map();
function bytes(p){if(!cache.has(p)){const h=git('rev-parse',ref+':'+p).toString().trim(),b=git('cat-file','blob',h);assert.equal(hash(b),h);if(pins[p])assert.equal(h,pins[p]);modules.set(p,h);cache.set(p,b);}return cache.get(p)}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
const original=bytes(pathOrigin).toString('utf8');
let proposal=replaceOnce(original,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
const proposedBytes=Buffer.from(proposal);
assert.equal(hash(proposedBytes),'3236dac8e093d8e27f8e482c24dc6f77b5bb888c');

const sha=b=>createHash('sha256').update(b).digest('hex');
const B='46c7d06b9b18536c4d72e919a211efe0e70b841f',reportBlob='7b6de4c255e9fb712990fb8ffc92467cb2b8fb12';
const reply=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+reportBlob],{maxBuffer:4*1024*1024}));
const reportBytes=Buffer.from(reply.content,'base64');assert.equal(hash(reportBytes),reportBlob);assert.equal(sha(reportBytes),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');
const report=JSON.parse(reportBytes);assert.equal(report.schema,'XPZ_B_GDX_RESIDENCE_PRINCESS_PROBE_V1');assert.equal(report.actualGameCertified,false);
const q=report.bountyProjection,{book,bounty:sword,trigger,successResearch:house,secondStage:stage,initialDeployment:canyon,script}=q;
const rawRoot='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/',nativeRoot='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/';
const rawPins={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',...report.source.rawPins};
const raw=Object.fromEntries(Object.entries(rawPins).map(([p,h])=>{const b=fs.readFileSync(rawRoot+p);assert.equal(sha(b),h,p);return [p,b.toString('utf8').replace(/\r\n/g,'\n')]}));
const native=Object.fromEntries(Object.entries(report.source.nativePins).map(([p,h])=>{const b=fs.readFileSync(nativeRoot+p);assert.equal(sha(b),h,p);return [p,b.toString('utf8').split(/\r?\n/)]}));
const nativeSlices={transition:native['Battlescape/BattlescapeState.cpp'].slice(3615,3635).join('\n'),deployment:native['Battlescape/BattlescapeGenerator.cpp'].slice(529,545).join('\n'),bounty:native['Battlescape/DebriefingState.cpp'].slice(2132,2160).join('\n'),defaults:native['Mod/AlienDeployment.cpp'].slice(32,39).join('\n'),recoverDefault:native['Mod/RuleItem.cpp'].slice(173,179).join('\n')};
assert.deepEqual(nativeSlices,report.nativeEvidence);
const exactBlock=(file,excerpt)=>assert(raw[file].includes(excerpt.trim()),file+' excerpt mismatch');
for(const [f,k] of [['Piratez_Factions.rul','rawResidence'],['Piratez_Factions.rul','rawCanyon'],['Piratez_Factions.rul','rawHouse'],['Piratez_Planet.rul','rawTerrain'],['Piratez_Mapscripts.rul','rawMapScript']])exactBlock(f,report.raw[k]);
assert.match(report.raw.rawCanyon,/nextStage: STR_LOC_GDX_HOUSE/);assert.match(report.raw.rawHouse,/unlockedResearch: STR_LOC_GDX_HOUSE_DONE\s*missionBountyItem: STR_FOWLER_SWORD/);assert(!/missionBountyItemCount:/.test(report.raw.rawHouse));
assert.match(report.raw.rawResidence,/researchTriggers:\s*STR_GDX_104: true\s*STR_LOC_GDX_HOUSE_DONE: false/);
assert.match(report.raw.rawTerrain,/STR_BOOK_OF_SORCERY:\s*- \[10, 9, 8\]/);assert.equal((report.raw.rawTerrain.match(/- \[10, 9, 8\]/g)||[]).length,1);
assert.match(report.raw.rawMapScript,/groups: 1\s*size: 3\s*executions: 1/);
const bPatch=Buffer.from(replaceOnce(replaceOnce(bytes(pathForward).toString('utf8'),report.patch.insertBefore,report.patch.scopedBounty),report.patch.keyOriginal,report.patch.scopedMapKey));
assert.equal(sha(bPatch),report.source.patchedGuardSha256);
const pathCampaign='public/soldiers/modern/campaign-proof.js';
assert.equal(hash(bytes(pathCampaign)),'fe6849c5eb7802b8632f236510f6779b066fedb8');
const supply=bytes(pathSupply).toString('utf8');
const bookPredicate=`const residenceBookReceipt=e=>e?.item==='STR_BOOK_OF_SORCERY'&&
 (e.placement??'fixedOnBlock')==='fixedOnBlock'&&e.terrain==='GDX_HOUSE'&&e.block==='GDX_HOUSE'&&
 e.deployment==='STR_LOC_GDX_HOUSE'&&e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'&&e.script==='gdxResidenceMission';
`;
let supplyProposal=replaceOnce(supply,'export function mapSpecimenClaimKey(e){',bookPredicate+'export function mapSpecimenClaimKey(e){');
supplyProposal=replaceOnce(supplyProposal,'(bounded||prisonDatabaseReceipt(e))?null:e?.month','(bounded||prisonDatabaseReceipt(e)||residenceBookReceipt(e))?null:e?.month');
const campaign=bytes(pathCampaign).toString('utf8');
const bountyAnchor='  if(!world.completedMissions)world.completedMissions=new Set();\n  world.completedMissions.add(step.deployment);';
const bountyPatch=`  // Scoped conditional residence victory only. The raw-backed projection is
  // required; other mission bounties remain outside this proposal.
  const residence=data.b35Residence;
  if(residence&&step.deployment==='STR_LOC_GDX_HOUSE'&&step.script==='gdxResidenceMission'&&step.research==='STR_LOC_GDX_HOUSE_DONE'){
    if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
      residence.initialDeployment!=='STR_LOC_GDX_CANYON_OF_DEATH'||residence.secondStage!==step.deployment||residence.script!==step.script||
      residence.trigger!=='STR_GDX_104'||residence.successResearch!==step.research||residence.bounty!=='STR_FOWLER_SWORD'||residence.book!=='STR_BOOK_OF_SORCERY'||residence.count!==1||
      script.initialDeployment!==residence.initialDeployment||JSON.stringify(script.nextStages)!==JSON.stringify([step.deployment])||
      JSON.stringify(script.researchPositive)!==JSON.stringify([residence.trigger])||JSON.stringify(script.researchNegative)!==JSON.stringify([step.research])||
      !data.sourceItemIds?.has(residence.bounty)||!world.researched.has(step.research))
      return fail('blocked','residence bounty provenance mismatch');
    const total=Number(world.items[residence.bounty]??0)+1;
    if(!Number.isSafeInteger(total)||total<1)return fail('blocked','residence bounty stock invalid');
    world.items[residence.bounty]=total;
    granted.notes=[...arr(granted.notes),'conditional atomic residence bounty: '+residence.bounty+' x1'];
  }
`+bountyAnchor;
const campaignProposal=Buffer.from(replaceOnce(campaign,bountyAnchor,bountyPatch));
const supplyBytes=Buffer.from(supplyProposal);

assert.equal(hash(supplyBytes),'24a4dd4aea710f5053cfe985ef149e1667488972');
assert.equal(hash(campaignProposal),'98891782f16e3c7723ac2e585fa6f93ccd525268');
const expectedMap={sourceCount:1,sources:[report.mapProjection],possiblyTruncated:false};
const expectedMission={deployment:stage,reward:'mission-success',startingCondition:'STR_STARCON_NOLANDTANKS',scripts:[report.missionProjection]};
const projectionIdentity={bounty:q,mission:[expectedMission],map:expectedMap};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const projectionDigest=sha(Buffer.from(JSON.stringify(stable(projectionIdentity))));
const projectionCheck=`
// Narrow immutable, raw-backed B35 projection bundle; no extrapolation to
// other missions, arbitrary months, or source versions. Object key ordering
// is immaterial; all array contents and relevant data fields must match.
const residenceExpected=${JSON.stringify(projectionIdentity)};
const residenceStable=x=>Array.isArray(x)?x.map(residenceStable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,residenceStable(x[k])])):x;
const residenceEqual=(a,b)=>JSON.stringify(residenceStable(a))===JSON.stringify(residenceStable(b));
export function residenceProjectionVerified(data){
 return data?.meta?.mod?.version==='v.o2'&&
 data?.meta?.source?.metadataSha256==='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'&&
 data.sourceItemIds instanceof Set&&data.sourceItemIds.has('STR_BOOK_OF_SORCERY')&&data.sourceItemIds.has('STR_FOWLER_SWORD')&&
 data.itemSupply?.STR_BOOK_OF_SORCERY?.exists===true&&
 residenceEqual(data.b35Residence,residenceExpected.bounty)&&
 residenceEqual(data.missionResearchSources?.STR_LOC_GDX_HOUSE_DONE,residenceExpected.mission)&&
 residenceEqual(data.itemSupply.STR_BOOK_OF_SORCERY.mapLoot,residenceExpected.map);
}
`;
let hardenedSupply=replaceOnce(supplyProposal,'export function mapSpecimenClaimKey(e){',projectionCheck+'export function mapSpecimenClaimKey(e){');
hardenedSupply=replaceOnce(hardenedSupply," const e=step.mapLootEvidence,entries=Object.entries(step.items||{});"," const e=step.mapLootEvidence,entries=Object.entries(step.items||{});\n if(e?.item==='STR_BOOK_OF_SORCERY'&&(data.meta?.mod?.version==='v.o2'||data.b35Residence!=null||e.deployment==='STR_LOC_GDX_HOUSE'||e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'||e.script==='gdxResidenceMission')&&(!residenceBookReceipt(e)||!residenceProjectionVerified(data)))\n  return {ok:false,reason:'residence projection package mismatch'};");
let hardenedCampaign=replaceOnce(campaignProposal.toString('utf8'),'const arr=x=>Array.isArray(x)?x:[];','import {residenceProjectionVerified} from "./specimen-supply.js?v=20261201-map-condition-1";\nconst arr=x=>Array.isArray(x)?x:[];');
hardenedCampaign=replaceOnce(hardenedCampaign,'function missionResearch(world,step,data){',"function missionResearch(world,step,data){\n  if((step.deployment==='STR_LOC_GDX_HOUSE'||step.research==='STR_LOC_GDX_HOUSE_DONE')&&\n     (step.deployment!=='STR_LOC_GDX_HOUSE'||step.script!=='gdxResidenceMission'||step.research!=='STR_LOC_GDX_HOUSE_DONE'||step.assumeOutcome!==true||!residenceProjectionVerified(data)))\n    return fail('blocked','residence projection package mismatch');");
const hardenedSupplyBytes=Buffer.from(hardenedSupply),hardenedCampaignBytes=Buffer.from(hardenedCampaign);
const root='file:///xpz-c-residence-admission/';
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},
load(url,c,next){if(!url.startsWith(root))return next(url,c);const [,mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-c-residence-admission'.length)).split('/');const p=parts.join('/');
 assert(['shared','hardened'].includes(mode));
 const source=p===pathOrigin?proposedBytes:p===pathSupply?(mode==='hardened'?hardenedSupplyBytes:supplyBytes):p===pathCampaign?(mode==='hardened'?hardenedCampaignBytes:campaignProposal):bytes(p);
 return {format:'module',source,shortCircuit:true};}});
const load=(m,p)=>import(root+m+'/'+p);
const engine={};for(const m of ['shared','hardened'])engine[m]={origin:await load(m,pathOrigin),forward:await load(m,pathForward),supply:await load(m,pathSupply),campaign:await load(m,pathCampaign)};
const rawBlob='270fd95ec03e1c8b64d6d538173afec6f86fb1ed',rawData=git('cat-file','blob',rawBlob);assert.equal(hash(rawData),rawBlob);const source=JSON.parse(rawData);
const actualRules=Object.fromEntries([trigger,house,book,sword].map(id=>[id,source.researchRules[id]]));assert(actualRules[house]&&actualRules[book].destroyItem&&actualRules[sword].destroyItem===false);
const originalMission=source.missionResearchSources[house].find(x=>x.deployment===stage);assert.deepEqual(originalMission.scripts,[]);
const catalog=JSON.parse(bytes('public/data/soldier-source-catalog.json'));assert(catalog.itemIds.includes(book)&&catalog.itemIds.includes(sword));
const data={meta:source.meta,researchRules:{...actualRules,[trigger]:{...actualRules[trigger],needItem:false,neededItem:null,cost:1}},transformations:[],profiles:[],originRows:[],sourceItemIds:new Set(catalog.itemIds),itemSupply:{[book]:{exists:true,mapLoot:{sourceCount:1,sources:[report.mapProjection],possiblyTruncated:false}},[sword]:{exists:true}},missionResearchSources:{[house]:[{...originalMission,scripts:[report.missionProjection],startingCondition:'STR_STARCON_NOLANDTANKS'}]},b35Residence:q};
const [bookStep,victory,studyBook,studySword]=report.suffix;
assert.equal(bookStep.mapLootEvidence.month,34);
const month=n=>({type:'advanceMonth',month:n});
const setup=[{type:'research',id:trigger},month(34),{type:'externalInputs',items:{},functions:['LIB'],funds:0,assumption:true,reason:'isolated fixture library precondition; not a candidate path'}];
const secondBook={...bookStep,mapLootEvidence:{...bookStep.mapLootEvidence,month:35}};
const stock=(w,id)=>Number(w.items[id]||0);
const checks=[],details={};
const accept=r=>{assert.equal(r.ok,true,r.reason);return r};
const deny=r=>{assert.equal(r.ok,false);return r};
const pass=(name,fn)=>{fn();checks.push(name);console.log('PASS '+name)};
const newSession=(m,d=data)=>{const s=engine[m].forward.newForwardSession(d);for(const x of setup)accept(s.append(x));return s};
const direct=(m,steps,d=data)=>engine[m].origin.replayOriginWitness([...setup,...steps],d);
const unchanged=(s,step)=>{const before=structuredClone(s.current()),route=s.exportRoute();const r=deny(s.append(step));assert.deepEqual(s.current(),before);assert.deepEqual(s.exportRoute(),route);return r};


const A='643ba2c3336c0e1344b461c2b42010d2a7f24940',main='e9fdaf74d337ea7e832b636bd5a256fa8d0ea60d';
const wf='.github/workflows/produce-soldier-chronology.yml',aTest='tools/test-parallel-XPZ-A-0003-residence-shared-integration.mjs';
const artifactEvidence=[];
function loadArtifact(pin){
 const zip=execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+pin.id+'/zip'],{maxBuffer:32*1024*1024,timeout:60000});
 const digest=createHash('sha256').update(zip).digest('hex');
 assert.equal(digest,pin.sha,'artifact '+pin.id+' digest');
 // Parse the ordinary ZIP central directory; no extraction onto disk.
 let end=-1;
 for(let q=zip.length-22;q>=Math.max(0,zip.length-65557);q--)if(zip.readUInt32LE(q)===0x06054b50&&q+22+zip.readUInt16LE(q+20)===zip.length){end=q;break}
 assert(end>=0,'zip EOCD');assert.equal(zip.readUInt16LE(end+4),0);assert.equal(zip.readUInt16LE(end+6),0);
 const count=zip.readUInt16LE(end+10),size=zip.readUInt32LE(end+12),offset=zip.readUInt32LE(end+16);
 assert(count>0&&count<100&&offset+size<=end);
 let pos=offset;const entries=[],reports=[];
 for(let n=0;n<count;n++){
  assert.equal(zip.readUInt32LE(pos),0x02014b50);
  const flags=zip.readUInt16LE(pos+8),method=zip.readUInt16LE(pos+10),compressed=zip.readUInt32LE(pos+20),plain=zip.readUInt32LE(pos+24);
  const nl=zip.readUInt16LE(pos+28),xl=zip.readUInt16LE(pos+30),cl=zip.readUInt16LE(pos+32),localOffset=zip.readUInt32LE(pos+42);
  const name=zip.toString('utf8',pos+46,pos+46+nl);pos+=46+nl+xl+cl;
  entries.push({name,bytes:plain});
  if(!name.endsWith('.json'))continue;
  assert(!(flags&1));assert(plain<64*1024*1024);
  assert.equal(zip.readUInt32LE(localOffset),0x04034b50);
  const start=localOffset+30+zip.readUInt16LE(localOffset+26)+zip.readUInt16LE(localOffset+28);
  assert(start+compressed<=offset);
  const chunk=zip.subarray(start,start+compressed),body=method===0?chunk:method===8?inflateRawSync(chunk,{maxOutputLength:64*1024*1024}):null;
  assert(body&&body.length===plain);
  const report=JSON.parse(body.toString('utf8'));
  if(report?.ok===true&&report.routes)reports.push({report,name,jsonSha256:createHash('sha256').update(body).digest('hex')});
 }
 assert.equal(pos,offset+size);assert.equal(reports.length,1,'expected single result report');
 const {report,name,jsonSha256}=reports[0];assert.equal(report.actualGameCertified,false);assert.equal(report.productionChanged,false);

 const evidence={id:pin.id,run:pin.run,zipSha256:digest,zipBytes:zip.length,name,jsonSha256,entries};
 artifactEvidence.push(evidence);console.log('ARTIFACT '+JSON.stringify(evidence));return report;
}

const ar=loadArtifact({id:16076320289,sha:'2ffcb9f7454ea3c77f279b28018263a8b4724aa48fb48f89a175bc0a740e18b0',run:47853956098});
assert.equal(ar.schema,'XPZ_A_RESIDENCE_SHARED_INTEGRATION_V1');assert.equal(ar.mode,'shared');assert.equal(ar.after.actions,2146);assert.equal(ar.after.research,1429);assert.equal(ar.after.month,34);assert(ar.princessAcquired);assert.deepEqual(ar.lost,[]);assert.deepEqual(ar.lostActive,[]);assert.equal(ar.stocks.book,0);assert.equal(ar.stocks.sword,1);
const checkedBytes=new Map(),checkedPins={};
function at(ref,p){
 const id=git('rev-parse',ref+':'+p).toString().trim();
 if(!checkedBytes.has(id)){
  let b;for(const dir of ['D:/xpiratez-data-atlas',process.cwd()])try{b=execFileSync('git',['-C',dir,'cat-file','blob',id],{maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','pipe']});break}catch{}
  if(!b){const r=JSON.parse(execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+id],{maxBuffer:192*1024*1024}));assert.equal(r.sha,id);b=Buffer.from(r.content,'base64');assert.equal(r.size,b.length)}
  assert.equal(hash(b),id);checkedBytes.set(id,b);
 }
 checkedPins[ref+':'+p]=id;return checkedBytes.get(id)
}
const workflow=at(A,wf),mainWorkflow=at(main,wf),aSource=at(A,aTest);
assert.equal(hash(workflow),'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83');assert.equal(hash(mainWorkflow),'89c1bd6a47f9185f9a7d83590fb6144cc28ef690');assert.equal(hash(aSource),'7a06611df671396d935e690829933882fd3e1623');
const getBlock=b=>{const lines=b.toString('utf8').split(/\r?\n/).map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);assert(lines[i+6].startsWith('const stateKey='));return {lines,version:lines.slice(i,i+4).join('\n'),identity:lines.slice(i+4,i+7).join('\n')}};
const formula=getBlock(workflow),mainFormula=getBlock(mainWorkflow);
assert.equal(formula.version,mainFormula.version);assert.equal(formula.identity,mainFormula.identity);
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const calculate=new AsyncFunction('createHash','readFile','metadata',formula.version+'\nreturn acquisitionVersion;');
const actualKey=new Function('createHash','acquisitionVersion','session',formula.identity+'\nreturn stateKey;');
const metadata=source.meta.source.metadataSha256;
const sharedBytes=new Map([[pathOrigin,proposedBytes],[pathSupply,supplyBytes],[pathCampaign,campaignProposal]]);
const strongerBytes=new Map([[pathOrigin,proposedBytes],[pathSupply,hardenedSupplyBytes],[pathCampaign,hardenedCampaignBytes]]);
const pathsRead=new Set();
const versionFor=async(ref,overlay,change)=>calculate(createHash,async p=>{pathsRead.add(p);const b=overlay.get(p)??at(ref,p);return p===change?Buffer.concat([b,Buffer.from('\n// isolated identity probe\n')]):b},metadata);
const originalVersion=await versionFor(A,new Map()),sharedVersion=await versionFor(A,sharedBytes),strongVersion=await versionFor(A,strongerBytes),mainVersion=await versionFor(main,new Map());
const covered=[...pathsRead];
const aLines=aSource.toString('utf8').split(/\r?\n/).map(s=>s.trimStart());
const oi=aLines.findIndex(s=>s.startsWith('const overlay={inherited:old.projection,'));assert(oi>=0);
assert(aLines[oi+1].startsWith('const combinedProjectionSha256=')&&aLines[oi+2].startsWith('const newKey='));
const aIdentity=new Function('sha','old','b','q','acquisitionVersion','key',aLines.slice(oi,oi+3).join('\n')+'\nreturn {overlay,combinedProjectionSha256,newVersion,newKey};');
const old={projection:ar.projection};
const buildA=(v,b=report,declared=q,k)=>aIdentity(sha,old,b,declared,v,k);
const aStored=buildA(sharedVersion,report,q,()=>ar.after.baseFormulaStateKey);
pass('A artifact and exact producer version independently matched without replay',()=>{
 assert.equal(originalVersion,'6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3');
 assert.equal(sharedVersion,ar.acquisitionVersion);assert.equal(aStored.combinedProjectionSha256,ar.combinedProjectionSha256);assert.equal(aStored.newVersion,ar.projectedWitnessVersion);
 assert.equal(aStored.newKey({current:()=>({mapClaimKeys:ar.route.steps.filter(s=>s.mapLootEvidence).map(s=>engine.shared.supply.mapSpecimenClaimKey(s.mapLootEvidence))})}),ar.after.projectedWitnessStateKey);
 assert.notEqual(mainVersion,sharedVersion);assert.notEqual(strongVersion,sharedVersion);
});
const single={};
for(const p of [pathOrigin,pathSupply,pathCampaign])single[p]=await versionFor(A,new Map([[p,sharedBytes.get(p)]]));
const hardSingle={};for(const p of [pathSupply,pathCampaign])hardSingle[p]=await versionFor(A,new Map([...sharedBytes,[p,strongerBytes.get(p)]]));
pass('all actual changed engine source bytes independently invalidate acquisitionVersion',()=>{
 for(const v of Object.values(single))assert.notEqual(v,originalVersion);
 for(const v of Object.values(hardSingle))assert.notEqual(v,sharedVersion);
 assert.equal(new Set(Object.values(single)).size,3);assert.equal(new Set(Object.values(hardSingle)).size,2);
 assert(covered.includes(pathOrigin)&&covered.includes(pathCampaign)&&covered.includes(pathSupply));
});
const omitted=['public/data/soldier-source-catalog.json','public/data/branch-soldier-results.json.gz','public/soldiers/modern/origin-campaign-context.js','public/soldiers/modern/career-context-step.js','public/soldiers/modern/start-geography.mjs'];
const omittedVersions={};
for(const p of omitted){at(A,p);omittedVersions[p]=await versionFor(A,sharedBytes,p)}
pass('production acquisitionVersion omits five actual runtime inputs (isolated read-perturbation test)',()=>{
 for(const p of omitted){assert(!covered.includes(p),p);assert.equal(omittedVersions[p],sharedVersion)}
});
const s=newSession('shared'),h=newSession('hardened');
const baseKey=(v,s,w=s.current())=>actualKey(createHash,v,s)(w);
const snapshot=s.current(),k0=baseKey(sharedVersion,s),k1=baseKey(strongVersion,h);
assert.deepEqual(s.current(),h.current());assert.notEqual(k0,k1);
const changedWorld={};
for(const [name,mutate] of [['stock',w=>{w.items[sword]=1}],['mission',w=>{w.completedMissions=new Set([stage])}],['research',w=>{w.researched.add(house)}],['month',w=>{w.month=35}],['mapClaimKeys',w=>{w.mapClaimKeys=['isolated-only-key']}]]){
 const w=structuredClone(snapshot);mutate(w);changedWorld[name]=baseKey(sharedVersion,s,w);
}
pass('actual base stateKey covers stock, completion, research, month but omits persisted claim array',()=>{
 for(const field of ['stock','mission','research','month'])assert.notEqual(changedWorld[field],k0);
 assert.equal(changedWorld.mapClaimKeys,k0);
});
const onSession=(v,session)=>buildA(v,report,q,x=>baseKey(v,x)).newKey(session);
const aKey0=onSession(sharedVersion,s);
const changedClaims={current:()=>({...s.current(),mapClaimKeys:['isolated-only-key']}),history:()=>s.history()};
pass('A projected key adds persisted claim array and declared projection; raw key is insufficient',()=>{
 assert.notEqual(onSession(sharedVersion,changedClaims),aKey0);
 const declared={...report,mapProjection:{...report.mapProjection,count:2}};
 const alternate=buildA(sharedVersion,declared,q,x=>baseKey(sharedVersion,x));
 assert.notEqual(alternate.newVersion,aStored.newVersion);assert.notEqual(alternate.newKey(s),aKey0);
});
const baseFull=engine.shared.forward.prepareForwardData(source,catalog);
const actualData={...baseFull,itemSupply:{...baseFull.itemSupply},missionResearchSources:{...baseFull.missionResearchSources},b35Residence:structuredClone(q)};
for(const p of old.projection){
 const copy=structuredClone(baseFull.itemSupply[p.id]);actualData.itemSupply[p.id]=copy;
 const src=copy.mapLoot.sources.filter(x=>x.terrain===p.terrain&&x.block===p.block&&x.placement==='fixedOnBlock');assert.equal(src.length,1);assert.equal(src[0].count,p.count);
 const paths=src[0].missionPaths.filter(x=>x.script===p.script&&x.deployment===p.deployment);assert.equal(paths.length,1);assert.deepEqual(paths[0].monthWeights,p.before);paths[0].monthWeights=structuredClone(p.after);
}
actualData.missionResearchSources[house]=baseFull.missionResearchSources[house].map(x=>x.deployment===stage?{...x,scripts:[structuredClone(report.missionProjection)],startingCondition:'STR_STARCON_NOLANDTANKS'}:x);
actualData.itemSupply[book]={...baseFull.itemSupply[book],exists:true,mapLoot:{sourceCount:1,sources:[structuredClone(report.mapProjection)],possiblyTruncated:false}};
assert(engine.hardened.supply.residenceProjectionVerified(actualData));
const actualProjection=(d)=>({inherited:old.projection.map(p=>({id:p.id,supply:d.itemSupply[p.id]})),book:d.itemSupply[book],mission:d.missionResearchSources[house],bounty:d.b35Residence??null,metadata:d.meta.source.metadataSha256,version:d.meta.mod.version,catalogIds:[...d.sourceItemIds].sort()});
const effectiveDigest=d=>sha(JSON.stringify(stable(actualProjection(d))));
const assetIds=omitted.map(p=>[p,hash(at(A,p))]);
const effectiveVersion=(v,d,assets=assetIds)=>sha(JSON.stringify(stable({acquisitionVersion:v,effectiveProjection:effectiveDigest(d),extraAssetIds:assets})));
const ev0=effectiveVersion(sharedVersion,actualData),projection0=effectiveDigest(actualData);
const mutations=[
 ['book quantity',d=>{d.itemSupply[book].mapLoot.sources[0].count=2}],
 ['missing bounty',d=>{delete d.b35Residence}],
 ['inherited duel month weight',d=>{const p=old.projection[0];const src=d.itemSupply[p.id].mapLoot.sources.find(x=>x.terrain===p.terrain&&x.block===p.block);src.missionPaths.find(x=>x.script===p.script).monthWeights.at(-1).weight=50}],
 ['catalog sword removed',d=>{d.sourceItemIds.delete(sword)}],
 ['residence script odds',d=>{d.missionResearchSources[house][0].scripts[0].executionOdds=50}]
];
const differences=[];
for(const [label,mutate] of mutations){
 // Only copy selected runtime sections, do not clone the entire raw index.
 const d={...actualData,sourceItemIds:new Set(actualData.sourceItemIds),itemSupply:{...actualData.itemSupply},missionResearchSources:{...actualData.missionResearchSources},b35Residence:structuredClone(actualData.b35Residence)};
 for(const id of [book,...old.projection.map(x=>x.id)])d.itemSupply[id]=structuredClone(actualData.itemSupply[id]);
 d.missionResearchSources[house]=structuredClone(actualData.missionResearchSources[house]);mutate(d);
 const v=effectiveVersion(sharedVersion,d);assert.notEqual(v,ev0);
 // Current-state identity before an affected action: same live world and
 // history, the declared A report overlay is unchanged. No replay/search.
 const stillDeclared=onSession(sharedVersion,s);
 assert.equal(stillDeclared,aKey0);
 differences.push({label,baseAndDeclaredKeyUnchanged:true,effectiveDigest:effectiveDigest(d),effectiveVersion:v,guardPackageValid:engine.hardened.supply.residenceProjectionVerified(d)});
}
pass('five actual effective-input changes distinguish scoped identity before affected action',()=>assert.equal(new Set(differences.map(x=>x.effectiveVersion)).size,5));
pass('effective identity stable under object-key order, but changes with separately supplied asset digest',()=>{
 const reversed={...actualData,b35Residence:Object.fromEntries(Object.entries(actualData.b35Residence).reverse())};
 assert.equal(effectiveVersion(sharedVersion,reversed),ev0);
 const assetChange=assetIds.map(([p,h],i)=>[p,i===0?'f'.repeat(40):h]);assert.notEqual(effectiveVersion(sharedVersion,actualData,assetChange),ev0);
});
const l=formula.lines,a=l.findIndex(x=>x.startsWith('const frontierWidth=')),z=l.findIndex((x,i)=>i>a&&x.startsWith('const rememberChoices='));
assert(a>=0&&z>a);
const choiceFns=new Function('createHash',l.slice(a,z).join('\n')+'\nreturn {nextBias,triedCombinations,biasSignature,combinationDigest};')(createHash);
const nextBias=choiceFns.nextBias,exhaustLine=l.find(x=>x.startsWith('const exhaustedState='));
const exhaustion=new Function('attempts','signature','nextBias',exhaustLine+'\nreturn exhaustedState;');
const stateTriesLine=l.find(x=>x.startsWith('const stateTries='));
const stateTries=new Function('attempts','signature',stateTriesLine+'\nreturn stateTries;');
const target='STR_GDX_064',scope='isolated-review';
const combo=choiceFns.biasSignature(new Map([['choice','B']]));
const makeRecord=signature=>({stateSignature:signature,stateTries:4,tries:9,strictTried:true,mapTried:true,targetResolved:false,choiceFrontiers:{strict:{points:[{key:'choice',selected:'A',alternatives:['A','B']}],lastScope:scope,combinations:{[scope]:[choiceFns.combinationDigest(combo)]}},map:{points:[]}}});
const effectiveKey=(v,session)=>sha(JSON.stringify([v,baseKey(sharedVersion,session),session.current().mapClaimKeys??[]]));
const ek=effectiveKey(ev0,s),newEk=effectiveKey(differences[0].effectiveVersion,s);
const r=makeRecord(ek),attempts={[target]:r};
pass('actual producer cache logic retains history but invalidates state-specific exhaustion and tried combinations on effective identity change',()=>{
 assert(exhaustion(attempts,ek,nextBias)(target));assert(!exhaustion(attempts,newEk,nextBias)(target));
 assert.equal(stateTries(attempts,ek)(target),4);assert.equal(stateTries(attempts,newEk)(target),0);
 assert(choiceFns.triedCombinations(r,'strict',ek,scope)(combo));assert(!choiceFns.triedCombinations(r,'strict',newEk,scope)(combo));assert.equal(r.tries,9);
 const available={...r,choiceFrontiers:{strict:{points:[{key:'choice',selected:'A',alternatives:['A','B']}]}}};
 assert(nextBias(available,'strict',ek,scope).signature);assert.equal(nextBias(available,'strict',newEk,scope).signature,null);
});
const result={schema:'XPZ_C_REV52_RESIDENCE_IDENTITY_REVIEW_V1',ok:true,main,A,B,priorC:'f973bb8fab9423c964840f0f6ab43ff80c2176de',artifact:artifactEvidence[0],acceptedA:{actions:ar.after.actions,research:ar.after.research,month:ar.after.month,goals:ar.after.goals,stocks:ar.stocks,baseStateKey:ar.after.baseFormulaStateKey,projectedStateKey:ar.after.projectedWitnessStateKey,projectionDigest:ar.combinedProjectionSha256,version:ar.projectedWitnessVersion,checks:ar.checks,negativeCount:ar.negative.length},versions:{originalVersion,sharedVersion,strongVersion,mainVersion,single,hardSingle,omittedVersions},covered,omitted,fixtureIdentity:{base:k0,strong:k1,declared:aKey0,changedWorld},effectiveIdentity:{projection0,ev0,ek,newEk,assetIds,differences},checks,verifiedSourceBlobs:checkedPins,fixture:'Short real-engine residence setup only; actual A artifact validated by digest and formula, no full route replay.',productionChanged:false,fullCandidateReplay:false,actualGameCertified:false,finalAdmission:false};
fs.writeFileSync('XPZ-C-0001-rev52-residence-identity-review-result.json',JSON.stringify(result,null,2)+'\n');
console.log('RESULT '+JSON.stringify({checks:checks.length,acceptedA:result.acceptedA,versions:result.versions,covered:covered.length,omitted,changedWorld,projection0,ev0,differences,verifiedBlobCount:checkedBytes.size}));
