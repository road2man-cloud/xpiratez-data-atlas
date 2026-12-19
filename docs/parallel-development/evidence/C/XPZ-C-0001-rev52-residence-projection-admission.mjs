// XPZ-C-0001 rev52: independent residence projection-package admission review.
// Exact previous virtual engine bytes; only new projection checks, no full route replay.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import fs from 'node:fs';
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

const mutationCases=[
 ['missing bounty descriptor',d=>{delete d.b35Residence}],
 ['null bounty descriptor',d=>{d.b35Residence=null}],
 ['missing book projection',d=>{delete d.itemSupply[book].mapLoot}],
 ['wrong source metadata',d=>{d.meta.source.metadataSha256='incorrect'}],
 ['wrong source version',d=>{d.meta.mod.version='v.o1.1.1'}],
 ['missing sword catalog entry',d=>{d.sourceItemIds.delete(sword)}],
 ['missing book catalog entry',d=>{d.sourceItemIds.delete(book)}],
 ['wrong map quantity',d=>{d.itemSupply[book].mapLoot.sources[0].count=2}],
 ['wrong map dimensions',d=>{d.itemSupply[book].mapLoot.sources[0].blockWidth=20}],
 ['wrong map script',d=>{d.itemSupply[book].mapLoot.sources[0].mapScript='MONOBLOCK_2'}],
 ['missing map negative trigger',d=>{d.itemSupply[book].mapLoot.sources[0].missionPaths[0].researchNegative=[]}],
 ['extra map month not in scoped projection',d=>{d.itemSupply[book].mapLoot.sources[0].missionPaths[0].monthWeights.push({month:36,weight:100})}],
 ['wrong starting condition',d=>{d.missionResearchSources[house][0].startingCondition=null}],
 ['wrong mission execution odds',d=>{d.missionResearchSources[house][0].scripts[0].executionOdds=50}],
 ['unexpected mission script alias',d=>{d.missionResearchSources[house][0].scripts.push({...report.missionProjection,script:'unverifiedResidenceAlias'})}],
 ['wrong mission stage sequence',d=>{d.missionResearchSources[house][0].scripts[0].nextStages=[]}],
 ['wrong bounty item',d=>{d.b35Residence.bounty=book}]
];
const outcomes=[];
function observed(m,d,step){
 const w=accept(direct(m,[],d)).world,copy=structuredClone(w);
 const directResult=engine[m].origin.applyOriginWitnessStep(w,step,d);assert.deepEqual(w,copy);
 const s=newSession(m,d),initial=structuredClone(s.current()),route=s.exportRoute();
 const f=s.append(step);
 assert.equal(f.ok,directResult.ok,'direct/forward admission mismatch '+m+' '+step.type);
 if(!f.ok){assert.deepEqual(s.current(),initial);assert.deepEqual(s.exportRoute(),route);assert.equal(directResult.world,w)}
 else assert.deepEqual(s.current(),directResult.world);
 const world=f.ok?s.current():initial;
 return {accepted:f.ok,reason:f.reason??null,book:stock(world,book),sword:stock(world,sword),completed:!!world.completedMissions?.has(stage),houseResearch:world.researched.has(house),unchangedOnReject:!f.ok};
}
const mutate=fn=>{const d=structuredClone(data);fn(d);return d};
for(const [label,fn] of mutationCases){
 const d=mutate(fn);
 const prior={book:observed('shared',d,bookStep),victory:observed('shared',d,victory)};
 const next={book:observed('hardened',d,bookStep),victory:observed('hardened',d,victory)};
 assert(!next.book.accepted&&!next.victory.accepted,label);
 assert.equal(engine.hardened.supply.residenceProjectionVerified(d),false,label);
 outcomes.push({label,prior,next});console.log('CASE '+JSON.stringify({label,prior:[prior.book.accepted,prior.victory.accepted],priorStock:[prior.book.book,prior.victory.sword],next:[next.book.accepted,next.victory.accepted]}));
}
pass('17 missing or mismatched projection packages rejected by both direct and forward paths',()=>assert.equal(outcomes.length,17));
pass('prior shared engine really accepts incomplete mission package without bounty',()=>{
 const r=outcomes.find(x=>x.label==='missing bounty descriptor').prior.victory;
 assert(r.accepted&&r.completed&&r.houseResearch&&r.sword===0);details.missingBounty=r;
});
pass('prior shared engine really accepts inflated indexed quantity',()=>{
 const d=mutate(x=>{x.itemSupply[book].mapLoot.sources[0].count=2});
 const double={...bookStep,items:{[book]:2}};
 const old=observed('shared',d,double),next=observed('hardened',d,double);
 assert(old.accepted&&old.book===2);assert(!next.accepted&&next.book===0);details.inflatedBook={old,next};
});
pass('prior shared engine permits unverified alias without native bounty; hardened rejects',()=>{
 const d=mutate(x=>{x.missionResearchSources[house][0].scripts.push({...report.missionProjection,script:'unverifiedResidenceAlias'})});
 const step={...victory,script:'unverifiedResidenceAlias'};
 const old=observed('shared',d,step),next=observed('hardened',d,step);
 assert(old.accepted&&old.completed&&old.sword===0);assert(!next.accepted);details.alias={old,next};
});
pass('non-boolean success assumption cannot certify staged mission',()=>{
 const step={...victory,assumeOutcome:'yes'};
 const w=accept(direct('shared',[])).world;
 const prior=engine.shared.origin.applyOriginWitnessStep(w,step,data),next=engine.hardened.origin.applyOriginWitnessStep(w,step,data);
 assert(prior.ok);assert.equal(stock(prior.world,sword),1);assert(!next.ok);assert.equal(next.world,w);
 details.truthyAssumption={oldAccepted:prior.ok,newAccepted:next.ok};
});
pass('exact valid projection remains accepted with same book/sword world and no generic bounty',()=>{
 assert.equal(engine.hardened.supply.residenceProjectionVerified(data),true);
 const a=accept(direct('shared',[bookStep,victory])),b=accept(direct('hardened',[bookStep,victory]));
 assert.deepEqual(a,b);assert.equal(stock(b.world,book),1);assert.equal(stock(b.world,sword),1);
 const s=newSession('hardened');accept(s.append(victory));assert.equal(stock(s.current(),book),0);assert.equal(stock(s.current(),sword),1);
});
pass('projection equality tolerates object key ordering; no extra month extrapolation',()=>{
 const reverse=x=>Array.isArray(x)?x.map(reverse):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)])):x;
 const d=mutate(x=>{x.b35Residence=reverse(x.b35Residence);x.missionResearchSources[house]=reverse(x.missionResearchSources[house]);x.itemSupply[book].mapLoot=reverse(x.itemSupply[book].mapLoot)});
 assert.equal(engine.hardened.supply.residenceProjectionVerified(d),true);
 const r=accept(direct('hardened',[bookStep,victory],d));assert.equal(stock(r.world,sword),1);
 const s=newSession('hardened');accept(s.append(month(36)));const r2=unchanged(s,{...bookStep,mapLootEvidence:{...bookStep.mapLootEvidence,month:36}});assert.match(r2.reason,/출처·수량·임무/);
});
pass('saved route import with same source hashes but incomplete projection is rejected',()=>{
 const s=newSession('hardened');accept(s.append(bookStep));accept(s.append(victory));const record=JSON.parse(JSON.stringify(s.exportRoute()));
 const missing=mutate(x=>{delete x.b35Residence});assert.deepEqual(record.sourceHashes,missing.meta.source.rules);
 assert.throws(()=>engine.hardened.forward.restoreForwardSession(missing,record),/residence projection package mismatch/);
 const restored=engine.hardened.forward.restoreForwardSession(data,record);assert.deepEqual(restored.current(),s.current());
});
pass('unrelated no-projection fixture and ordinary research action unchanged',()=>{
 const unrelated={...data};delete unrelated.b35Residence;
 const a=accept(direct('shared',[],unrelated)),b=accept(direct('hardened',[],unrelated));assert.deepEqual(a,b);
});
const count=outcomes.reduce((n,x)=>n+Number(x.prior.book.accepted)+Number(x.prior.victory.accepted),0);
const result={schema:'XPZ_C_REV52_RESIDENCE_PROJECTION_ADMISSION_V1',ok:true,observedMain:'e9fdaf74d337ea7e832b636bd5a256fa8d0ea60d',ledgerRevision:52,B,reportBlob,priorC:'2a04f4baf92a07fe54dc333ef622424e0964b10d',base:ref,commonOriginBlob:hash(proposedBytes),priorSupplyBlob:hash(supplyBytes),priorCampaignBlob:hash(campaignProposal),hardenedSupplyBlob:hash(hardenedSupplyBytes),hardenedCampaignBlob:hash(hardenedCampaignBytes),projectionDigest,projectionIdentity,rawPins,nativePins:report.source.nativePins,checks,outcomes,mutationCount:outcomes.length,operationChecks:outcomes.length*2,priorAccepted:count,hardenedAccepted:0,details,verifiedModules:Object.fromEntries(modules),fixture:'exact B map and mission projection, actual book/house/sword rules, isolated trigger and LIB preconditions; not whole campaign',productionChanged:false,fullCandidateReplay:false,actualGameCertified:false,finalAdmission:false};
fs.writeFileSync('XPZ-C-0001-rev52-residence-projection-admission-result.json',JSON.stringify(result,null,2)+'\n');
console.log('RESULT '+JSON.stringify({checks:checks.length,mutationCount:outcomes.length,operationChecks:result.operationChecks,priorAccepted:count,hardenedAccepted:0,projectionDigest,hardenedSupplyBlob:result.hardenedSupplyBlob,hardenedCampaignBlob:result.hardenedCampaignBlob,details}));
