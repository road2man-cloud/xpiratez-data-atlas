// V181: source-bound additional soldier profiles and profile-specific training.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const arr=x=>Array.isArray(x)?x:[],qty=(w,k)=>Number(w.items[k]||0),active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createProfileTraining(data,rp,growth,proof,proofSha256){
 assert.equal(proof.schema,'ATLAS_OVERCAP_PROFILE_TRAINING_SOURCE_V1');
 assert.equal(proof.sourceMetadataSha256,data.meta.source.metadataSha256);
 for(const [file,hash] of Object.entries(proof.sourceFiles))assert.equal(hash,data.meta.source.rules.find(x=>x.file===file)?.sha256);
 const profiles=new Map(data.profiles.map(x=>[x.id,x])),profileRows=new Map(proof.profiles.map(x=>[x.id,x]));
 const transforms=new Map(data.transformations.map(x=>[x.id,x])),rawTransforms=new Map(proof.transformations.map(x=>[x.name,x]));
 function recruit(s,a){
  assert.equal(a.type,'recruit');assert.equal(a.band,'min');assert(rp.settled(s));
  const p=profiles.get(a.profile),row=profileRows.get(a.profile);
  assert(p&&row&&row.originRow?.kind==='SOURCE_SPAWN','Missing source-backed profile');
  assert(p.sourceType!=='event','Event recruitment requires a separate event adapter');
  assert(arr(p.requires).every(k=>active(s.world,k)),'Recruitment research unavailable');
  assert(arr(p.requiresBaseFunc).every(k=>s.world.baseFunctions.has(k)),'Recruitment facility unavailable');
  assert(Object.entries(p.acquisitionRequiredItems||{}).every(([k,n])=>qty(s.world,k)>=n),'Recruitment materials unavailable');
  const n=rp.career(s,a),m=n.world.soldiers.find(x=>x.id===a.soldier);
  assert(m&&m.state.soldierType===p.soldierType&&m.state.exactStats&&m.state.rank===p.rank);
  return n;
 }
 function purchase(s,a){
  assert.equal(a.type,'sourceProfileMaterialPurchase');assert(rp.settled(s));
  const raw=proof.items[a.item],idx=data.itemSupply[a.item];assert(raw&&idx?.exists);
  assert(Number.isSafeInteger(a.count)&&a.count>0&&a.count<=500);
  const unit=Number(raw.costBuy??0),requires=arr(raw.requiresBuy);
  assert.equal(unit,idx.buyCost);assert.deepEqual(requires,arr(idx.buyRequires));
  assert(requires.every(k=>active(s.world,k)),'Purchase contact/research unavailable');
  assert(arr(idx.buyRequiresBaseFunc).every(k=>s.world.baseFunctions.has(k)),'Purchase facility unavailable');
  assert(arr(idx.buyRequirements).length===0,'Unsupported conditional purchase requirements');
  const cost=unit*a.count;assert(Number.isSafeInteger(cost)&&s.world.funds>=cost);
  assert.equal(a.unitCost,unit);assert.equal(a.totalCost,cost);
  const w=structuredClone(s.world);w.items[a.item]=qty(w,a.item)+a.count;w.funds-=cost;
  w.forwardProcurementSpend=Number(w.forwardProcurementSpend||0)+cost;
  const procurement=s.procurement+cost;assert.equal(w.funds,s.income-procurement-s.careerSpend);
  return {...s,world:w,procurement,actions:[...s.actions,a],trace:[...s.trace,{action:a,evidence:{kind:'SOURCE_BOUND_ITEM_PURCHASE',source:proof.sourceFiles['Piratez.rul'],item:a.item,count:a.count,unitCost:unit,totalCost:cost,requires},stateHash:exactStateHash(w),balance:w.funds,conditional:true}]};
 }
 function transform(s,a){
  assert.equal(a.type,'transform');assert(rp.settled(s));
  const r=transforms.get(a.transform),raw=rawTransforms.get(a.transform),m=s.world.soldiers.find(x=>x.id===a.soldier);
  assert(r&&raw&&m?.state.exactStats&&!m.state.retired&&m.state.status==='healthy','Missing living exact profile soldier');
  assert(arr(r.allowedSoldierTypes).includes(m.state.soldierType),'Training does not allow this soldier type');
  assert(arr(r.requires).every(k=>active(s.world,k)),'Training research inactive');
  assert(arr(r.requiresBaseFunc).every(k=>s.world.baseFunctions.has(k)),'Training facility missing');
  assert(m.state.rank>=r.minRank,'Training rank requirement not met');
  assert(Object.entries(r.requiredItems||{}).every(([k,n])=>qty(s.world,k)>=n),'Training material missing');
  const cost=Number(r.cost||0),w=growth.apply(s.world,a);
  assert.equal(w.funds,s.world.funds-cost,'Training cost mismatch');
  for(const [k,n] of Object.entries(r.requiredItems||{}))assert.equal(qty(w,k),qty(s.world,k)-n,'Training item consumption mismatch: '+k);
  const careerSpend=s.careerSpend+cost;assert.equal(w.funds,s.income-s.procurement-careerSpend);
  return {...s,world:w,careerSpend,actions:[...s.actions,a],trace:[...s.trace,{action:a,evidence:{kind:'SOURCE_BOUND_PROFILE_TRAINING',proofSha256,transform:a.transform,sourceFiles:raw.sourceFiles||['Piratez_Transformations.rul','Piratez.rul'],soldier:a.soldier,soldierType:m.state.soldierType,rank:m.state.rank,cost,requiredItems:r.requiredItems||{},traitStats:r.traitStats,fixedEffectiveDelta:r.fixedEffectiveDelta},stateHash:exactStateHash(w),balance:w.funds,conditional:true}]};
 }
 function finish(s,id){
  const w=structuredClone(s.world),base=w.soldiers.find(x=>x.id==='origin'),target=w.soldiers.find(x=>x.id===id);
  assert(base&&target);base.id='v180-origin';target.id='origin';
  return growth.finish(w);
 }
 function blockers(s,id,candidates){
  const out=[];
  for(const transform of candidates){if(s.actions.some(a=>a.type==='transform'&&a.soldier===id&&a.transform===transform))continue;
   try{growth.apply(s.world,{type:'transform',soldier:id,transform});}
   catch(e){out.push({transform,reason:String(e.message)});}
  }
  return out;
 }
 return {recruit,purchase,transform,finish,blockers,profiles,transforms};
}
