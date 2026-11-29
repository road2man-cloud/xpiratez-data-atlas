// Forward state-space production, independent of legacy career/prefix actions.
// Every edge is an action selected from the current state, then actually applied.
// This is a bounded model graph, NOT a native campaign or exhaustive tree.
import {createHash} from 'node:crypto';
import {createSupplyPlanner} from './atlas-v54-forward-supply.mjs';
import {campaignStartWorld,availableResearch,applyCampaignStartStep,START_RESEARCH,labVerdict} from '../public/soldiers/modern/campaign-start-gate-v1.js';
import {eventScriptVerdict} from '../public/soldiers/modern/event-chronology.js';
import {purchaseVerdict} from '../public/soldiers/modern/campaign-start-reachability-v1.js';
import {facilityRules,facilityMaterials,freeFacilityPosition} from '../public/soldiers/modern/campaign-start-construction-v1.js';
import {herbalistReadiness} from './atlas-v71-herbalist-route.mjs';
import {huntRecoveryActions} from '../public/soldiers/modern/campaign-start-hunt-recovery-v1.js';
import {foodRecoveryActions} from '../public/soldiers/modern/campaign-start-food-recovery-v1.js';
import {tileRecoveryActions} from '../public/soldiers/modern/campaign-start-tile-recovery-v1.js';
import {academyRecoveryActions} from '../public/soldiers/modern/campaign-start-academy-recovery-v1.js';
const arr=x=>Array.isArray(x)?x:[];
const canon=x=>x instanceof Set?[...x].sort().map(canon):x instanceof Map?Object.fromEntries([...x.entries()].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,v])=>[k,canon(v)])):Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).sort();
export function buildCampaignForwardTree(data,snapshot,{maxDepth=5,maxNodes=600,captainEvent=null,resume=null,eventRoutes=[],samplePurchases=false,fixedItems=false,construction=false,manufacturing=false,missions=false,manufactureFocus='all',fixedEventFilter=null,focusNodes=null,priorityResearch=[],priorityOnly=false,supplyTargets=[],financeMode='unlimited',allowSupplyExpansion=false,allowEventExpansion=false,monthScenario=false,monthTwoScenario=false,monthFiveScenario=false,preferSupply=true,allowConstructionExpansion=false,focusFacilities=[],focusFreeAwards=[],herbalistGoal=null}={}){
 if(!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>(data.campaignAssets?.huntRecoveryEvidence?240:160)||!Number.isSafeInteger(maxNodes)||maxNodes<5||maxNodes>100000)throw Error('invalid-forward-bounds');
 if(!['funded','unlimited'].includes(financeMode))throw Error('invalid-finance-mode');
 const unlimited=financeMode==='unlimited';
 if((data.campaignAssets?.huntRecoveryEvidence||data.campaignAssets?.foodRecoveryEvidence||data.campaignAssets?.tileRecoveryEvidence||data.campaignAssets?.academyRecoveryEvidence)&&!unlimited)throw Error('conditional-hunt-requires-unlimited-finance');
 const initial=campaignStartWorld(data,snapshot);
 if(initial.researched.size||initial.disabled.size||initial.pendingFree)throw Error('nonempty-forward-root');
 const nodes=[],worlds=[],edges=[],index=new Map();
 const sampleRules=samplePurchases?Object.entries(data.researchRules).filter(([,r])=>r.needItem&&r.cost>0&&!arr(r.requires).length):[];
 if(!['all','research','supply'].includes(manufactureFocus))throw Error('unknown-manufacture-focus');
 const policy={eventRoutes,samplePurchases,fixedItems,construction,manufacturing,missions,manufactureFocus,fixedEventFilter,supplyTargets,financeMode,monthScenario,monthTwoScenario,monthFiveScenario};
 const sampleTargets=Object.entries(data.researchRules).filter(([,r])=>r.needItem&&r.cost>0&&!arr(r.requires).length);
 const sampleIds=new Set(sampleTargets.map(([id,r])=>r.neededItem||id));
 const recipes=manufacturing?Object.entries(data.campaignAssets?.deterministicManufacture||{}).sort(([a],[b])=>a.localeCompare(b)):[];
 const supplyPlanner=manufactureFocus==='supply'?createSupplyPlanner(recipes,data,supplyTargets,{financeMode}):null;
 if(supplyPlanner&&(!manufacturing||!supplyTargets.length))throw Error('supply-targets-required');
 const lootRoutes=missions?Object.entries(data.campaignAssets?.missionLoot||{}).flatMap(([item,routes])=>routes.map(route=>({item,route}))):[];
 // Deduplicate bundle routes: one event pays the entire bundle once.
 const bundles=new Map();
 if(fixedItems)for(const routes of Object.values(data.campaignAssets?.fixedItemEvents||{}))for(const route of routes){
  const key=JSON.stringify([route.event,route.script.script]);
  if((!fixedEventFilter||fixedEventFilter.includes(route.event))&&!bundles.has(key))bundles.set(key,route);
 }
 const buildings=construction?Object.entries(facilityRules(data)).filter(([,r])=>arr(r.provideBaseFunc).length):[];
 const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
 const deltas=(a,b)=>Object.fromEntries([...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].sort().map(k=>[k,(b?.[k]||0)-(a?.[k]||0)]).filter(([,v])=>v!==0));
 const scope=manufacturing||missions?'BOUNDED_FORWARD_LAB_EVENTS_SUPPLY_CONSTRUCTION_MANUFACTURE_MISSIONS; NO_LEGACY_ACTIONS; NO_NATIVE_CERTIFICATION':fixedItems||construction?'BOUNDED_FORWARD_LAB_EVENTS_SUPPLY_CONSTRUCTION; NO_LEGACY_ACTIONS; NO_NATIVE_CERTIFICATION':eventRoutes.length||samplePurchases?'BOUNDED_FORWARD_LAB_FREE_AWARD_EVENTS_AND_ELIGIBLE_PURCHASES; NO_LEGACY_ACTIONS; NO_NATIVE_CERTIFICATION':'BOUNDED_FORWARD_LAB_FREE_AWARD_AND_OPTIONAL_CAPTAIN_EVENT; NO_LEGACY_ACTIONS; NO_NATIVE_CERTIFICATION';
 function register(world,depth){
  const hash=digest(world);
  if(index.has(hash))return index.get(hash);
  if(nodes.length>=maxNodes)return null;
  const id=nodes.length;
  const menu=availableResearch(world,data);
  const token=world.pendingFree;
  const choices=token?arr(token.choices).filter(k=>data.researchRules[k]&&!world.researched.has(k)&&!world.disabled.has(k)):[];
  const pendingFree=token?{source:token.source,sequential:!!token.sequential,choices}:null;
  nodes.push({id,depth,stateHash:hash,availableResearch:menu,completed:[...world.researched].sort(),disabled:[...world.disabled].sort(),pendingFree,month:world.month,expanded:false,omitted:0,blocked:[]});
  worlds.push(world);index.set(hash,id);return id;
 }
 // Reconstruct each stored state from a previously generated forward edge.
 // Never trust a serialized inventory or inject completion flags.
 const eq=(a,b)=>digest(a)===digest(b);
 const edgeKey=a=>digest(a);
 const processed=new Map();
 const valid=new Set(),blocked=new Set(),firstBranches={};
 let addedSupplyTargets=[],addedEventRoutes=[],addedFixedEvents=[],addedMonthScenario=false,addedMonthTwoScenario=false,addedMonthFiveScenario=false,addedConstruction=false;
 if(resume){
  const previousPolicy={eventRoutes:[],samplePurchases:false,fixedItems:false,construction:false,manufacturing:false,missions:false,manufactureFocus:'all',fixedEventFilter:null,supplyTargets:[],monthScenario:false,monthTwoScenario:false,monthFiveScenario:false,...resume.limits?.policy,financeMode};
  if(allowSupplyExpansion&&previousPolicy.manufactureFocus==='supply'&&manufactureFocus==='supply'&&previousPolicy.supplyTargets.every(id=>supplyTargets.includes(id))){
   addedSupplyTargets=supplyTargets.filter(id=>!previousPolicy.supplyTargets.includes(id));
   previousPolicy.supplyTargets=supplyTargets;
  }
  if(allowEventExpansion&&previousPolicy.eventRoutes.every(r=>eventRoutes.some(x=>eq(x,r)))){
   addedEventRoutes=eventRoutes.filter(r=>!previousPolicy.eventRoutes.some(x=>eq(x,r))).map(r=>r.event);
   previousPolicy.eventRoutes=eventRoutes;
  }
  if(allowEventExpansion&&Array.isArray(previousPolicy.fixedEventFilter)&&Array.isArray(fixedEventFilter)&&previousPolicy.fixedEventFilter.every(k=>fixedEventFilter.includes(k))){
   addedFixedEvents=fixedEventFilter.filter(k=>!previousPolicy.fixedEventFilter.includes(k));previousPolicy.fixedEventFilter=fixedEventFilter;
  }
  if(allowEventExpansion&&monthScenario&&!previousPolicy.monthScenario){addedMonthScenario=true;previousPolicy.monthScenario=true;}
  if(allowEventExpansion&&monthTwoScenario&&!previousPolicy.monthTwoScenario){addedMonthTwoScenario=true;previousPolicy.monthTwoScenario=true;}
  if(allowEventExpansion&&monthFiveScenario&&!previousPolicy.monthFiveScenario){addedMonthFiveScenario=true;previousPolicy.monthFiveScenario=true;}
  if(allowConstructionExpansion&&construction&&!previousPolicy.construction){addedConstruction=true;previousPolicy.construction=true;}
  if(resume.schema!=='ATLAS_CAMPAIGN_FORWARD_TREE_V1'||resume.sourceMetadataSha256!==snapshot.sourceFingerprint||
   resume.difficulty!==snapshot.difficulty||!eq(resume.regions,snapshot.regions??null)||!eq(resume.countries,snapshot.countries??null)||
   !eq(resume.limits?.captainEvent??null,captainEvent)||!eq(previousPolicy,policy)||((resume.limits?.policy?.financeMode??'funded')==='unlimited'&&!unlimited)||maxDepth<resume.limits.maxDepth||maxNodes<resume.nodes.length)
   throw Error('forward-resume-identity-mismatch');
  if(!Array.isArray(resume.nodes)||!Array.isArray(resume.edges)||!resume.nodes.length)throw Error('forward-resume-invalid');
  const parents=new Map();
  for(const e of resume.edges){
   if(!Number.isInteger(e.from)||!Number.isInteger(e.to)||e.from<0||e.to<0||e.from>=resume.nodes.length||e.to>=resume.nodes.length)throw Error('forward-resume-bad-edge');
   if(e.from<e.to&&!parents.has(e.to))parents.set(e.to,e);
   if(!processed.has(e.from))processed.set(e.from,new Set());
   const seen=processed.get(e.from),key=edgeKey(e.action);
   if(seen.has(key))throw Error('forward-resume-duplicate-edge');seen.add(key);
   for(const k of e.added||[])valid.add(k);
   if(e.from===0)firstBranches[e.action.id]=e.to;
  }
  for(const [id,n] of resume.nodes.entries()){
   if(n.id!==id)throw Error('forward-resume-node-order');
   let world=initial;
   if(id){
    const e=parents.get(id);
    if(!e||!worlds[e.from])throw Error('forward-resume-parent-missing:'+id);
    if(['research','repeatResearch'].includes(e.action.type)&&!nodes[e.from].availableResearch.includes(e.action.id))throw Error('forward-resume-illegal-research:'+id);
    const result=applyCampaignStartStep(worlds[e.from],e.action,data);
    if(!result.ok)throw Error('forward-resume-replay:'+id+':'+result.reason);
    world=result.world;
   }
   if(digest(world)!==n.stateHash||!eq(availableResearch(world,data),n.availableResearch)||!eq([...world.researched].sort(),n.completed)||!eq([...world.disabled].sort(),n.disabled))throw Error('forward-resume-state-mismatch:'+id);
   if(index.has(n.stateHash))throw Error('forward-resume-duplicate-state');
   nodes.push(structuredClone(n));worlds.push(world);index.set(n.stateHash,id);
   if(addedSupplyTargets.length||addedEventRoutes.length||addedFixedEvents.length||addedMonthScenario||addedMonthTwoScenario||addedMonthFiveScenario||addedConstruction){nodes[id].expanded=false;nodes[id].frontierReason='action-policy-expanded';nodes[id].candidateCount=null;}
   const seen=processed.get(id)||new Set();
   const retryFinance=b=>unlimited&&b.action?.financeMode==='unlimited'&&['funded-purchase-price-or-funds','manufacture-bundle-funds','facility-funds-unavailable'].includes(b.reason);
   nodes[id].blocked=(n.blocked||[]).filter(b=>!retryFinance(b));
   for(const b of nodes[id].blocked){seen.add(edgeKey(b.action));blocked.add(b.action.id||b.action.research);}
   processed.set(id,seen);
  }
  edges.push(...structuredClone(resume.edges));
 }else register(initial,0);
 if(JSON.stringify(nodes[0].availableResearch)!==JSON.stringify(Object.keys(START_RESEARCH).sort()))throw Error('forward-root-menu-mismatch');
 const previousStates=nodes.length,previousEdges=edges.length;
 // A focused continuation is a scheduling policy, not a different ruleset.
 // Existing graph and unvisited frontier are retained; no state injection.
 if(focusNodes!==null&&(!resume||!Array.isArray(focusNodes)||!focusNodes.length||focusNodes.some(id=>!Number.isSafeInteger(id)||id<0||id>=previousStates)))throw Error('invalid-forward-focus-nodes');
 if(!Array.isArray(priorityResearch)||priorityResearch.some(id=>!data.researchRules[id]))throw Error('invalid-forward-priority-research');
 const priority=new Set(priorityResearch);
 if(priorityOnly&&(!focusNodes||!priority.size))throw Error('priority-only-requires-focused-research');
 if(herbalistGoal?.focusResearchStages&&(!priorityOnly||!focusNodes))throw Error('ordered-herbalist-focus-requires-priority-only');
 if(!Array.isArray(focusFacilities)||focusFacilities.some(id=>!facilityRules(data)[id]))throw Error('invalid-forward-focus-facilities');
 const focusFacilitySet=new Set(focusFacilities);
 if(!Array.isArray(focusFreeAwards)||focusFreeAwards.some(id=>!data.researchRules[id])||focusFreeAwards.length&&!priorityOnly)throw Error('invalid-forward-focus-free-awards');
 const preferred=a=>['buildFacility','finishFacility'].includes(a.type)?(focusFacilitySet.size?focusFacilitySet.has(a.id):priority.has(a.id)):priority.has(a.id||a.research)||['conditionalMonth','conditionalNextMonth','conditionalMonthFive'].includes(a.type)||a.type==='acquireEventItems'&&(priority.has(a.item)||herbalistGoal?.focusEvents?.includes(a.event))||a.type==='freeResearch'&&priority.has(a.source)||preferSupply&&!!supplyPlanner&&['manufactureBundle','acquireFundedPurchase'].includes(a.type);
 const queue=focusNodes===null?null:[...new Set(focusNodes)];
 const queued=new Set(queue||[]);
 const oldOutgoing=new Map();
 if(queue)for(const e of edges){if(!oldOutgoing.has(e.from))oldOutgoing.set(e.from,[]);oldOutgoing.get(e.from).push(e);}
 const schedule=id=>{if(queue&&!queued.has(id)){queued.add(id);queue.push(id);}};
 let visitedThisRun=0;
 for(let cursor=0;cursor<(queue?queue.length:nodes.length);cursor++){
  const i=queue?queue[cursor]:cursor;
  visitedThisRun++;
  const n=nodes[i],w=worlds[i],pending=n.pendingFree;
  let actions=pending?(pending.sequential?pending.choices.slice(0,1):pending.choices).map(research=>({type:'freeResearch',source:pending.source,research,assumeOutcome:!pending.sequential&&pending.choices.length>1})):
   n.availableResearch.map(id=>w.researched.has(id)?{type:'repeatResearch',id,assumeAvailability:true}:{type:'research',id});
  // The first event is an explicitly conditional separate action, not a lab
  // topic. Its native scheduling is not modeled. Never grant it at the root.
  if(!pending&&i!==0&&captainEvent&&!w.researched.has(captainEvent.research)&&!w.generatedEvents?.[captainEvent.event])
   actions.push({type:'eventResearch',event:captainEvent.event,script:captainEvent.script,research:captainEvent.research,assumeOutcome:true});
  if(!pending&&i!==0){
   if(monthScenario&&w.month===0&&w.score==null&&w.researched.has('STR_SCHOOLING_1'))actions.push({type:'conditionalMonth',month:1,score:0,assumeOutcome:true});
   if(monthTwoScenario&&w.month===1&&w.conditionalMonthScenario?.month===1&&w.generatedEvents?.STR_DELINQUENT_SPORTS_BAD===1&&Number.isFinite(w.score))actions.push({type:'conditionalNextMonth',month:2,score:0,assumeOutcome:true});
   if(monthFiveScenario&&w.month===2&&w.conditionalMonthScenario?.month===2&&w.generatedEvents?.STR_DELINQUENT_SCHOOL_GOOD===1&&Number.isFinite(w.score)&&active(w,'STR_WEIRDNESS'))actions.push({type:'conditionalMonthFive',month:5,score:0,assumeOutcome:true});
   for(const route of eventRoutes){
    if(route.requiredMonth!=null&&(w.month!==route.requiredMonth||w.conditionalMonthScenario?.month!==route.requiredMonth||w.generatedEvents?.[route.priorEvent]!==1))continue;
    if(w.researched.has(route.research)||w.disabled.has(route.research)||w.generatedEvents?.[route.event])continue;
    const triggerItems={...w.otherItems};
    for(const [k,v] of Object.entries(w.items))triggerItems[k]=(triggerItems[k]||0)+v;
    const v=eventScriptVerdict({...route.script,eventId:route.event},{...w,triggerItems,triggerFacilities:w.globalFacilities},{mode:'current'});
    if(v.blocked.length||v.unknown.length)continue;
    const action={type:'eventResearch',event:route.event,script:route.script.script,research:route.research,assumeOutcome:true};
    if(!actions.some(a=>edgeKey(a)===edgeKey(action)))actions.push(action);
   }
   if(fixedItems)for(const route of bundles.values()){
    if(w.generatedEvents?.[route.event])continue;
    const triggerItems={...w.otherItems};
    for(const [k,v] of Object.entries(w.items))triggerItems[k]=(triggerItems[k]||0)+v;
    const v=eventScriptVerdict({...route.script,eventId:route.event},{...w,triggerItems,triggerFacilities:w.globalFacilities},{mode:'current'});
    if(v.blocked.length||v.unknown.length)continue;
    const item=Object.keys(route.items).sort()[0];
    actions.push({type:'acquireEventItems',event:route.event,script:route.script.script,item,count:route.items[item],assumeOutcome:true,...(route.outcome==null?{}:{outcome:route.outcome})});
   }
   if(construction){
    for(const f of w.baseLayout||[])if(!f.complete)actions.push({type:'finishFacility',id:f.id,x:f.x,y:f.y,waitDays:Math.max(0,f.readyDay-w.elapsedBuildDays)});
    for(const [id,r] of buildings){
     if(!arr(r.provideBaseFunc).some(k=>!w.baseFunctions.has(k))||w.baseLayout?.some(f=>f.id===id))continue;
     if(!arr(r.requires).every(k=>active(w,k))||arr(r.requires).includes('STR_UNAVAILABLE')||!arr(r.requiresBaseFunc).every(k=>w.baseFunctions.has(k)))continue;
     if(!Number.isSafeInteger(r.buildCost)||r.buildCost<0||(!unlimited&&w.funds<r.buildCost))continue;
     if(arr(r.forbiddenBaseFunc).some(k=>w.baseFunctions.has(k))||[...w.facilities].some(f=>arr(facilityRules(data)[f]?.forbiddenBaseFunc).some(k=>arr(r.provideBaseFunc).includes(k))))continue;
     if(Object.entries(facilityMaterials(r)).some(([k,v])=>(w.items[k]||0)<v))continue;
     const pos=freeFacilityPosition(w,id,data);
     if(pos)actions.push({type:'buildFacility',id,...pos});
    }
   }
   // The full deterministic raw recipe is applied atomically. One batch per
   // recipe is a declared finite exploration bound, not an engine restriction.
   if(supplyPlanner)actions.push(...supplyPlanner(w));
   actions.push(...huntRecoveryActions(w,data),...foodRecoveryActions(w,data),...tileRecoveryActions(w,data),...academyRecoveryActions(w,data));
   if(manufacturing&&!supplyPlanner)for(const [recipe,r] of recipes){
    if(w.forwardManufactureCounts?.[recipe]||!r.requires.every(k=>active(w,k))||!r.functions.every(k=>w.baseFunctions.has(k))||(!unlimited&&w.funds<r.cost))continue;
    if(Object.entries(r.materials).some(([k,v])=>(w.items[k]||0)<v))continue;
    if(manufactureFocus==='research'&&!Object.keys(r.outputs).some(item=>sampleIds.has(item)&&!(w.items[item]>0)))continue;
    actions.push({type:'manufactureBundle',recipe,count:1});
   }
   if(missions)for(const {item,route} of lootRoutes){
    if(w.completedMissions?.has(route.deployment)||w.disabled.has(route.research)||w.researched.has(route.research))continue;
    if(!route.craftResearch.every(k=>active(w,k)))continue;
    const v=eventScriptVerdict({...route.script,mode:'fixed',eventId:'MISSION:'+route.deployment},w,{mode:'current'});
    if(v.blocked.length||v.unknown.length)continue;
    actions.push({type:'missionResearch',deployment:route.deployment,script:route.script.script,research:route.research,assumeOutcome:true,recoverFixedItem:{item,count:route.count,terrain:route.terrain,block:route.block,craft:route.craft,assumeTransport:true,assumeRecovery:true}});
   }
   // Only acquire a missing sample if it would immediately enable an otherwise
   // legal project and the source-backed purchase gate already passes.
   const wanted=new Set();
   for(const [id,r] of sampleRules){
    const item=r.neededItem||id;
    if(wanted.has(item)||w.researched.has(id)||w.disabled.has(id)||(w.items[item]||0)>0)continue;
    if(arr(r.requiresBaseFunc).some(k=>!w.baseFunctions.has(k)))continue;
    const hypothetical={...w,items:{...w.items,[item]:1}};
    if(!labVerdict(hypothetical,id,data).ok)continue;
    try{purchaseVerdict(w,item,1,data);}catch{continue;}
    wanted.add(item);
    actions.push({type:'acquirePurchase',item,count:1});
   }
  }
  if(unlimited)actions=actions.map(a=>['acquireFundedPurchase','manufactureBundle','buildFacility'].includes(a.type)?{...a,financeMode:'unlimited'}:a);
  const seen=processed.get(i)||new Set();
  const remaining=actions.filter(a=>!seen.has(edgeKey(a)));
  if(priority.size)remaining.sort((a,b)=>Number(preferred(b))-Number(preferred(a)));
  // Optional focused scheduling: explore just the first listed legal random award.
  // Do not change the pending pool or native probability, and count all omitted actions.
  const chosenAward=pending&&!pending.sequential&&focusFreeAwards.length?(pending.choices.length===1?pending.choices[0]:focusFreeAwards.find(id=>pending.choices.includes(id))):null;
  // Explicit ordered subgoals are a bounded scheduling policy. They select
  // only actions already present in the normal legal candidate menu.
  const stages=herbalistGoal?.focusResearchStages;
  const stage=stages?.find(s=>s.until.some(id=>!active(w,id))||Object.entries(s.stock||{}).some(([id,n])=>(w.items[id]||0)<n));
  const stageAward=pending&&stage?.research===pending.source?
   (pending.sequential?pending.choices[0]:pending.choices.length===1?pending.choices[0]:stage.awards?.find(id=>pending.choices.includes(id))):null;
  const wantedAction=a=>{
   if(stages){
    if(!stage)return false;
    if(pending)return a.type==='freeResearch'&&a.source===stage.research&&a.research===stageAward;
    if(stage.stock)return a.type==='manufactureBundle'&&a.recipe===stage.recipe;
    if(stage.academy){
     if(n.availableResearch.includes(stage.research))return a.type==='research'&&a.id===stage.research;
     return a.type==='recoverAcademyBundle'&&!active(w,stage.research);
    }
    if(stage.tile){
     if(n.availableResearch.includes(stage.research))return a.type==='research'&&a.id===stage.research;
     return a.type==='recoverSpecialTiles'&&a.block===stage.tile;
    }
    if(stage.map||stage.event){
     if(n.availableResearch.includes(stage.research))return a.type==='research'&&a.id===stage.research;
     return stage.map?a.type==='recoverFoodMapBlock'&&a.block===stage.map:a.type==='acquireEventItems'&&a.event===stage.event;
    }
    if(stage.hunt){
     if(n.availableResearch.includes(stage.research))return a.type==='research'&&a.id===stage.research;
     if(actions.some(x=>x.type==='manufactureBundle'&&x.recipe===stage.recipe))return a.type==='manufactureBundle'&&a.recipe===stage.recipe;
     if(n.availableResearch.includes(stage.prepResearch)&&!active(w,stage.prepResearch))return a.type==='research'&&a.id===stage.prepResearch;
     return a.type==='recoverHuntCorpse'&&a.deployment===stage.hunt;
    }
    if(['research','repeatResearch'].includes(a.type))return a.id===stage.research;
    return a.type==='manufactureBundle'&&a.recipe===stage.recipe&&!n.availableResearch.includes(stage.research);
   }
   return pending&&!pending.sequential&&focusFreeAwards.length?a.type==='freeResearch'&&a.research===chosenAward:preferred(a);
  };
  const selected=priorityOnly?remaining.filter(wantedAction):remaining;
  n.candidateCount=actions.length;
  n.omitted=0;
  if(n.depth>=maxDepth){n.frontierReason=remaining.length?'depth-bound':null;n.omitted=remaining.length;n.expanded=!remaining.length;continue;}
  const deferred=remaining.length-selected.length;
  n.omitted=deferred;
  if(queue)for(const e of oldOutgoing.get(i)||[])if(!priorityOnly||wantedAction(e.action))schedule(e.to);
  for(const action of selected){
   const result=applyCampaignStartStep(w,action,data);
   if(!result.ok){n.blocked.push({action,reason:result.reason});blocked.add(action.id||action.research);continue;}
   const j=register(result.world,n.depth+1);
   if(j===null){n.omitted++;continue;}
   schedule(j);
   const next=nodes[j],after=result.world;
   const e={from:i,to:j,action,added:diff(after.researched,w.researched),newlyAvailable:diff(new Set(next.availableResearch),new Set(n.availableResearch)),noLongerAvailable:diff(new Set(n.availableResearch),new Set(next.availableResearch)),newlyDisabled:diff(after.disabled,w.disabled),reopened:diff(w.disabled,after.disabled),conditional:!!result.assumed||action.type==='eventResearch',itemDelta:deltas(w.items,after.items),addedFunctions:diff(after.baseFunctions,w.baseFunctions),fundsDelta:after.funds-w.funds,buildDaysDelta:(after.elapsedBuildDays||0)-(w.elapsedBuildDays||0),manufactureHoursDelta:(after.forwardManufactureHours||0)-(w.forwardManufactureHours||0),notes:result.notes||[]};
   edges.push(e);
   if(i===0)firstBranches[action.id]=j;
   for(const id of e.added)valid.add(id);
  }
  n.expanded=n.omitted===0;n.frontierReason=n.omitted>deferred?'node-bound':deferred?'priority-deferred':null;
 }
 const incomplete=nodes.filter(n=>!n.expanded).length;
 const herbalistStates=herbalistGoal?worlds.map((w,id)=>({id,...herbalistReadiness(w,herbalistGoal)})):null;
 return {schema:'ATLAS_CAMPAIGN_FORWARD_TREE_V1',scope:resume?.projection?'FOCUSED_ANCESTOR_CONTINUATION; '+scope:scope,...(resume?.projection?{projection:resume.projection}:{}),financeMode,legacyFundingPrefix:!!(resume&&(resume.legacyFundingPrefix||(resume.limits?.policy?.financeMode??'funded')==='funded')), 
  difficulty:snapshot.difficulty,regions:snapshot.regions??null,countries:snapshot.countries??null,sourceMetadataSha256:snapshot.sourceFingerprint,
  limits:{maxDepth,maxNodes,depthUnit:'actions',captainEvent:captainEvent??null,policy},
  excluded:[samplePurchases?'non-purchase sample acquisition and purchase cost/delivery':'physical sample acquisition beyond starting inventory and research grants',construction?'alternative facility placements, replacements, funding and full calendar':'facility construction',fixedItems?'events outside selected fixed bundles and research routes':'events outside selected routes',missions?'missions outside indexed fixed loot; tactical victory, transport and recovery':'mission rewards',manufacturing?'unconfigured repeat batches, special/random recipes and manufacturing workforce/calendar':'manufacturing','native research duration and event scheduler','economy and full base simulation',...(monthScenario?['month-one rating zero explicitly assumed; native monthly events, income and calendar not replayed']:[]),...(unlimited?['affordability excluded on newly tagged paid actions; historical balances and event predicates preserved']:[]),...(manufactureFocus==='research'?['manufacturing without a currently missing research sample; intermediate material chains not exhaustive']:[]),...(fixedEventFilter?['fixed events outside selected filter']:[]),...(supplyPlanner?['supply exploration limited to declared targets and six intermediate recipe levels; declared per-recipe batch bounds']:[])],
  ...(data.campaignAssets?.huntRecoveryEvidence?{conditionalHuntScope:'selected corpse recovery assumptions only; transport purchase and native mission, combat, scoring, losses and calendar not simulated'}:{}),
  ...(data.campaignAssets?.foodRecoveryEvidence?{conditionalFoodScope:'selected map block placement and intact consumable recovery assumed; no native mission or economic certification'}:{}),
  ...(data.campaignAssets?.tileRecoveryEvidence?{conditionalTileScope:'selected special map objects survive until full victory and recovery; no native mission receipt'}:{}),
  ...(data.campaignAssets?.academyRecoveryEvidence?{conditionalAcademyScope:'one selected encounter, capture and tile recovery conditional; no native battle receipt'}:{}),
  ...(herbalistGoal?{herbalistGoal,herbalistStates,herbalistReadyStates:herbalistStates.filter(x=>x.ready).map(x=>x.id)}:{}),
  initialMenu:nodes[0].availableResearch,firstBranches,nodes,edges,
  continuation:resume?{previousStates,previousEdges,newStates:nodes.length-previousStates,newEdges:edges.length-previousEdges,previousGraphHash:digest(resume),addedSupplyTargets,addedEventRoutes,addedFixedEvents,addedMonthScenario,addedMonthTwoScenario,addedMonthFiveScenario,addedConstruction,focusFacilities,focusFreeAwards,focusNodes,priorityResearch,priorityOnly,preferSupply,visitedThisRun,deferredPreviousStates:queue?previousStates-[...queued].filter(id=>id<previousStates).length:0}:null,
  summary:{supplyTargetRecipes:supplyTargets,supplyTargetManufactureEdges:edges.filter(e=>e.action.type==='manufactureBundle'&&supplyTargets.includes(e.action.recipe)).length,fundedPurchaseEdges:edges.filter(e=>e.action.type==='acquireFundedPurchase'&&e.action.financeMode!=='unlimited').length,unlimitedFinanceEdges:edges.filter(e=>e.action.financeMode==='unlimited').length,manufactureResearchUnlockEdges:edges.filter(e=>e.action.type==='manufactureBundle'&&e.newlyAvailable.length).length,indexedDeterministicRecipes:recipes.length,indexedMissionLootRoutes:lootRoutes.length,actionTypes:edges.reduce((a,e)=>(a[e.action.type]=(a[e.action.type]||0)+1,a),{}),states:nodes.length,edges:edges.length,initialBranches:Object.keys(firstBranches).length,distinctCompletedResearch:valid.size,researchIds:[...valid].sort(),expandedStates:nodes.length-incomplete,frontierStates:incomplete,omittedActions:nodes.reduce((s,n)=>s+n.omitted,0),rejectedActions:nodes.reduce((s,n)=>s+n.blocked.length,0),rejectedTopics:[...blocked].filter(Boolean).sort(),maxReachedDepth:Math.max(...nodes.map(n=>n.depth)),gameCertified:0,exhaustive:false}};
}
