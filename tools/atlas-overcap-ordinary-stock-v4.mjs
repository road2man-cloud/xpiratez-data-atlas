// V4.30: ordinary training consumables are a separate, conditional inventory.
// Never mutate the campaign world or satisfy research/event predicates using
// assumed quantities. Rare mission tokens, captives and artifacts stay finite.
import assert from "node:assert/strict";
import {purchaseGateVerdict} from "./atlas-overcap-forward-purchase-gate-v3.mjs";
export const ORDINARY_TRAINING_ITEMS=Object.freeze([
 "STR_MUTANT_FISH","STR_MUTANT_MEAT","STR_LEEK","STR_CABBAGE","STR_APPLE",
 "STR_MEDICAL_SUPPLIES","STR_MEDI_KIT","STR_ALIEN_ALLOYS","STR_ELERIUM_115",
 "STR_NOOSE","STR_HANDLE","STR_MOONSHINE","STR_GLAMOUR","STR_PORN","STR_SECTOWEED"
]);
const own=(w,id)=>Number(w.items[id]||0);
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const all=(w,ids=[])=>ids.every(id=>active(w,id));
const funcs=(w,ids=[])=>ids.every(id=>w.baseFunctions.has(id));
const samples=(data,id)=>Object.entries(data.researchRules).filter(([k,r])=>r.needItem&&(r.neededItem||k)===id).map(([k])=>k);
export function createOrdinaryStock(data,manufactureFields){
 const ordinary=new Set(ORDINARY_TRAINING_ITEMS),sampleIndex=new Map(ORDINARY_TRAINING_ITEMS.map(id=>[id,samples(data,id)]));
 function source(w,id){
  if(!ordinary.has(id))return {ok:false,reason:"NOT_ORDINARY_WHITELIST"};
  const s=data.itemSupply[id];if(!s?.exists)return {ok:false,reason:"MISSING_ITEM_RULE"};
  // Already completed specimen research, or an independently verified purchase
  // or input-free recipe, is needed before assuming bulk access.
  const specimen=sampleIndex.get(id);
  const gate=purchaseGateVerdict(w,id,s);
  if(gate.ok)return {ok:true,kind:"UNLOCKED_PURCHASE",requires:gate.research,functions:gate.functions,cost:gate.cost,specimen};
  for(const m of s.manufacture||[]){
   const raw=manufactureFields[m.id];if(!raw||raw.spawnedPersonType||raw.producedCraft||raw.requiredCrafts||raw.randomProducedItems||raw.transferTimes)continue;
   if(!all(w,m.requires)||!funcs(w,m.requiresBaseFunc)||Object.keys(m.requiredItems||{}).length||Object.keys(raw.requiredItems||{}).length)continue;
   if(!all(w,raw.requires)||!funcs(w,raw.requiresBaseFunc))continue;
   const qty=raw.producedItems?raw.producedItems[id]:m.implicit&&m.id===id?1:0;
   if(!Number.isSafeInteger(qty)||qty<1||qty!==m.quantity)continue;
   return {ok:true,kind:"UNLOCKED_INPUT_FREE_MANUFACTURE",recipe:m.id,quantity:qty,requires:m.requires,functions:m.requiresBaseFunc,specimen};
  }
  if(specimen.length&&specimen.every(k=>active(w,k))&&own(w,id)>0)
   return {ok:true,kind:"CONDITIONAL_BULK_AFTER_DISCOVERY_AND_STOCK",specimen,knownStock:own(w,id)};
  return {ok:false,reason:"ORDINARY_SOURCE_NOT_ESTABLISHED",specimen,purchaseGate:gate.status,missingPurchaseResearch:gate.missingResearch||[],missingPurchaseFunctions:gate.missingFunctions||[]};
 }
 function prepare(world,candidateIds){
  const demand={};
  for(const id of new Set(candidateIds)){
   const r=data.transformations.find(x=>x.id===id);assert(r,"UNKNOWN_TRAINING:"+id);
   for(const [item,n] of Object.entries(r.requiredItems||{})){
    assert(Number.isSafeInteger(n)&&n>0,"INVALID_ITEM_DEMAND:"+item);
    demand[item]=(demand[item]||0)+n;
   }
  }
  const items={...world.items},grants=[],unresolved=[];
  for(const [id,required] of Object.entries(demand)){
   const present=own(world,id),missing=Math.max(0,required-present);
   if(!missing)continue;
   const proof=source(world,id);
   if(!proof.ok){unresolved.push({id,required,present,missing,...proof});continue;}
   // Sufficient for all one-shot candidates once; optimizer consumes normally.
   items[id]=required;grants.push({id,required,present,added:missing,source:proof,conditional:true});
  }
  return {world:{...world,items},grants,unresolved,demand};
 }
 return {source,prepare};
}
