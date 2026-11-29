// Engine-faithful v.o2 manufacture semantics for unresolved research specimens.
// A candidate is not a guaranteed campaign supply or a registered route.
import {assertIndexSource,TARGET_SCHEMA} from './vo2-specimen-evidence-core.mjs';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const arr=x=>Array.isArray(x)?x:[];
const positive=x=>Number.isSafeInteger(x)&&x>0;
const nonnegative=x=>Number.isSafeInteger(x)&&x>=0;
const ord=(a,b)=>a<b?-1:a>b?1:0;
const copy=x=>structuredClone(x);
export const SEMANTICS_SCHEMA='XPZ_VO2_MANUFACTURE_SEMANTICS_V19';
const REF='https://github.com/MeridianOXC/OpenXcom/blob/oxce-plus/src/Mod/RuleManufacture.cpp';
const PRODUCTION='https://github.com/MeridianOXC/OpenXcom/blob/oxce-plus/src/Savegame/Production.cpp';
const RULES='https://www.ufopaedia.org/index.php/Ruleset_Reference_Nightly_%28OpenXcom%29';
function outputs(value,itemIds,label){
 if(!obj(value))return {ok:false,reason:label+' is not a map',items:{}};
 const result={},errors=[];
 for(const [id,n] of Object.entries(value)){
  if(!positive(n)){errors.push(label+' invalid quantity: '+id);continue;}
  if(!itemIds.has(id))errors.push(label+' unknown item: '+id);
  result[id]=n;
 }
 return {ok:!errors.length,reason:errors.join('; ')||null,items:result};
}
export function buildManufactureSemantics({manifest,manifestHash,inventory,candidates,items,research,manufacture}){
 for(const [index,schema] of [[items,'xpiratez-v2-mod-items/v1'],[research,'xpiratez-v2-mod-research/v1'],[manufacture,'xpiratez-v2-mod-manufacture/v1']])
  assertIndexSource(index,manifest,manifestHash,schema);
 if(inventory?.schema!==TARGET_SCHEMA||inventory.sourceVersion!=='v.o2'||inventory.sourceManifestSha256!==manifestHash||
  candidates?.schema!=='XPZ_VO2_PUBLIC_SPECIMEN_SOURCE_CANDIDATES_V1'||candidates.sourceVersion!=='v.o2'||
  candidates.sourceManifestSha256!==manifestHash||candidates.sourceHash!==inventory.sourceHash||
  candidates.libraryHash!==inventory.libraryHash||!Array.isArray(inventory.targets)||!Array.isArray(candidates.rows))
  throw Error('Specimen demand/candidate source mismatch');
 for(const [rows,count] of [[items.items,items.meta.itemCount],[research.entries,research.meta.count],[manufacture.entries,manufacture.meta.count]])
  if(!Array.isArray(rows)||rows.length!==count||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('v.o2 source row count or ID mismatch');
 const itemIds=new Set(items.items.map(x=>x.id)),researchIds=new Set(research.entries.map(x=>x.id));
 const itemById=new Map(items.items.map(x=>[x.id,x])),recipeRows=manufacture.entries;
 const projected=manufacture.meta.projectedFields?.manufacture;
 const deliveryFieldCaptured=Array.isArray(projected)&&projected.includes('transferTimes');
 const personFieldsCaptured=Array.isArray(projected)&&['spawnedPersonType','spawnedSoldier'].every(k=>projected.includes(k));
 const multiFlagCaptured=Array.isArray(projected)&&projected.includes('multipleRandomProducts');
 const targets=[],counts={};
 for(const target of inventory.targets){
  const relevant=[];
  for(const row of recipeRows){
   const f=row.fields||{},explicit=Object.hasOwn(f,'producedItems');
   // OXCE defaults producedItems to one output with the manufacture name.
   // A randomProducedItems table is additional to that deterministic output.
   const fixed=explicit?outputs(f.producedItems,itemIds,'producedItems'):outputs({[row.id]:1},itemIds,'default same-ID output');
   const draws=arr(f.randomProducedItems),total=draws.reduce((n,d)=>n+(Array.isArray(d)&&nonnegative(d[0])?d[0]:0),0);
   const randomOutcomes=draws.map((d,index)=>{
    if(!Array.isArray(d)||d.length!==2||!positive(d[0]))return {index,weight:d?.[0]??null,outputs:{},valid:false,reason:'invalid weight or row'};
    const out=outputs(d[1],itemIds,'random outcome '+index);
    return {index,weight:d[0],outputs:out.items,valid:out.ok,reason:out.reason,probability:positive(total)?d[0]/total:null};
   });
   const fixedMatch=Object.hasOwn(fixed.items,target.item);
   const randomMatch=randomOutcomes.some(o=>Object.hasOwn(o.outputs,target.item));
   if(!fixedMatch&&!randomMatch)continue;
   const reasons=[];
   if(!row.sourceFiles?.length||row.sourceFiles.some(x=>!manifest.files.some(m=>m.path==='Ruleset/'+x)))reasons.push('SOURCE_FILE_PROVENANCE_INVALID');
   if(!deliveryFieldCaptured)reasons.push('TRANSFER_TIMES_NOT_PROJECTED');
   const transfer=deliveryFieldCaptured?(Array.isArray(f.transferTimes)?Number(f.transferTimes[0]??0):Number(f.transferTimes??0)):null;
   if(deliveryFieldCaptured&&(!Number.isFinite(transfer)||transfer<0))reasons.push('TRANSFER_TIME_INVALID');
   else if(deliveryFieldCaptured&&transfer>0)reasons.push('TRANSFER_DELAY_NOT_MODELED');
   if(!personFieldsCaptured)reasons.push('SPAWNED_PERSON_FIELDS_NOT_PROJECTED');
   if(personFieldsCaptured&&(f.spawnedPersonType||f.spawnedSoldier))reasons.push('PERSONNEL_OUTPUT_NOT_ITEM_ROUTE');
   if(!multiFlagCaptured&&draws.length)reasons.push('MULTIPLE_RANDOM_PRODUCTS_FLAG_NOT_PROJECTED');
   if(f.multipleRandomProducts===true)reasons.push('MULTIPLE_RANDOM_PRODUCTS_FLAG_REQUIRES_ENGINE_CONFIRMATION');
   if(f.category==='STR_CRAFT'||f.craft||f.craftProduced||f.specialType||f.spawnedItem||f.producedItem||f.item)reasons.push('SPECIAL_OR_NON_ITEM_OUTPUT');
   if(!fixed.ok)reasons.push('FIXED_OUTPUT_MAP_INVALID');
   if(randomOutcomes.some(o=>!o.valid))reasons.push('RANDOM_OUTCOME_MAP_INVALID');
   if(draws.length&&!positive(total))reasons.push('RANDOM_WEIGHT_TOTAL_INVALID');
   const req=obj(f.requiredItems)?f.requiredItems:{};
   if(!obj(f.requiredItems))reasons.push('REQUIRED_ITEMS_NOT_A_MAP');
   for(const [id,n] of Object.entries(req))if(!positive(n)||!itemIds.has(id))reasons.push('REQUIRED_INPUT_NOT_IN_ITEM_INDEX:'+id);
   if(!Array.isArray(f.requires)||f.requires.some(id=>typeof id!=='string'||!researchIds.has(id)))reasons.push('RESEARCH_REQUIREMENT_NOT_INDEXED');
   if(!Array.isArray(f.requiresBaseFunc)||f.requiresBaseFunc.some(id=>typeof id!=='string'))reasons.push('BASE_FUNCTION_REQUIREMENT_INVALID');
   if(!nonnegative(f.cost??0))reasons.push('MANUFACTURE_COST_INVALID');
   if(!positive(f.time))reasons.push('MANUFACTURE_TIME_INVALID');
   const outputMode=draws.length?(explicit?'EXPLICIT_FIXED_PLUS_RANDOM':'DEFAULT_SAME_ID_PLUS_RANDOM'):
    (explicit?'EXPLICIT_FIXED_OUTPUT':'DEFAULT_SAME_ID_OUTPUT');
   const relevantOutcomes=randomOutcomes.filter(o=>o.valid&&(Object.hasOwn(o.outputs,target.item)||fixedMatch));
   const targetFixedQuantity=fixedMatch?fixed.items[target.item]:0;
   const targetRandomOutcomes=relevantOutcomes.map(o=>({index:o.index,quantity:o.outputs[target.item]??0,weight:o.weight,
    weightTotal:total,probability:o.probability,outputs:copy(o.outputs)}));
   relevant.push({recipe:row.id,recipeKoName:row.koName??null,sourceFiles:row.sourceFiles,outputMode,
    fixedOutputs:fixed.items,randomOutcomes,requiredItems:copy(req),requires:copy(arr(f.requires)),
    requiresBaseFunc:copy(arr(f.requiresBaseFunc)),cost:f.cost??0,time:f.time,space:f.space??null,
    refund:f.refund===true,refundSemantics:f.refund===true?'CANCEL_ONLY':'NONE',
    multipleRandomProducts:f.multipleRandomProducts??null,transfer:{fieldCaptured:deliveryFieldCaptured,
     time:transfer,mode:!deliveryFieldCaptured?'UNKNOWN':transfer>0?'DELAYED':'IMMEDIATE'},
    target:{item:target.item,fixedQuantity:targetFixedQuantity,randomOutcomes:targetRandomOutcomes},
    routeEligible:reasons.length===0,routeEligibilityReasons:[...new Set(reasons)]});
  }
  relevant.sort((a,b)=>Number(b.routeEligible)-Number(a.routeEligible)||ord(a.recipe,b.recipe));
  for(const r of relevant)counts[r.outputMode]=(counts[r.outputMode]||0)+1;
  targets.push({item:target.item,koName:target.koName??itemById.get(target.item)?.koName??null,
   unmodeledResearch:target.unmodeledResearch,directUnmodeledResearch:target.directUnmodeledResearch,
   research:target.research.map(x=>x.id),candidateRecipes:relevant.length,
   routeEligibleRecipes:relevant.filter(x=>x.routeEligible).length,recipes:relevant});
 }
 const uniqueRecipes=[...new Map(targets.flatMap(t=>t.recipes).map(r=>[r.recipe,r])).values()];
 const blockingReasons={};for(const r of uniqueRecipes)for(const reason of r.routeEligibilityReasons){const k=reason.split(':')[0];blockingReasons[k]=(blockingReasons[k]||0)+1;}
 const summary={uniqueCandidateRecipes:uniqueRecipes.length,unmodeledItemsWithManufactureCandidates:targets.filter(t=>t.unmodeledResearch>0&&t.candidateRecipes>0).length,blockingReasons,targetItems:targets.length,itemsWithManufactureCandidates:targets.filter(x=>x.candidateRecipes).length,
  itemsWithRouteEligibleRecipes:targets.filter(x=>x.routeEligibleRecipes).length,
  candidateRecipes:targets.reduce((n,x)=>n+x.candidateRecipes,0),routeEligibleRecipes:targets.reduce((n,x)=>n+x.routeEligibleRecipes,0),
  defaultSameIdRecipes:targets.reduce((n,x)=>n+x.recipes.filter(r=>r.outputMode.startsWith('DEFAULT_SAME_ID')).length,0),
  explicitFixedRecipes:targets.reduce((n,x)=>n+x.recipes.filter(r=>r.outputMode==='EXPLICIT_FIXED_OUTPUT').length,0),
  randomBundleRecipes:targets.reduce((n,x)=>n+x.recipes.filter(r=>r.randomOutcomes.length).length,0),
  randomOutcomeBundles:targets.reduce((n,x)=>n+x.recipes.reduce((m,r)=>m+r.randomOutcomes.length,0),0),
  multiOutputRandomBundles:uniqueRecipes.reduce((n,r)=>n+r.randomOutcomes.filter(o=>Object.keys(o.outputs).length>1).length,0),
  multiOutputRandomTargetLinks:targets.reduce((n,x)=>n+x.recipes.reduce((m,r)=>m+r.randomOutcomes.filter(o=>Object.keys(o.outputs).length>1).length,0),0),
  cancellationRefundRecipes:targets.reduce((n,x)=>n+x.recipes.filter(r=>r.refund).length,0),
  transferProjectionComplete:deliveryFieldCaptured,personnelProjectionComplete:personFieldsCaptured,
  blockedByTransferProjection:targets.reduce((n,x)=>n+x.recipes.filter(r=>r.routeEligibilityReasons.includes('TRANSFER_TIMES_NOT_PROJECTED')).length,0),
  outputModes:counts};
 return {schema:SEMANTICS_SCHEMA,sourceVersion:'v.o2',sourceManifestSha256:manifestHash,sourceHash:inventory.sourceHash,
  libraryHash:inventory.libraryHash,actualGameCertified:false,
  engineSemantics:{defaultOutput:'If producedItems is omitted, OXCE RuleManufacture defaults to one item with the manufacture name.',
   randomOutput:'One weighted randomProducedItems set is selected per production; all items in the selected set are delivered.',
   deterministicAndRandom:'Deterministic producedItems and the selected random set are both delivered when both are configured.',
   refund:'refund only returns consumed inputs when a project is cancelled; it does not suppress output on successful completion.',
   references:{ruleManufacture:REF,production:PRODUCTION,rulesetReference:RULES},
   caveat:'Code reference is the current MeridianOXC oxce-plus branch; exact installed 8.7 binary/build has not been independently matched.'},
  policy:'Source-faithful candidate extraction only. Conditional random outcomes are not guaranteed. No candidate grants inventory or proves a campaign route.',
  projection:{manufactureFields:Array.isArray(projected)?projected:[],deliveryFieldCaptured,personFieldsCaptured,multiFlagCaptured},
  summary,targets};
}
