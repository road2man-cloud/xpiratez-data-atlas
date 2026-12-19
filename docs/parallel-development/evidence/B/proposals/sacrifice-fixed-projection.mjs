// Source-bound B proposal. Repairs metadata only, never inventory or event state.
// Piratez_Events.rul v.o2: STR_SACRIFICES everyItemList and everyMultiItemList.
// OXCE GeoscapeEventState.cpp sums both lists. Existing conflicting data is rejected atomically.
const event='STR_SACRIFICES',gate='STR_CROWNING_UC';
const base=['STR_POTATO_SACK','STR_LEEK_SACK','STR_UBER_WHEAT_SACK','STR_CABBAGE_SACK','STR_PUMPKIN','STR_BANANAS','STR_EGGPLANT','STR_MELON','STR_ORANGE','STR_APPLE','STR_GARLIC','STR_SHROOM_RED','STR_SHROOM_WHITE','STR_SHROOM_BROWN','STR_MUTANT_EGG','STR_MUTANT_FISH','STR_MUTANT_MEAT'];
const extra={STR_POTATO_SACK:3,STR_LEEK_SACK:3,STR_UBER_WHEAT_SACK:3,STR_CABBAGE_SACK:3,STR_SHROOM_RED:5,STR_SHROOM_WHITE:5,STR_SHROOM_BROWN:5};
export const sacrificeFixedCounts=Object.freeze(Object.fromEntries(base.map(id=>[id,1+(extra[id]??0)])));
const fixedRows=Object.fromEntries(base.map(id=>[id,[{mode:'every',count:1},...(extra[id]?[{mode:'everyMulti',count:extra[id]}]:[])]]));
const bundleRows={STR_MUTANT_BLESSINGS:[5,3,2,1],STR_CREDIT_CHIP_D:[20],STR_CREDIT_CHIP_M:[12],STR_CREDIT_CHIP_00:[7],STR_CREDIT_CHIP_01:[3]};
const route={script:event,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:100}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:75,researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const arr=x=>Array.isArray(x)?x:[];
const fail=reason=>({ok:false,reason,added:[]});
export function restoreSacrificeFixedProjection(data){
 if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||!arr(data.meta?.source?.rules).some(x=>x.file==='Piratez_Events.rul'&&x.sha256==='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6')||!(data.sourceItemIds instanceof Set)||!data.researchRules?.[gate]||!data.itemSupply)return fail('source pin or catalog absent');
 if(![...base,...Object.keys(bundleRows)].every(id=>data.sourceItemIds.has(id)))return fail('source item absent');
 if([...Object.values(data.eventResearchSources||{}),...Object.values(data.researchEventSources||{})].some(rows=>arr(rows).some(r=>r.event===event)))return fail('unexpected research award');
 const seen=new Set();let witnessed=false;
 for(const [id,supply] of Object.entries(data.itemSupply)){
  const entries=arr(supply?.eventGrants).filter(g=>g?.event===event);
  if(!entries.length)continue;
  if(entries.length!==1||!supply.exists)return fail('duplicate or invalid supply '+id);
  const g=entries[0];
  const expected=fixedRows[id]??bundleRows[id]?.map(count=>({mode:'randomMulti',count,choices:4}));
  if(!expected||!same(g.grants,expected)||!same(g.scriptIds,[event])||g.directResearchAwards!=null&&!same(g.directResearchAwards,[])||g.scriptRoutes!=null&&(!Array.isArray(g.scriptRoutes)||g.scriptRoutes.length>1||g.scriptRoutes.some(r=>!same(r,route))))return fail('conflicting event projection '+id);
  if(g.scriptRoutes?.length===1)witnessed=true;
  seen.add(id);
 }
 if(!witnessed||!seen.has('STR_MUTANT_BLESSINGS')||!Object.keys(bundleRows).filter(id=>id!=='STR_CREDIT_CHIP_D').every(id=>seen.has(id)))return fail('incomplete route or bundle witness');
 const pending=[];
 for(const id of base){
  if(seen.has(id))continue;
  const old=data.itemSupply[id];
  if(old&&(old.exists!==true||old.eventGrants!=null&&!Array.isArray(old.eventGrants)))return fail('conflicting item supply '+id);
  pending.push([id,{...old,exists:true,eventGrants:[...arr(old?.eventGrants),{event,grants:structuredClone(fixedRows[id]),scriptIds:[event],scriptRoutes:[structuredClone(route)],directResearchAwards:[]}]}]);
 }
 for(const [id,row] of pending)data.itemSupply[id]=row;
 return {ok:true,added:pending.map(([id])=>id),fixedItems:base.length,fixedUnits:Object.values(sacrificeFixedCounts).reduce((a,b)=>a+b,0)};
}
