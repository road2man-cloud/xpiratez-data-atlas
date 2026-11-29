// V185: monthly score ledger, source-bound captain ranks 4 and 5.
// Cash is never converted to score. Research is counted once from exact transitions.
import assert from 'node:assert/strict';
import {exactStateHash} from './origin-pair-exact-prefix-checkpoint.mjs';
const hash=exactStateHash,active=(w,k)=>w.researched.has(k)&&!w.disabled.has(k);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createCaptainRankLedger(data,rp,proof,proofHash){
 assert.equal(proof.schema,'ATLAS_COLLECTION_WAVE_SOURCE_V1');
 for(const [file,digest] of Object.entries(proof.sourceFiles))assert.equal(data.meta.source.rules.find(x=>x.file===file)?.sha256,digest);
 const rules=new Map(proof.rankScripts.map(r=>[r.type,r])),events=new Map(proof.rankEvents.map(e=>[e.name,e]));
 const ranks=['STR_CAPTAINS_RANK_04','STR_CAPTAINS_RANK_05'];
 for(const [i,id] of ranks.entries()){
  const r=rules.get(id),e=events.get(id);assert(r&&e);
  assert.deepEqual(r.eventWeights,{'0':{[id]:100}});
  assert.equal(r.executionOdds,100);assert.equal(r.firstMonth,4+i);assert.equal(r.minScore,5000+i*1000);
  assert.equal(r.researchTriggers[id],false);assert.equal(r.researchTriggers['STR_CAPTAINS_RANK_0'+(3+i)],true);
  assert(Object.keys(r).every(k=>['type','eventWeights','firstMonth','minScore','executionOdds','researchTriggers'].includes(k)));
  assert.deepEqual(e.researchList,[id]);
  assert(Object.keys(e).every(k=>['name','description','background','music','researchList','timer','timerRandom','points'].includes(k)));
 }
 assert.equal(proof.points[ranks[0]],-250);assert.equal(proof.points[ranks[1]],-500);
 assert(proof.scoreEngineChecks.all);
 function begin(s){return {month:s.world.month,anchor:hash(s.world),partial:true,subtotal:0,entries:[],seen:[...s.world.researched],closed:null};}
 function points(id){assert(Object.hasOwn(proof.points,id)&&!proof.conflicts.includes(id),'Unknown or conflicting score '+id);const v=proof.points[id];assert(Number.isSafeInteger(v));return v;}
 function observe(l,s,n,a){
  assert.equal(l.anchor,hash(s.world));assert.equal(l.month,s.world.month);assert.equal(n.actions.length,s.actions.length+1);assert.deepEqual(n.actions.at(-1),a);
  const anchor=hash(n.world),added=[...n.world.researched].filter(k=>!s.world.researched.has(k));
  const removed=[...s.world.researched].filter(k=>!n.world.researched.has(k));
  if(removed.length){
   const ids=['research','repeatResearch'].includes(a.type)?[a.id]:a.type==='freeResearch'?[a.research,a.source]:[];
   if(a.type==='freeResearch')assert.equal(s.world.pendingFree?.source,a.source);
   const permitted=new Set(proof.research.filter(r=>ids.includes(r.name)).flatMap(r=>r.disables||[]));
   assert(removed.every(k=>permitted.has(k)&&n.world.disabled.has(k)),'Unproved research removal: '+removed.join(','));
   // Keep removed IDs in seen; an explicit disable must not make old points reusable.
  }
  if(a.type==='sourceMonthlyBoundary'){
   assert.equal(n.world.month,s.world.month+1);assert.equal(added.length,0);
   return {...l,month:n.world.month,anchor,partial:false,subtotal:0,entries:[],closed:{month:l.month,partial:l.partial,subtotal:l.subtotal,baseBonus:n.world.month>1?400:0,entries:l.entries,closingStateHash:l.anchor}};
  }
  assert.equal(n.world.month,s.world.month);
  assert(added.every(k=>!l.seen.includes(k)),'Previously counted research');
  const grants=added.map(id=>({id,points:points(id)}));
  // Event costs/points are separate; do not add assumed funding or unplayed battle score.
  const eventDelta=Number(n.world.forwardEventPoints||0)-Number(s.world.forwardEventPoints||0);
  assert(Number.isSafeInteger(eventDelta));
  const score=grants.reduce((sum,x)=>sum+x.points,0)+eventDelta;
  assert(Number.isSafeInteger(l.subtotal+score));
  return {...l,anchor,seen:[...l.seen,...added],subtotal:l.subtotal+score,entries:score||grants.length?[...l.entries,{type:a.type,id:a.id||a.research||a.event||null,grants,eventDelta,score}]:l.entries};
 }
 function option(s,l,id){
  const r=rules.get(id),c=l.closed,w=s.world;
  if(!r||!c||c.partial||l.anchor!==hash(w)||c.month!==w.month-1||s.actions.at(-1)?.type!=='sourceMonthlyBoundary'||!rp.settled(s)||w.month<r.firstMonth||!Object.entries(r.researchTriggers).every(([k,v])=>active(w,k)===v))return null;
  const modelScore=c.subtotal+c.baseBonus;if(modelScore<r.minScore)return null;
  return {type:'conditionalCaptainRankReward',research:id,event:id,script:id,month:w.month,assumption:true,scoreProof:{month:c.month,researchAndEventScore:c.subtotal,baseBonus:c.baseBonus,modelScore,minimum:r.minScore,closingStateHash:c.closingStateHash,assumeRegionalNetAtLeast:r.minScore-modelScore,actualScoreUnknown:true}};
 }
 function award(s,l,a){
  assert(a?.type==='conditionalCaptainRankReward'&&eq(a,option(s,l,a.research)));
  assert(!Object.hasOwn(s.world,'score'));
  const n=rp.research({...s,world:{...s.world,score:a.scoreProof.modelScore}},{type:'eventResearch',research:a.research,event:a.event,script:a.script,assumeOutcome:true});
  const w=n.world;delete w.score;assert(active(w,a.research));assert.equal(w.funds,s.world.funds);
  return {...n,world:w,actions:[...s.actions,a],trace:[...s.trace,{...n.trace.at(-1),action:a,stateHash:hash(w),conditional:true,evidence:{kind:'CONDITIONAL_CAPTAIN_RANK_MONTH_SCORE',proofHash,scoreProof:a.scoreProof,actualGameCertified:false,regionalActivityUnmodeled:true,nativeResearchDurationUnverified:true}}]};
 }
 return {begin,observe,option,award,points};
}
