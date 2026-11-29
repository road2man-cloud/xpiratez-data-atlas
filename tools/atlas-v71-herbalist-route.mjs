// Opt-in, source-checked planning goals for the Herbalist conversion.
// Goal candidates never grant research, stock, personnel, or facilities.
import {purchaseRequirements} from '../public/soldiers/modern/campaign-start-reachability-v1.js';
import {facilityMaterials} from '../public/soldiers/modern/campaign-start-construction-v1.js';
const ID='STR_HERBALIST_TRAINING';
const HASH='de399e11b6eb17fc2b40c7c6f1a823063d497991ef50a83800dd5ceb8e55b6ba';
const arr=x=>Array.isArray(x)?x:[];
const ordered=x=>JSON.stringify(Object.entries(x||{}).sort(([a],[b])=>a.localeCompare(b)));
export function configureHerbalistGoal(data,raw,research,files,{focus=null}={}){
 const expected={STR_APPLE:10,STR_MEDI_KIT:10,STR_SECTOWEED:10};
 const t=data.transformations.find(t=>t.id===ID),a=data.campaignAssets;
 if(files['Piratez_Transformations.rul']!==HASH||!raw||raw.name!==ID||
    JSON.stringify(raw.requires)!==JSON.stringify([ID])||raw.producedSoldierType!=='STR_SOLDIER_NEKOMIMI_H'||
    JSON.stringify(raw.allowedSoldierTypes)!==JSON.stringify(['STR_SOLDIER_NEKOMIMI'])||
    JSON.stringify(raw.requiresBaseFunc)!==JSON.stringify(['LIB'])||ordered(raw.requiredItems)!==ordered(expected)||
    raw.cost!==42000||raw.recoveryTime!==31||raw.keepSoldierArmor!==true||
    raw.allowsLiveSoldiers!==true||raw.allowsDeadSoldiers!==false||raw.allowsWoundedSoldiers!==false||raw.createsClone!==false||
    raw.soldierBonusType!=='STR_NEKO_CLASS_HERBALIST_BONUS'||
    !t||!arr(t.requires).includes(ID)||!arr(t.allowedSoldierTypes).includes('STR_SOLDIER_NEKOMIMI')||
    !research[ID]||!a||a.sourceFingerprint!==data.meta.source.metadataSha256)throw Error('herbalist-source-mismatch');
 // Focus is a scheduling policy, not a claim that omitted alternatives are impossible.
 if(focus!==null){
  if(!['library','library-study','medical-samples','medical-field','medical-recovery','alchemy-food','coconut-medical','academy-herbalist'].includes(focus))throw Error('unknown-herbalist-focus:'+focus);
  const priorityResearch=['STR_HERBALIST_TRAINING','STR_REJECT_THE_POWER','STR_SCHOOL_BOOKS_ITEM','STR_SCHOOL_BOOKS','STR_OLD_BOOKS','STR_LIBRARY','STR_SCHOOLING_2'];
  const focusFacilities=['STR_LIBRARY'];
  const supplyTargets=[],repeatManufactureLimits={};
  if(focus!=='library'){
   const p=a.facilities.STR_PERSONAL_LABS,wire=purchaseRequirements(data,'STR_SC_WIRE');
   if(!p||!arr(p.provideBaseFunc).includes('STUDY')||!arr(p.requiresBaseFunc).includes('CPU')||
      !arr(p.requires).includes('STR_PERSONAL_LABS')||facilityMaterials(p).STR_SC_WIRE!==25||
      !wire?.research.includes('STR_CONTACT_GENERAL_SUPPLIES')||
      !data.researchRules.STR_SC_WIRE?.destroyItem)throw Error('herbalist-study-focus-source-mismatch');
   priorityResearch.push('STR_PERSONAL_LABS','STR_SC_WIRE');
   focusFacilities.push('STR_PERSONAL_LABS');
   supplyTargets.push('item:STR_SC_WIRE:26');
  }
  let focusResearchStages;
  if(['medical-samples','medical-field','medical-recovery','alchemy-food','coconut-medical','academy-herbalist'].includes(focus)){
   const awards=['STR_SHROOM_RED','STR_SHROOM_WHITE','STR_SHROOM_BROWN','STR_SMALL_MEDIPACK','STR_ORE'];
   const g=data.researchRules.STR_GNOME, disk=data.researchRules.STR_DATA_DISK_B,recipe=a.deterministicManufacture.STR_DATA_DISK_B;
   // A non-consuming research source can be revisited only through the
   // ordinary repeat-research gate and the currently pending free pool.
   if(!g?.needItem||g.destroyItem||!arr(g.requiresBaseFunc).includes('CPU')||
      awards.some(id=>!arr(g.getOneFree).includes(id))||
      !disk?.needItem||!disk.destroyItem||!arr(disk.getOneFree).includes('STR_SECFLOWER')||
      recipe?.materials?.STR_DATA_DISK!==1||recipe?.outputs?.STR_DATA_DISK_B!==1||
      !recipe.requires.includes('STR_SCHOOLING_1')||!recipe.functions.includes('CPU'))
     throw Error('herbalist-medical-sample-source-mismatch');
   focusResearchStages=[
    {research:'STR_GNOME',until:awards,awards},
    ...['STR_SHROOM_BAG','STR_ELERIUM_115','STR_SKINNING','STR_BASIC_INCENDIARIES'].map(research=>({research,until:[research]})),
    {research:'STR_DATA_DISK_B',recipe:'STR_DATA_DISK_B',until:['STR_SECFLOWER'],awards:['STR_SECFLOWER']}
   ];
   if(['medical-field','medical-recovery','alchemy-food','coconut-medical','academy-herbalist'].includes(focus)){
    for(const research of ['STR_MONSTER_HUNT','STR_UNDERGROUND_HUNTING']){
     if(!arr(data.researchRules[research]?.dependencies).includes('STR_SKINNING'))throw Error('herbalist-hunt-focus-source-mismatch:'+research);
     focusResearchStages.push({research,until:[research]});
    }
   }
   if(['medical-recovery','alchemy-food','coconut-medical','academy-herbalist'].includes(focus)){
    const evidence=a.huntRecoveryEvidence;
    if(evidence?.schema!=='ATLAS_CONDITIONAL_HUNT_RECOVERY_V1')throw Error('herbalist-recovery-evidence-required');
    for(const r of Object.values(evidence.routes)){
     focusResearchStages.push({research:r.target,until:[r.target],prepResearch:r.item,recipe:r.recipe,hunt:r.id});
     supplyTargets.push(r.recipe);
    }
   }
   if(['alchemy-food','coconut-medical','academy-herbalist'].includes(focus)){
    const e=a.foodRecoveryEvidence;
    if(e?.schema!=='ATLAS_CONDITIONAL_FOOD_RECOVERY_V1'||e.routes[0]?.items.STR_APPLE!==21||e.routes[1]?.items.STR_MUTANT_EGG!==4||
       !arr(data.researchRules.STR_ALCHEMY?.dependencies).includes('STR_CUISINE')||
       !arr(data.researchRules.STR_CUISINE?.dependencies).includes('STR_MUTANT_EGG')||
       !arr(data.researchRules.STR_POISONED_WEAPONS?.dependencies).includes('STR_MEGASCORPION_POISON'))throw Error('alchemy-food-goal-source-mismatch');
    focusResearchStages.push(
     {research:'STR_APPLE',until:['STR_APPLE'],map:e.routes[0].id},
     {research:'STR_MUTANT_EGG',until:['STR_MUTANT_EGG'],map:e.routes[1].id},
     {research:'STR_CUISINE',until:['STR_CUISINE']},
     {research:'STR_MEGASCORPION_POISON',until:['STR_MEGASCORPION_POISON'],event:e.eventRoute.event},
     ...['STR_POISONED_WEAPONS','STR_ALCHEMY','STR_WINE'].map(research=>({research,until:[research]}))
    );
   }
   if(['coconut-medical','academy-herbalist'].includes(focus)){
    const t=a.tileRecoveryEvidence;
    if(t?.schema!=='ATLAS_CONDITIONAL_SPECIAL_TILE_RECOVERY_V1'||t.route.item!=='STR_COCONUT'||t.route.count<11||
       !arr(data.researchRules.STR_MEDI_KIT?.dependencies).includes('STR_COCONUT'))throw Error('herbalist-coconut-evidence-required');
    focusResearchStages.push(
      {research:'STR_COCONUT',until:['STR_COCONUT'],tile:t.route.block},
      {research:'STR_MEDI_KIT',until:['STR_MEDI_KIT']},
      {research:'STR_MEDI_KIT',until:[],stock:{STR_MEDI_KIT:10},recipe:'STR_MEDI_KIT'}
    );
    supplyTargets.push('item:STR_MEDI_KIT:10');
    repeatManufactureLimits.STR_MEDI_KIT=10;
    a.repeatManufactureLimits={...a.repeatManufactureLimits,...repeatManufactureLimits};
   }
   if(focus==='academy-herbalist'){
    const e=a.academyRecoveryEvidence;
    if(e?.schema!=='ATLAS_CONDITIONAL_ACADEMY_RECOVERY_V1'||e.route.medic!=='STR_SECTOID_MEDIC'||e.route.items.STR_SECTOWEED<7||
       !arr(data.researchRules.STR_PHARMACOLOGY?.dependencies).includes('STR_HEALER_PLUS')||
       !arr(data.researchRules.STR_HERBALIST_TRAINING?.dependencies).includes('STR_PHARMACOLOGY'))throw Error('herbalist-academy-evidence-required');
    focusResearchStages.push(
     {research:'STR_SECTOID_MEDIC',until:['STR_SECTOID_MEDIC','STR_ACADEMY_CORPSE','STR_HEALER_PLUS'],academy:true,awards:['STR_ACADEMY_CORPSE']},
     ...['STR_PHARMACOLOGY','STR_HERBALIST_TRAINING'].map(research=>({research,until:[research]}))
    );
   }
   priorityResearch.push(...new Set(focusResearchStages.flatMap(s=>[s.research,...s.until,...(s.prepResearch?[s.prepResearch]:[])])));
   supplyTargets.push('STR_DATA_DISK_B');
  }
  const focusEvents=['STR_SCHOOLBUS_EVENT',...(['alchemy-food','coconut-medical','academy-herbalist'].includes(focus)?['STR_ASSASSINATION_ATTEMPT']:[])];
  const school=data.researchRules.STR_SCHOOL_BOOKS_ITEM,lib=a.facilities.STR_LIBRARY;
  if(priorityResearch.some(k=>!data.researchRules[k])||school.lookup!=='STR_SCHOOL_BOOKS'||
    !school.needItem||!arr(lib?.provideBaseFunc).includes('LIB')||!arr(lib.requires).includes('STR_LIBRARY')||
    !arr(data.researchRules.STR_SCHOOLING_2.requiresBaseFunc).includes('LIB'))throw Error('herbalist-library-focus-source-mismatch');
  return {id:ID,body:'STR_SOLDIER_NEKOMIMI',resultBody:raw.producedSoldierType,sourceSha256:HASH,
   directResearch:[...raw.requires],requiredFunctions:[...raw.requiresBaseFunc],requiredItems:expected,cost:raw.cost,recoveryTime:raw.recoveryTime,
   forbiddenPreviousTransformations:[...raw.forbiddenPreviousTransformations],
   focus,priorityResearch,focusFacilities,focusEvents,supplyTargets,relevantRecipes:focusResearchStages?focusResearchStages.flatMap(s=>s.recipe?[s.recipe]:[]):[],repeatManufactureLimits,
   ...(focusResearchStages?{focusResearchStages}:{}),
   unmodeled:['other herbalist prerequisites and supply routes intentionally deferred'],
   status:focusResearchStages?'bounded-medical-sample-subgoal-not-reachability-proof':'bounded-library-subgoal-not-reachability-proof'};
 }
 const priority=new Set(),functions=new Set(),facilities=new Set(),stock=new Map(),recipes=new Set(),missing=new Set();
 const recipeLimits={...(a.repeatManufactureLimits||{})},seenItems=new Map();
 const addResearch=id=>{
  if(typeof id!=='string'||id==='STR_UNAVAILABLE')return;
  if(!data.researchRules[id]){missing.add('research:'+id);return;}
  if(priority.has(id))return;
  priority.add(id);
  const r=research[id]||data.researchRules[id];
  for(const k of [...arr(r.requires),...arr(r.dependencies)])addResearch(k);
  for(const f of arr(r.requiresBaseFunc))addFunction(f);
  if(r.needItem)addStock(r.neededItem||id,1);
 };
 const addFunction=f=>{
  if(typeof f!=='string'||functions.has(f))return;
  functions.add(f);
  const providers=Object.entries(a.facilities).filter(([,r])=>arr(r.provideBaseFunc).includes(f)&&!arr(r.requires).includes('STR_UNAVAILABLE')&&!arr(r.buildOverFacilities).length);
  if(!providers.length)missing.add('facility-function:'+f);
  for(const [id,r] of providers){
   if(facilities.has(id))continue;
   facilities.add(id);
   for(const k of arr(r.requires))addResearch(k);
   for(const k of arr(r.requiresBaseFunc))addFunction(k);
   for(const [k,n] of Object.entries(facilityMaterials(r)))addStock(k,n);
  }
 };
 const producers=Object.entries(a.deterministicManufacture||{}).filter(([,r])=>!r.recruitment);
 function addStock(id,qty,depth=0,path=new Set()){
  if(!Number.isSafeInteger(qty)||qty<1||!a.items[id]){missing.add('item:'+id);return;}
  // Max, not sum: this is a candidate-demand bound, not a guaranteed final inventory.
  stock.set(id,Math.max(stock.get(id)||0,qty));
  if(depth>6||path.has(id)||(seenItems.get(id)||0)>=qty)return;
  seenItems.set(id,qty);
  const next=new Set([...path,id]),buy=purchaseRequirements(data,id);
  if(buy){for(const k of buy.research)addResearch(k);for(const f of buy.functions)addFunction(f);}
  const routes=producers.filter(([,r])=>(r.outputs[id]||0)>(r.materials[id]||0));
  if(!buy&&!routes.length)missing.add('unmodeled-supply:'+id);
  for(const [recipe,r] of routes){
   recipes.add(recipe);
   const net=r.outputs[id]-(r.materials[id]||0),batches=Math.ceil(qty/net);
   // Explicit search bound, not a native manufacturing cap.
   recipeLimits[recipe]=Math.max(recipeLimits[recipe]||1,Math.min(32,batches+2));
   for(const k of r.requires)addResearch(k);
   for(const f of r.functions)addFunction(f);
   for(const [k,n] of Object.entries(r.materials))if(k!==id)addStock(k,n*Math.min(32,batches),depth+1,next);
  }
 }
 // Initialize only after helpers are defined. Include direct recruitment gates.
 addResearch(ID);
 for(const p of data.profiles.filter(p=>p.soldierType==='STR_SOLDIER_NEKOMIMI'&&p.sourceType==='direct'))
  for(const k of arr(p.requires))addResearch(k);
 for(const f of raw.requiresBaseFunc)addFunction(f);
 for(const [id,n] of Object.entries(expected))addStock(id,n);
 a.repeatManufactureLimits=recipeLimits;
 return {id:ID,body:'STR_SOLDIER_NEKOMIMI',resultBody:raw.producedSoldierType,sourceSha256:HASH,
  directResearch:[...raw.requires],requiredFunctions:[...raw.requiresBaseFunc],requiredItems:expected,cost:raw.cost,recoveryTime:raw.recoveryTime,
  forbiddenPreviousTransformations:[...raw.forbiddenPreviousTransformations],
  priorityResearch:[...priority].sort(),focusFacilities:[...facilities].sort(),
  supplyTargets:[...stock].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>'item:'+k+':'+v),
  relevantRecipes:[...recipes].sort(),repeatManufactureLimits:recipeLimits,unmodeled:[...missing].sort(),
  status:'planning-goals-not-reachability-proof'};
}
export function herbalistReadiness(world,goal){
 const research=goal.directResearch.filter(k=>!world.researched.has(k)||world.disabled.has(k));
 const functions=goal.requiredFunctions.filter(k=>!world.baseFunctions.has(k));
 const items=Object.fromEntries(Object.entries(goal.requiredItems).map(([k,n])=>[k,Math.max(0,n-(world.items[k]||0))]).filter(([,n])=>n));
 return {research,functions,items,pendingFree:!!world.pendingFree,ready:!research.length&&!functions.length&&!Object.keys(items).length&&!world.pendingFree};
}
