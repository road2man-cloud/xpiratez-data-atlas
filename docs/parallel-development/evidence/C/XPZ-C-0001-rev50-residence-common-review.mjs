// XPZ-C-0001 rev40 — isolated proposal for common map-receipt guard.
// Only the virtual origin-witness module is altered. No production files written.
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
const root='file:///xpz-c-residence-review/';
registerHooks({resolve(s,c,next){if(s.startsWith(root))return {url:s,shortCircuit:true};if(c.parentURL?.startsWith(root)&&s.startsWith('.'))return {url:new URL(s,c.parentURL).href,shortCircuit:true};return next(s,c)},
load(url,c,next){if(!url.startsWith(root))return next(url,c);const [,mode,...parts]=decodeURIComponent(new URL(url).pathname.slice('/xpz-c-residence-review'.length)).split('/');const p=parts.join('/');
 assert(['combined','shared','stacked'].includes(mode));
 const source=p===pathOrigin?proposedBytes:p===pathForward&&mode!=='shared'?bPatch:mode!=='combined'&&p===pathSupply?supplyBytes:mode!=='combined'&&p===pathCampaign?campaignProposal:bytes(p);
 return {format:'module',source,shortCircuit:true};}});
const load=(m,p)=>import(root+m+'/'+p);
const engine={};for(const m of ['combined','shared','stacked'])engine[m]={origin:await load(m,pathOrigin),forward:await load(m,pathForward),supply:await load(m,pathSupply),campaign:await load(m,pathCampaign)};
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
pass('exact B two-replacement patch and C common origin coexist in forward session',()=>{
 const s=newSession('combined');accept(s.append(bookStep));accept(s.append(month(35)));const reject=unchanged(s,secondBook);
 assert.match(reject.reason,/B35:residence:book/);s.undo();accept(s.append(victory));assert.equal(stock(s.current(),book),1);assert.equal(stock(s.current(),sword),1);
 details.combinedForward={book:1,sword:1,duplicateReason:reject.reason,worldKey:s.current().mapClaimKeys[0]};
});
pass('residual B forward-only scope: direct common replay accepts cross-month book and omits sword bounty',()=>{
 const r=accept(direct('combined',[bookStep,month(35),secondBook,victory]));
 assert.equal(stock(r.world,book),2);assert.equal(stock(r.world,sword),0);assert(r.world.completedMissions.has(stage));assert.equal(r.world.mapClaimKeys.length,2);
 details.directGap={book:2,sword:0,keys:r.world.mapClaimKeys,completed:r.world.completedMissions.has(stage)};
});
pass('shared source key is month-invariant only for exact scoped residence book identity',()=>{
 const k=engine.shared.supply.mapSpecimenClaimKey;
 assert.equal(k(bookStep.mapLootEvidence),k(secondBook.mapLootEvidence));
 assert.notEqual(k({...bookStep.mapLootEvidence,script:'unrelated'}),k({...secondBook.mapLootEvidence,script:'unrelated'}));
 assert.notEqual(k({...bookStep.mapLootEvidence,terrain:'unrelated'}),k({...secondBook.mapLootEvidence,terrain:'unrelated'}));
 assert.equal(k(bookStep.mapLootEvidence),k({...bookStep.mapLootEvidence,placement:'fixedOnBlock'}));
 details.sharedKey=k(bookStep.mapLootEvidence);
});
pass('shared direct replay rejects cross-month book without losing accepted prefix',()=>{
 const r=deny(direct('shared',[bookStep,month(35),secondBook]));assert.equal(stock(r.world,book),1);assert.equal(r.failedAt,setup.length+2);assert.match(r.reason,/duplicate map claim/);
});
pass('shared direct and forward paths credit book and sword exactly once with matching world',()=>{
 const r=accept(direct('shared',[bookStep,victory]));const s=newSession('shared');accept(s.append(bookStep));accept(s.append(victory));assert.deepEqual(s.current(),r.world);assert.equal(stock(r.world,book),1);assert.equal(stock(r.world,sword),1);
 assert(r.world.completedMissions.has(stage));assert(r.world.researched.has(house));assert.equal(r.world.mapClaimKeys.length,1);
 unchanged(s,victory);
 const noBook=newSession('shared');accept(noBook.append(victory));const reject=unchanged(noBook,bookStep);assert.match(reject.reason,/출처·수량·임무/);assert.equal(stock(noBook.current(),book),0);
 details.postVictoryUnclaimedBook=reject.reason;
});
pass('shared direct common campaign verifier credits bounty exactly once, without forward wrapper',()=>{
 const w=accept(direct('shared',[])).world;
 const r=engine.shared.campaign.verifyCampaignSequence(w,[victory],data);assert.equal(r.trace[0].kind,'applied');assert.equal(stock(r.world,sword),1);
 const r2=engine.shared.campaign.verifyCampaignSequence(r.world,[victory],data);assert.notEqual(r2.trace[0].kind,'applied');assert.equal(stock(r2.world,sword),1);
});
pass('shared guard preserves exact book consumption and sword retention',()=>{
 const r=accept(direct('shared',[bookStep,victory,studyBook,studySword]));
 assert.equal(stock(r.world,book),0);assert.equal(stock(r.world,sword),1);assert(r.world.researched.has(book)&&r.world.researched.has(sword));assert.deepEqual(r.world.mapClaimKeys,[details.sharedKey]);
});
pass('shared forward export/restore and undo reconstruct claims and bounty atomically',()=>{
 const s=newSession('shared');accept(s.append(bookStep));accept(s.append(victory));const target=structuredClone(s.current()),route=s.exportRoute();
 const restored=engine.shared.forward.restoreForwardSession(data,JSON.parse(JSON.stringify(route)));assert.deepEqual(restored.current(),target);
 restored.undo();assert.equal(stock(restored.current(),sword),0);assert(!restored.current().completedMissions?.has(stage));assert.deepEqual(restored.current().mapClaimKeys,[details.sharedKey]);
 accept(restored.append(victory));assert.deepEqual(restored.current(),target);restored.undo();restored.undo();assert.deepEqual(restored.current().mapClaimKeys||[],[]);accept(restored.append(bookStep));accept(restored.append(victory));assert.deepEqual(restored.current(),target);
});
pass('invalid scoped bounty projection rejected atomically without credit or completion',()=>{
 const d={...data,b35Residence:{...q,count:2}},s=newSession('shared',d);accept(s.append(bookStep));const r=unchanged(s,victory);assert.match(r.reason,/provenance mismatch/);assert.equal(stock(s.current(),sword),0);assert(!s.current().completedMissions?.has(stage));
});
pass('stacking both B forward bounty and shared bounty would double credit; never integrate both',()=>{
 const s=newSession('stacked');accept(s.append(bookStep));accept(s.append(victory));assert.equal(stock(s.current(),sword),2);details.stackedSword=2;
});
const result={schema:'XPZ_C_REV50_RESIDENCE_COMMON_REVIEW_V1',ok:true,B,reportBlob,reportSha256:sha(reportBytes),base:ref,baseGuard:pins[pathForward],exactBPatchedGuardSha256:sha(bPatch),commonOriginBlob:hash(proposedBytes),sharedSupplyBlob:hash(supplyBytes),sharedCampaignBlob:hash(campaignProposal),rawPins,nativePins:report.source.nativePins,rawIndexBlob:rawBlob,verifiedModules:Object.fromEntries(modules),fixture:'real indexed house/book/sword rules and exact B mission/map projections; trigger rule simplified to ordinary lab, LIB and month seeded only via explicit fixture actions; no valid campaign prefix or actual game claim',checks,details,productionChanged:false,actualGameCertified:false,finalAdmission:false,fullCandidateReplay:false};
fs.writeFileSync('XPZ-C-0001-rev50-residence-common-review-result.json',JSON.stringify(result,null,2)+'\n');
console.log('RESULT '+JSON.stringify(result));
