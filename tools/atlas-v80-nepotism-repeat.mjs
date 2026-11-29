// Source-pinned, bounded repetition study. Reuse the actual campaign career
// engine; never multiply the permanent bonus by the history count.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {produceForwardCareer} from './atlas-v53-career-engine.mjs';
const N='STR_NEPOTISM',H='STR_HERBALIST_TRAINING',B='STR_BASIC_FIREARMS_TRAINING',A='STR_ART_OF_TROUNCING',W='STR_HONORED_WARRIOR_TRAINING';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ENGINE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
export function produceNepotismRepeat({data,snapshot,graph,graphFile,graphSha256,targetState,game,repo,yaml,files,maxRepeats=21}){
 if(!Number.isSafeInteger(maxRepeats)||maxRepeats<1||maxRepeats>30)throw Error('invalid-repeat-bound');
 if(!graph.herbalistReadyStates?.includes(targetState))throw Error('herbalist-ready-state-required');
 if(sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')))!==ENGINE)throw Error('repeat-engine-source-mismatch');
 const raw=(f,key,id)=>{
  const bytes=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',f));
  const hash=sha(bytes);
  if(hash!==files[f]||hash!==data.meta.source.rules.find(r=>r.file===f)?.sha256)throw Error('repeat-rule-hash-mismatch:'+f);
  const matches=(yaml.load(bytes.toString('utf8'),{json:true})[key]||[]).filter(r=>(r.name||r.type)===id);
  if(matches.length!==1||matches[0].refNode)throw Error('repeat-rule-definition-ambiguous:'+id);
  return matches[0];
 };
 const rule=raw('Piratez_Transformations.rul','soldierTransformation',N),bonus=raw('Piratez_Bonuses.rul','soldierBonuses',N);
 const research=raw('Piratez.rul','research',N);
 const t=data.transformations.find(x=>x.id===N),b=data.bonuses.find(x=>x.id===N);
 const forbidden=['STR_BRIDES_TO_THE_QUEEN','STR_SUN_WARRIORS_TRAINING','STR_JUDICAL_EDUCATION','STR_PERSON_OF_CULTURE_TRAINING'];
 const allowed=new Set(['name','requires','keepSoldierArmor','createsClone','allowsDeadSoldiers','allowsLiveSoldiers','allowsWoundedSoldiers','allowedSoldierTypes','cost','recoveryTime','minRank','soldierBonusType','forbiddenPreviousTransformations','flatOverallStatChange','lowerBoundAtMinStats','upperBoundAtMaxStats','upperBoundAtStatCaps','includeBonusesForMinStats']);
 if(Object.keys(rule).some(k=>!allowed.has(k))||!same(rule.requires,[N])||!same(rule.forbiddenPreviousTransformations,forbidden)||
 rule.cost!==100000||rule.recoveryTime!==0||rule.minRank!==3||rule.soldierBonusType!==N||
 !same(rule.flatOverallStatChange,{mana:1})||rule.lowerBoundAtMinStats!==true||rule.upperBoundAtStatCaps!==true||rule.upperBoundAtMaxStats!==false||
 rule.createsClone!==false||rule.allowsLiveSoldiers!==true||!same(bonus,{name:N,stats:{mana:15}})||
 !t||!b||t.cost!==rule.cost||t.minRank!==3||t.recoveryTime!==0||t.soldierBonusType!==N||
 !same(t.allowedSoldierTypes,rule.allowedSoldierTypes)||!same(t.forbiddenPreviousTransformations,forbidden)||
 !same(t.requires,[N])||Object.keys(t.requiredItems||{}).length||t.reset||t.resetRank||t.producedSoldierType||t.removeTransformations.length||
 t.flatOverallStatChange.mana!==1||b.stats.mana!==15||!t.upperBoundAtStatCaps||!t.lowerBoundAtMinStats)
 throw Error('nepotism-repeat-source-policy-mismatch');
 const profileId='direct:STR_SOLDIER_NEKOMIMI',body='STR_SOLDIER_NEKOMIMI_H';
 const bodyRules=data.soldiers.filter(s=>['STR_SOLDIER_NEKOMIMI',body].includes(s.id));
 if(bodyRules.length!==2||bodyRules.some(s=>s.statCaps.mana!==50||!rule.allowedSoldierTypes.includes(s.id)))throw Error('repeat-body-source-mismatch');
 const base=[H,B],families=[
  {id:'herb-then-repeat',label:'약초사 → 혈연중시',before:[H],after:[],growth:'none'},
  {id:'repeat-then-herb',label:'혈연중시 → 약초사',before:[],after:[H],growth:'none'},
  {id:'herb-gun-repeat',label:'약초사 → 총기 → 혈연중시',before:base,after:[],growth:'none'},
  {id:'gun-herb-repeat',label:'총기 → 약초사 → 혈연중시',before:[B,H],after:[],growth:'none'},
  {id:'repeat-herb-gun',label:'혈연중시 → 약초사 → 총기',before:[],after:base,growth:'none'},
  {id:'grown-herb-repeat',label:'성장 → 약초사 → 혈연중시',before:[H],after:[],growth:'before'},
  {id:'grown-gun-herb-repeat',label:'성장 → 총기 → 약초사 → 혈연중시',before:[B,H],after:[],growth:'before'},
  {id:'grown-full-repeat',label:'성장 → 완파 → 총기 → 약초사 → 고양이 전사 → 혈연중시',before:[A,B,H,W],after:[],growth:'before'},
  {id:'herb-repeat-grow',label:'약초사 → 혈연중시 → 성장',before:[H],after:[],growth:'after'}
 ];
 const prefixCache=new Map(),rows=[],failures=[];
 let prefixTrace=null,prefixTraceSha256=null;
 for(const family of families)for(let count=0;count<=maxRepeats;count++){
  const trainingIds=[...family.before,...Array(count).fill(N),...family.after];
  const growthSlots=family.growth==='before'?[0]:family.growth==='after'?[trainingIds.length]:[];
  const id=family.id+':'+count,conditionalPromotion=count>0||trainingIds.includes(W);
  let r;
  try{r=produceForwardCareer({data,snapshot,graph,graphFile,graphSha256,targetState,profileId,trainingIds,growthSlots,conditionalPromotion,financeMode:'unlimited',prefixCache});}
  catch(error){failures.push({id,family:family.id,count,trainingIds,growthSlots,reason:String(error.message??error)});continue;}
  if(r.body!==body||(r.history[N]||0)!==count||r.history[H]!==1||r.gameCertified!==false)throw Error('repeat-replay-invariant:'+id);
  const prefix=r.trace.slice(0,r.prefixLength),hash=sha(JSON.stringify(prefix));
  if(prefixTrace===null){prefixTrace=prefix;prefixTraceSha256=hash;}
  else if(hash!==prefixTraceSha256)throw Error('repeat-prefix-mismatch');
  const repeated=r.trainingResults.filter(t=>t.id===N);
  if(repeated.length!==count||repeated.some(t=>t.cost!==100000||Object.keys(t.itemDelta).length))throw Error('repeat-cost-or-stock-mismatch');
  // Each same-ID bonus is applied once, even though transformation history counts increase.
  if(r.after.bonus.mana!==30+(trainingIds.includes(B)?1:0)+(count>0?15:0))throw Error('repeat-bonus-multiplied:'+id);
  const tr=r.trainingResults.find(t=>t.id===H);
  if(!tr||!same(tr.itemDelta,{STR_APPLE:-10,STR_MEDI_KIT:-10,STR_SECTOWEED:-10}))throw Error('repeat-herbalist-stock-mismatch');
  rows.push({id,family:family.id,count,trainingIds,growthSlots,conditionalPromotion,finalRank:r.finalRank,cost:r.totalCost,recoveryDays:r.trainingResults.reduce((n,t)=>n+t.recoveryTime,0),
   raw:r.after.raw,bonus:r.after.bonus,stats:r.after.stats,history:r.history,materialReceipt:tr.materialReceipt,
   repeatEffects:repeated.map((t,i)=>({ordinal:i+1,beforeRawMana:t.before.raw.mana,afterRawMana:t.after.raw.mana,beforeBonusMana:t.before.bonus.mana,afterBonusMana:t.after.bonus.mana,beforeMana:t.before.stats.mana,afterMana:t.after.stats.mana,cost:t.cost})),
   suffix:r.trace.slice(r.prefixLength).map(t=>({action:t.action,conditional:t.conditional,notes:t.notes})),finalStateHash:r.finalStateHash});
 }
 const summaries=families.map(f=>{
  const rs=rows.filter(r=>r.family===f.id);
  const maxMana=rs.length?Math.max(...rs.map(r=>r.stats.mana)):null;
  const best=rs.filter(r=>r.stats.mana===maxMana).sort((a,b)=>a.cost-b.cost||a.count-b.count)[0];
  const first=rs.find(r=>r.count===1),second=rs.find(r=>r.count===2);
  return {id:f.id,label:f.label,successes:rs.length,failures:failures.filter(r=>r.family===f.id).length,maxMana,
   cheapestMaxRow:best?.id??null,cheapestMaxCount:best?.count??null,cheapestMaxCost:best?.cost??null,firstMana:first?.stats.mana??null,secondMana:second?.stats.mana??null,
   noGainAfterFirst:!!first&&rs.filter(r=>r.count>1).every(r=>same(r.stats,first.stats))};
 });
 return {schema:'ATLAS_HERBALIST_NEPOTISM_REPEAT_V1',sourceCommit:graph.sourceCommit,sourceMetadataSha256:snapshot.sourceFingerprint,graphFile,graphSha256,targetState,targetStateHash:graph.nodes[targetState].stateHash,profileId,body,
  sourceEvidence:{engineArchiveSha256:ENGINE,ruleFiles:Object.fromEntries(['Piratez_Transformations.rul','Piratez_Bonuses.rul','Piratez.rul'].map(k=>[k,files[k]])),transformation:rule,bonus,research,
   engineSemantics:{historyCount:'Soldier::transform increments history and transformationBonuses count',bonusAggregation:'Soldier::getBonuses iterates bonus IDs and inserts each rule once; prepareStatsWithBonuses adds each cached rule once',rawCap:'Soldier::calculateStatChanges applies lowerBoundAtMinStats and upperBoundAtStatCaps'},bodyMana:bodyRules.map(s=>({id:s.id,min:s.minStats.mana,cap:s.statCaps.mana}))},
  limits:{maxRepeats,repeatScope:'nine fixed order/growth families, not exhaustive combinations',birthBand:'min',financeMode:'unlimited',gameCertified:false,globalMaximum:false},
  summary:{families:families.length,attempts:families.length*(maxRepeats+1),successful:rows.length,failed:failures.length,maxMana:rows.length?Math.max(...rows.map(r=>r.stats.mana)):null},families,summaries,prefixTraceSha256,prefixTrace,rows,failures,
  limitations:['All previous campaign assumptions remain.','No real calendar, rank achievements, finances or native execution.','History count can increase without effective stat gain; fixed model exploration bound is not a game repeat limit.','No general maximum claim; nine fixed order families only.']};
}
