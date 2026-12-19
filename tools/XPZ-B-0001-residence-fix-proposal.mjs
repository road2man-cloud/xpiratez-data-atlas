// XPZ-B-0001 followup-65: scoped proposal for the pinned A commit only.
// Never apply to the live workspace. The regression harness supplies a disposable archive.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={
 'public/db-runtime.js':'261d3b4cc2c368590d428d691b14da043372bfcf',
 'public/soldiers/modern/campaign-proof.js':'fe6849c5eb7802b8632f236510f6779b066fedb8',
 'public/soldiers/modern/origin-witness.js':'ec0c405197f3ecdf476c0b046d04297541a4ef43',
 'public/soldiers/modern/specimen-supply.js':'6f2ae904beb24ee695dd019720046d6cd178c873'
};
const runtimeCode = [
 'export function restoreGdxResidenceMission(data){',
 '  if(data?.meta?.mod?.version!=="v.o2"||data.meta?.source?.metadataSha256!=="a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e")return false;',
 '  const hashes={"Piratez_Factions.rul":"c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95","Piratez_Planet.rul":"8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a","Piratez_Mapscripts.rul":"3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b"};',
 '  if(!Object.entries(hashes).every(([file,sha256])=>data.meta.source.rules?.some(r=>r.file===file&&r.sha256===sha256)))return false;',
 '  const done="STR_LOC_GDX_HOUSE_DONE", house="STR_LOC_GDX_HOUSE", canyon="STR_LOC_GDX_CANYON_OF_DEATH", gate="STR_GDX_104", book="STR_BOOK_OF_SORCERY";',
 '  const matches=(data.missionResearchSources?.[done]||[]).filter(r=>r.deployment===house&&r.reward==="mission-success");',
 '  if(matches.length!==1||!data.researchRules?.[gate]||!data.researchRules?.[done]||!data.itemSupply)return false;',
 '  const row=matches[0], old=data.itemSupply[book];',
 '  if(!Array.isArray(row.scripts)||row.scripts.length||row.missionBounty||old?.mapLoot?.sourceCount||old?.mapLoot?.sources?.length)return false;',
 '  const source={script:"gdxResidenceMission",firstMonth:0,lastMonth:null,executionOdds:100,researchPositive:[gate],researchNegative:[done],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],otherConditions:{},initialDeployment:canyon,nextStages:[house]};',
 '  row.scripts=[source]; row.startingCondition="STR_STARCON_NOLANDTANKS";',
 '  row.missionBounty=Object.freeze({item:"STR_FOWLER_SWORD",count:1,source:"Piratez_Factions.rul",sourceSha256:hashes["Piratez_Factions.rul"]});',
 '  data.itemSupply[book]={...old,exists:true,mapLoot:{sourceCount:1,sources:[{placement:"fixedOnBlock",terrain:"GDX_HOUSE",block:"GDX_HOUSE",mapScript:"MONOBLOCK_3",blockWidth:30,blockLength:30,count:1,blockSelection:"soleCandidateForAddBlock",missionPathsTruncated:false,missionPaths:[{...source,deployment:house,mission:canyon,monthWeights:[{month:0,weight:100}],monthWeightMode:"gdxResidencePersistent"}]}],possiblyTruncated:false}};',
 '  return true;',
 '}',
 ''
].join('\n');
const mapKeyCode=[
 'export function gdxResidenceMapKey(e){',
 ' return e?.item==="STR_BOOK_OF_SORCERY"&&e.terrain==="GDX_HOUSE"&&e.block==="GDX_HOUSE"&&e.deployment==="STR_LOC_GDX_HOUSE"&&e.mission==="STR_LOC_GDX_CANYON_OF_DEATH"&&e.script==="gdxResidenceMission"&&(e.placement??"fixedOnBlock")==="fixedOnBlock"?"gdxResidence:book:campaign":null;',
 '}',
 ''
].join('\n');
const bountyGuard=[
 '  const residence=step.deployment==="STR_LOC_GDX_HOUSE"&&step.research==="STR_LOC_GDX_HOUSE_DONE";',
 '  let bounty=null;',
 '  if(residence){',
 '    const b=route.missionBounty;',
 '    if(step.assumeOutcome!==true||step.success===false||step.outcome==="failure"||Object.hasOwn(step,"items")||Object.hasOwn(step,"funds")||Object.hasOwn(step,"functions")||Object.hasOwn(step,"facilityEvidence")||Object.hasOwn(step,"mapLootEvidence"))return fail("blocked","invalid residence victory payload");',
 '    if(step.script!=="gdxResidenceMission"||script.initialDeployment!=="STR_LOC_GDX_CANYON_OF_DEATH"||!arr(script.nextStages).includes(step.deployment)||b?.item!=="STR_FOWLER_SWORD"||b.count!==1||b.source!=="Piratez_Factions.rul"||b.sourceSha256!=="c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95"||data.meta?.source?.metadataSha256!=="a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e"||!data.meta.source.rules?.some(r=>r.file===b.source&&r.sha256===b.sourceSha256)||!data.sourceItemIds?.has(b.item))return fail("blocked","residence bounty source missing or invalid");',
 '    const n=world.items[b.item]??0;if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+1))return fail("blocked","invalid residence bounty stock");',
 '    bounty=b;',
 '  }',
 ''
].join('\n');
export function applyResidenceProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 const sources=Object.fromEntries(Object.entries(pins).map(([p,h])=>{const b=fs.readFileSync(path.join(root,p));assert.equal(gitBlob(b),h,p);return [p,b.toString('utf8')];}));
 function edit(p,oldText,newText){const t=sources[p];assert.equal(t.split(oldText).length,2,'unique anchor: '+p+' '+oldText);sources[p]=t.replace(oldText,newText);}
 const db='public/db-runtime.js',cp='public/soldiers/modern/campaign-proof.js',ow='public/soldiers/modern/origin-witness.js',sp='public/soldiers/modern/specimen-supply.js';
 edit(db,'async function completeModernSpecimenIndex(url,data){',runtimeCode+'async function completeModernSpecimenIndex(url,data){');
 edit(db,'  restoreProjectedEventScriptRoutes(data);','  restoreProjectedEventScriptRoutes(data);\n  restoreGdxResidenceMission(data);');
 edit(cp,'  const granted=grantResearch(world,step.research,data,"event",{chronologyMethod:"mission",',bountyGuard+'  const granted=grantResearch(world,step.research,data,"event",{chronologyMethod:"mission",');
 edit(cp,'  world.completedMissions.add(step.deployment);','  if(bounty){const n=world.items[bounty.item]??0;if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(n+bounty.count))return fail("blocked","invalid residence bounty total");world.items[bounty.item]=n+bounty.count;}\n  world.completedMissions.add(step.deployment);');
 edit(sp,'export function mapSpecimenClaimKey(e){',mapKeyCode+'export function mapSpecimenClaimKey(e){\n const residenceKey=gdxResidenceMapKey(e);if(residenceKey)return residenceKey;');
 const month='const month=list(path.monthWeights).filter(x=>Number.isSafeInteger(x.month)&&x.month>=Math.max(0,first,currentMonth)&&(last<0||x.month<=last)&&Number.isFinite(x.weight)&&x.weight>0).map(x=>x.month).sort((a,b)=>a-b).find(month=>!excludeEvidence({...evidence,month}));';
 edit(sp,month,'const residence=gdxResidenceMapKey(evidence)&&path.monthWeightMode==="gdxResidencePersistent"&&JSON.stringify(path.monthWeights)===JSON.stringify([{month:0,weight:100}])&&first===0&&last===-1;\n   const month=residence?(!excludeEvidence({...evidence,month:currentMonth})?currentMonth:undefined):'+month.slice('const month='.length));
 edit(ow,'import {applySpecimenPurchase,checkMapSpecimenAssumption}', 'import {applySpecimenPurchase,checkMapSpecimenAssumption,gdxResidenceMapKey}');
 edit(ow,"    if(step.type==='externalInputs'){\n      if(Object.hasOwn(step,'facilityEvidence'))","    if(step.type==='externalInputs'){\n      const hasMap=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMap&&(Object.hasOwn(step,'facilityEvidence')||(step.funds!=null&&step.funds!==0)||(step.functions!=null&&(!Array.isArray(step.functions)||step.functions.length))))throw Error('map receipt cannot mix funds or functions or facility evidence');\n      if(Object.hasOwn(step,'facilityEvidence'))");
 edit(ow,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);','      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const residenceKey=mapCheck?.ok?gdxResidenceMapKey(step.mapLootEvidence):null;\n      if(residenceKey&&(world.residenceMapClaims?.has(residenceKey)||world.completedMissions?.has("STR_LOC_GDX_HOUSE")))throw Error("residence map reward already recovered or mission closed");');
 const receiptLine=sources[ow].split('\n').find(line=>line.includes('return {ok:true,world,assumed:true,notes:')&&line.includes('mapCheck?.notes'));assert(receiptLine,'map receipt return anchor');
 edit(ow,receiptLine,'      if(residenceKey){world.residenceMapClaims=new Set(world.residenceMapClaims||[]);world.residenceMapClaims.add(residenceKey);}\n'+receiptLine);
 const results={};for(const [p,t] of Object.entries(sources)){const b=Buffer.from(t);fs.writeFileSync(path.join(root,p),b);results[p]={beforeBlob:pins[p],afterBlob:gitBlob(b),afterSha256:sha(b)};}return results;
}
