// V160: house victory, protected award and knight-compatible continuation. All state changes use the existing
// transactional campaign action engine; no researched/history flags injected.
import assert from 'node:assert/strict';
const A=x=>Array.isArray(x)?x:[];
const active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const sum=v=>Object.values(v).reduce((a,b)=>a+b,0);
const count=(w,id)=>w.items[id]||0;
const delta=(a,b)=>Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
const TARGET='STR_NEPHILIM_LEGACY', MEAL='STR_ETHEREAL_MEAL';
export function continueCivilization({world,supply,data,raw,apply,stats,labVerdict,facilityMaterials,purchaseVerdict,maxCalls=900}){
 let w=world, calls=0, limit=maxCalls, phase='initial', preferred=null;
 const actions=[],accepted=[],rejected=[],blocked=[],goals=[],stack=new Set();
 const rules=data.researchRules;
 const t=data.transformations.find(x=>x.id===TARGET);assert(t,'missing transformation');
 assert.deepEqual(t.requiredItems,{[MEAL]:3});
 assert(t.requiresBaseFunc.includes('PSION'));
 const rr=raw.research[TARGET];assert(rr,'missing raw research');
 assert.deepEqual([...A(rr.dependencies)].sort(),[...A(rules[TARGET].dependencies)].sort(),'research dependency drift');
 assert.deepEqual([...A(rr.requiresBaseFunc)].sort(),[...A(rules[TARGET].requiresBaseFunc)].sort(),'research facility drift');
 const baseline=stats(w);
 function enter(key,fn){
  if(stack.has(key)||stack.size>=22||calls>=limit)return false;
  calls++;
  stack.add(key);try{return fn();}finally{stack.delete(key);}
 }
 function attempt(a){
  if(!a||calls>=limit)return false;
  calls++;
  const r=apply(w,a);
  if(!r.ok){rejected.push({phase,action:a,reason:r.reason});return false;}
  const before=w;w=r.world;actions.push(a);
  accepted.push({phase,actionIndex:actions.length-1,type:a.type,addedResearch:[...w.researched].filter(k=>!before.researched.has(k)),assumed:r.assumed===true,notes:r.notes||[]});
  return true;
 }
 function resolve(preferred){
  for(let i=0;i<32&&w.pendingFree;i++){
   const p=w.pendingFree,c=p.sequential?p.choices.slice(0,1):p.choices;
   const id=c.includes(preferred)?preferred:c[0];
   if(!id||!attempt({type:'freeResearch',source:p.source,research:id,assumeOutcome:!p.sequential&&p.choices.length>1}))return false;
  }return !w.pendingFree;
 }
 function direct(id){
  const a=supply.victory(w,id)||supply.award(w,id);
  if(a&&attempt(a)&&resolve(id)&&active(w,id))return true;
  return active(w,id);
 }
 // Event prerequisites are developed as ordinary research, then the existing
 // time action and exact event adapter determine whether delivery is reachable.
 function eventPrerequisites(id){
  for(const row of A(data.eventResearchSources?.[id])){
   for(const spec of A(row.scripts).slice(0,3)){
    if(Object.keys(spec.otherConditions||{}).some(k=>!['minDifficulty','maxDifficulty'].includes(k)))continue;
    if(spec.otherConditions?.minDifficulty>w.difficulty||spec.otherConditions?.maxDifficulty<w.difficulty)continue;
    if(A(spec.researchNegative).some(k=>active(w,k)))continue;
    if(!A(spec.researchPositive).every(k=>research(k)))continue;
    if(A(spec.itemPositive).length||A(spec.facilityPositive).some(k=>!w.facilities.has(k)))continue;
    const m=spec.firstMonth??0;
    if(w.month<m&&!attempt({type:'advanceMonth',month:m,assumeContinuity:true}))continue;
    if(direct(id))return true;
   }
  }return false;
 }
 function facility(func){
  if(w.baseFunctions.has(func))return true;
  return enter('f:'+func,()=>{
   const candidates=Object.entries(raw.facilities).filter(([id,r])=>!w.facilities.has(id)&&!A(r.buildOverFacilities).length&&A(r.provideBaseFunc).includes(func));
   const priority=id=>id==='STR_PSIONIC_LABORATORY'||id==='STR_GDX_LAB'?0:id==='STR_BLACK_TOWER'?1:2;
   candidates.sort((a,b)=>priority(a[0])-priority(b[0])||A(a[1].requires).length-A(b[1].requires).length);
   for(const [id,r] of candidates){
    if(A(r.requires).includes('STR_UNAVAILABLE')||A(r.forbiddenBaseFunc).some(k=>w.baseFunctions.has(k))||A(r.requires).some(k=>A(rules[k]?.requiresBaseFunc).includes(func)))continue;
    if(!A(r.requires).every(k=>research(k))||!A(r.requiresBaseFunc).every(k=>facility(k)))continue;
    let mats;try{mats=facilityMaterials(r);}catch{continue;}
    if(!Object.entries(mats).every(([k,n])=>material(k,n)))continue;
    if(attempt({type:'acquireFacility',id})&&w.baseFunctions.has(func))return true;
   }
   blocked.push({phase,function:func,candidates:candidates.map(([id,r])=>({id,requires:A(r.requires).filter(k=>!active(w,k))}))});return false;
  });
 }
 function material(id,n=1){
  if(count(w,id)>=n)return true;
  return enter('i:'+id,()=>{
   if(!resolve())return false;
   const item=raw.items[id];
   for(const [src,grants] of Object.entries(data.campaignAssets.researchGrants||{}))if(grants[id]>0&&!active(w,src)){research(src);if(count(w,id)>=n)return true;}
   // Use exact fixed manufacturing recipes before quantity-abstracted supply
   // for Ethereal Meals. Record actual input debits and output quantities.
   const recipes=A(data.itemSupply?.[id]?.manufacture).filter(r=>r.id&&r.weight===undefined&&Number.isSafeInteger(r.quantity)&&r.quantity>0);
   if(id!==MEAL){
    const a=supply.action(w,id,n);if(a&&attempt(a)&&count(w,id)>=n)return true;
   }
   if(item?.costBuy>0&&[...A(item.requires),...A(item.requiresBuy)].every(k=>research(k))&&A(item.requiresBuyBaseFunc).every(k=>facility(k))){
    const qty=n-count(w,id);try{purchaseVerdict(w,id,qty,data);if(attempt({type:'acquirePurchase',item:id,count:qty})&&count(w,id)>=n)return true;}catch{}
   }
   for(const r of recipes){
    const src=raw.manufacture[r.id];if(!src||src.randomProducedItems||src.producedItems&&src.producedItems[id]!==r.quantity)continue;
    if(!A(r.requires).every(k=>research(k))||!A(r.requiresBaseFunc).every(k=>facility(k)))continue;
    let qty=Math.ceil((n-count(w,id))/r.quantity);
    if(qty<=0)return true;
    if(!Object.entries(r.requiredItems||{}).every(([k,v])=>material(k,v*qty)))continue;
    while(qty-->0&&count(w,id)<n){
     const before=count(w,id);if(!attempt({type:'manufacture',item:id,recipe:r.id,count:1})||count(w,id)<=before)break;
    }
    if(count(w,id)>=n)return true;
   }
   // No synthetic meal refill: a fixed source action must be independently
   // available for every item, and the report preserves conditional proofs.
   if(id!==MEAL){const a=supply.action(w,id,n);if(a&&attempt(a)&&count(w,id)>=n)return true;}
   blocked.push({phase,item:id,minimum:n,stock:count(w,id),recipes:recipes.map(r=>r.id)});return false;
  });
 }
 function research(id){
  if(active(w,id))return true;
  if(w.disabled.has(id)||!rules[id])return false;
  return enter('r:'+id,()=>{
   const r=rules[id];
   if(!resolve(id))return false;
   const lab=()=>{
    if(!(r.cost>0)||A(r.requires).length||w.researched.has(id)||calls>=limit)return false;
    if(A(r.dependencies).some(k=>!w.researched.has(k))&&![...w.researched].some(k=>A(rules[k]?.unlocks).includes(id)))return false;
    if(r.needItem&&!material(r.neededItem||id))return false;
    if(!A(r.requiresBaseFunc).every(k=>facility(k)))return false;
    const v=labVerdict(w,id,data);
    return v.ok&&attempt({type:'research',id})&&resolve(id)&&active(w,id);
   };
   if(direct(id))return true;
   // Try known, already-researched donors first, before deep material recursion.
   if(quickAward(id))return true;
   if(labVerdict(w,id,data).ok&&lab())return true;
   // Complete prerequisites in their declared order; auto topics are not
   // manually granted. Recheck after each actual transition.
   for(const k of A(r.dependencies)){if(!active(w,k))research(k);if(active(w,id))return true;}
   if(direct(id)||eventPrerequisites(id)||lab())return true;
   // Lookup aliases must be obtained by the source topic, never as zero-cost lab actions.
   for(const [src,d] of Object.entries(rules))if(d.lookup===id&&!w.disabled.has(src)&&!active(w,src)){research(src);if(active(w,id))return true;}
   const donors=[];
   for(const [src,d] of Object.entries(rules)){
    if(src===id||w.disabled.has(src))continue;
    if(A(d.getOneFree).includes(id))donors.push({src,gate:null});
    for(const [gate,ids] of Object.entries(d.getOneFreeProtected||{}))if(A(ids).includes(id))donors.push({src,gate});
   }
   donors.sort((a,b)=>Number(active(w,b.src))-Number(active(w,a.src))||Number(!a.gate)-Number(!b.gate));
   for(const {src,gate} of donors){
    if(gate&&!active(w,gate)&&!research(gate))continue;
    if(!active(w,src)&&!research(src))continue;
    if(active(w,id))return true;
    const d=rules[src];if(d.needItem&&!material(d.neededItem||src))continue;
    if(!A(d.requiresBaseFunc).every(k=>facility(k)))continue;
    if(labVerdict(w,src,data,{repeat:true}).ok&&attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(id)&&active(w,id))return true;
   }
   // Unlock routes and indexed mission prerequisites are attempted only by
   // regular research; zero-cost topics must be completed by the engine.
   for(const [src,d] of Object.entries(rules))if(A(d.unlocks).includes(id)&&!active(w,src)&&!stack.has('r:'+src)){
    research(src);if(active(w,id)||lab())return true;
   }
   for(const route of A(data.missionResearchSources?.[id]))for(const s of A(route.scripts).slice(0,3)){
    if(Object.keys(s.otherConditions||{}).length)continue;
    if(A(s.researchPositive).every(k=>research(k))&&direct(id))return true;
   }
   if(active(w,id)||lab()||direct(id))return true;
   blocked.push({phase,research:id,cost:r.cost,missingDependencies:A(r.dependencies).filter(k=>!active(w,k)),missingFunctions:A(r.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),donors});return false;
  });
 }
 function goal(label,fn){phase=label;const before=actions.length,c0=calls;limit=calls+maxCalls;const ok=fn();goals.push({label,ok:!!ok,actions:actions.length-before,calls:calls-c0,budget:maxCalls});}
 // Stable, per-target priority. Use source-specific free awards before
 // supply trees (especially ship junkyard / necroplane circular dependencies).
 function quickAward(id){
  if(active(w,id))return true;
  if(w.pendingFree||w.disabled.has(id))return false;
  const candidates=Object.entries(rules).filter(([src,r])=>active(w,src)&&src!==id&&(A(r.getOneFree).includes(id)||Object.entries(r.getOneFreeProtected||{}).some(([k,ids])=>active(w,k)&&A(ids).includes(id))));
  candidates.sort((a,b)=>Number(!!a[1].needItem)-Number(!!b[1].needItem)||Number(count(w,b[1].neededItem||b[0])>0)-Number(count(w,a[1].neededItem||a[0])>0));
  for(const [src,r] of candidates.slice(0,16)){
   if(r.needItem&&count(w,r.neededItem||src)<1){
    const supplyAction=supply.action(w,r.neededItem||src,1);
    if(!supplyAction||!attempt(supplyAction))continue;
   }
   if(A(r.requiresBaseFunc).some(k=>!w.baseFunctions.has(k)))continue;
   if(labVerdict(w,src,data,{repeat:true}).ok&&attempt({type:'repeatResearch',id:src,assumeAvailability:true})&&resolve(id)&&active(w,id))return true;
  }return active(w,id);
 }
 function rank(id){
  if(active(w,id))return true;
  const e=raw.events[id],s=raw.eventScripts[id];
  if(!e||!s||JSON.stringify(e.researchList)!==JSON.stringify([id]))return false;
  for(const [k,v] of Object.entries(s.researchTriggers||{}))if(v===true&&!active(w,k))research(k);
  if(!Number.isFinite(w.score)||w.score<s.minScore){blocked.push({phase,research:id,reason:'score-threshold-not-met',score:w.score??null,minimum:s.minScore});return false;}
  return attempt({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true})&&resolve(id)&&active(w,id);
 }
 function directFacility(id){
  if(w.facilities.has(id))return true;
  const f=raw.facilities[id];if(!f||!A(f.requires).every(k=>active(w,k))||!A(f.requiresBaseFunc).every(k=>w.baseFunctions.has(k)))return false;
  let mats;try{mats=facilityMaterials(f);}catch{return false;}
  if(!Object.entries(mats).every(([k,n])=>material(k,n)))return false;
  return attempt({type:'acquireFacility',id})&&w.facilities.has(id);
 }
 const startScore=w.score??null;
 goal('ANAL-study-room',()=>w.baseFunctions.has('ANAL')||directFacility('STR_STUDY_ROOM'));
 for(const id of ['STR_SLAVE_SKILLED','STR_SLAVE_GLADIATRIX','STR_SLAVE_BRUTE','STR_BRIEFCASE','STR_ACADEMY_LEGACY','STR_ACADEMY_MED_KNOWHOW','STR_GUILD_ENGINEER','STR_GUILD_LEADER','STR_GUILD_COMMANDER','STR_TRADERS_ENG_KNOWHOW','STR_TRADERS_ARC_KNOWHOW','STR_GUILD_ALARMED','STR_GUILD_ANGRY'])goal('award:'+id,()=>quickAward(id)||research(id));
 goal('air-bandits-event',()=>active(w,'STR_VESSEL_RUSTFIGHTER3')||attempt({type:'eventResearch',research:'STR_VESSEL_RUSTFIGHTER3',event:'STR_AIR_BANDITS_EVENT',script:'STR_AIR_BANDITS_EVENT',assumeOutcome:true})&&resolve('STR_VESSEL_RUSTFIGHTER3')&&active(w,'STR_VESSEL_RUSTFIGHTER3'));
 for(const id of ['STR_CAPTAINS_RANK_05','STR_CAPTAINS_RANK_06','STR_CAPTAINS_RANK_07','STR_CAPTAINS_RANK_08'])goal(id,()=>rank(id));
 // Produce each branch separately even if another prerequisite remains blocked.
 for(const id of ['STR_PLATE_MAIL','STR_CANNONS_ASSEMBLY_2','STR_LIFTER','STR_STEAM_HAMMER','STR_INDUSTRIAL_TOOLS','STR_SLAVE_SKILLED_TRAINING','STR_LUXURY_SPA','STR_GOVT_HACKING','STR_PIRATEY_LINGERIE','STR_GLADIATOR_TRAINING','STR_PIRATE_HAT','STR_CIGAR','STR_POWER_SOURCE_TWEAKING','STR_CHEMISTRY','STR_QUANTUM_MECHANICS','STR_MUTANT_PHYSIOLOGY','STR_CHOCOLATE','STR_MAGNETOHARMONICS','STR_DIPLOMACY','STR_EXOSUITS','STR_SISTER_VICTIM_RECRUITMENT_BRAINER'])goal(id,()=>research(id));
 for(const id of ['STR_INDUSTRIAL_PRINTER','STR_MINING_SHIP_ADVANCE','STR_JUDICAL_EDUCATION','STR_SIMPLETON_TRAINING','STR_SCHOOLING_2_B','STR_CIVILIZATION','STR_EMANCIPATION','STR_GDX_066'])goal(id,()=>research(id));
 goal('psion-facility',()=>facility('PSION'));
 goal('meal-stock',()=>material(MEAL,t.requiredItems[MEAL]));
 const pre=stats(w);
 const missing={research:A(t.requires).filter(k=>!active(w,k)),functions:A(t.requiresBaseFunc).filter(k=>!w.baseFunctions.has(k)),items:Object.entries(t.requiredItems||{}).filter(([k,n])=>count(w,k)<n).map(([id,n])=>({id,required:n,stock:count(w,id)}))};
 let transformed=false;
 if(!missing.research.length&&!missing.functions.length&&!missing.items.length){
  phase='nephilim-transform';limit=calls+10;
  transformed=attempt({type:'transform',soldier:'origin',transform:TARGET})&&w.soldiers.find(s=>s.id==='origin')?.state.history.has(TARGET);
 }
 const final=stats(w);
 return {world:w,actions,report:{policy:'branch-local-civilization-v161',conditionalModel:true,gameCertified:false,baseline,preTransform:pre,final,delta:delta(baseline.permanentStats,final.permanentStats),transformDelta:delta(pre.permanentStats,final.permanentStats),finalSum:sum(final.permanentStats),transformed:!!transformed,missing,goals,accepted,rejected,blocked,calls,maxCallsPerGoal:maxCalls,history:[...w.soldiers.find(s=>s.id==='origin').state.history],completedResearch:[...w.researched].sort(),disabledResearch:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),mealStock:count(w,MEAL),startScore,finalScore:w.score??null,civilization:{missing:Object.fromEntries(['STR_CIVILIZATION','STR_SCHOOLING_2_B','STR_SLAVE_SKILLED_TRAINING','STR_EMANCIPATION','STR_GDX_066'].map(id=>[id,A(rules[id]?.dependencies).filter(k=>!active(w,k))])),anal:w.baseFunctions.has('ANAL')},gdx:{duel:w.v159Duel||null,house:w.v160House||null,knightStock:count(w,'STR_DOCTOR_X_KNIGHT_50'),doctorStock:count(w,'STR_DOCTOR_X'),a40Stock:count(w,'STR_DOCTOR_X_A40'),blueprintStock:count(w,'STR_GDX_LAB_BLUEPRINT'),branch:active(w,'STR_GDX_013')?'STR_GDX_013':null,knightDisabled:w.disabled.has('STR_GDX_066'),bio:w.baseFunctions.has('BIO'),facilities:[...w.facilities].sort()}}};
}
