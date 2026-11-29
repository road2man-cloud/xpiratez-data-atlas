// Branch-scoped conditional career actions. Mirrors the v.o2 policies in
// tools/population-growth-replay-core.mjs, population-scalar-upper-bound.mjs
// and population-chronological-career-core.mjs (ledger source a7e64ad).
// Never use their legacy resource injection or foundationWorld replay here.
import {STAT_KEYS,bonusStats} from './eligibility.js';
export const CAREER_ACTIONS=new Set(['conditionalCapGrowth','conditionalMissionGrowth','conditionalPromotion','conditionalMedal']);
export function scalarCareerGrowth(body,key,value,data){
 if(!Number.isSafeInteger(value))throw Error('career-growth-invalid-raw:'+key);
 if(key==='mana'){
  if(!data.growthRules)throw Error('career-growth-rules-missing');
  if(!data.growthRules.manaPrimary&&!data.growthRules.manaSecondary)return value;
 }
 const cap=body.statCaps?.[key];
 if(!Number.isSafeInteger(cap))throw Error('career-growth-cap-missing:'+body.id+'/'+key);
 return cap>value?key==='bravery'?value+10*Math.floor((cap-value)/10):cap:value;
}
const EXP_KEYS=['bravery','reactions','firing','throwing','psiSkill','psiStrength','mana','melee'];
const PRIMARY_KEYS=['reactions','firing','melee','throwing','psiSkill','psiStrength','mana'];
const SECONDARY_KEYS=['tu','health','strength','stamina','mana'];
function improvementRange(exp){
 return exp>10?[2,6]:exp>5?[1,4]:exp>2?[1,3]:exp>0?[0,1]:[0,0];
}
function applyMissionGrowth(input,step,data){
 const evidence=data.campaignAssets?.missionGrowthEvidence;
 if(!evidence||evidence.schema!=='ATLAS_MISSION_GROWTH_EVIDENCE_V1'||
    evidence.engineArchiveSha256!=='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb'||
    evidence.armorId!=='STR_NEKO_STS_UC'||evidence.extendedExperienceAwardSystem!==true||
    evidence.manaTrainingPrimary!==true||evidence.manaTrainingSecondary!==true||evidence.armorExtraSecondaryGrowthPercent!==0||
    !Array.isArray(evidence.throwingExperienceWeapons)||!['STR_BOW_PRIMITIVE','STR_BOW','STR_JAVELINS','STR_STICK_GRENADE','STR_MOLOTOV','STR_FLASK_ACID'].every(k=>evidence.throwingExperienceWeapons.includes(k))||
    evidence.sourceFingerprint!==input.sourceFingerprint||data.campaignAssets.sourceFingerprint!==input.sourceFingerprint)
  throw Error('mission-growth-source-evidence-missing');
 if(step.assumption!==true||step.soldier!=='origin'||Object.keys(step).sort().join('|')!=='assumption|experience|rolls|soldier|type')
  throw Error('mission-growth-action-shape-invalid');
 const member=input.soldiers.find(x=>x.id===step.soldier),state=member?.state;
 if(!state?.exactStats||state.retired||state.status!=='healthy'||state.armorId!==evidence.armorId)
  throw Error('mission-growth-requires-exact-live-source-armor');
 const exp=step.experience,rolls=step.rolls;
 if(!exp||Object.keys(exp).sort().join('|')!==[...EXP_KEYS].sort().join('|')||
    EXP_KEYS.some(k=>!Number.isSafeInteger(exp[k])||exp[k]<0||exp[k]>10000))
  throw Error('mission-growth-experience-counters-invalid');
 if(!rolls||Object.keys(rolls).sort().join('|')!=='bravery|primary|secondary'||
    !Number.isSafeInteger(rolls.bravery)||rolls.bravery<0||rolls.bravery>10||
    !rolls.primary||Object.keys(rolls.primary).sort().join('|')!==[...PRIMARY_KEYS].sort().join('|')||
    !rolls.secondary||Object.keys(rolls.secondary).sort().join('|')!==[...SECONDARY_KEYS].sort().join('|')||
    [...Object.values(rolls.primary),...Object.values(rolls.secondary)].some(x=>!Number.isSafeInteger(x)||x<0||x>100))
  throw Error('mission-growth-roll-vector-invalid');
 if(exp.psiSkill>0&&state.currentStats.psiSkill<=0)throw Error('mission-growth-psi-skill-not-naturally-active');
 if(exp.throwing>0&&!evidence.extendedExperienceAwardSystem)throw Error('mission-growth-throwing-exp-disabled');
 const hasExperience=EXP_KEYS.some(k=>(k!=='throwing'||evidence.extendedExperienceAwardSystem)&&exp[k]>0);
 if(!hasExperience)throw Error('mission-growth-no-experience');
 const world=structuredClone(input),target=world.soldiers.find(x=>x.id===step.soldier),s=target.state,body=data.soldiers.find(x=>x.id===s.soldierType);
 if(!body?.statCaps||Object.entries(body.statCaps).some(([k,v])=>evidence.statCaps?.[k]!==v))throw Error('mission-growth-body-rule-missing-or-mismatch');
 const before={...s.currentStats},growth={};
 const addPrimary=(key,count,roll)=>{
  const cap=body.statCaps[key],current=s.currentStats[key];
  if(count>0&&current<cap){
   const [lo,hi]=improvementRange(count);
   if(roll<lo||roll>hi)throw Error('mission-growth-primary-roll-outside-native-range:'+key+':'+lo+'-'+hi);
   s.currentStats[key]+=roll;growth[key]=(growth[key]||0)+roll;
  }else if(roll!==0)throw Error('mission-growth-unused-primary-roll:'+key);
 };
 if(exp.bravery>0&&s.currentStats.bravery<body.statCaps.bravery){
  if(exp.bravery<=rolls.bravery)s.currentStats.bravery+=0;
  else{s.currentStats.bravery+=10;growth.bravery=10;}
 }else if(rolls.bravery!==0)throw Error('mission-growth-unused-bravery-roll');
 for(const key of PRIMARY_KEYS){
  const count=exp[key],enabled=key!=='mana'||evidence.manaTrainingPrimary;
  addPrimary(key,enabled?count:0,enabled?rolls.primary[key]:0);
  if(!enabled&&rolls.primary[key]!==0)throw Error('mission-growth-primary-mode-disabled:'+key);
 }
 // Native postMissionProcedures grants secondary stat rolls after any
 // qualifying experience. Mana secondary runs after primary mana growth.
 const secondaryEnabled=['tu','health','strength','stamina'].concat(evidence.manaTrainingSecondary?['mana']:[]);
 for(const key of SECONDARY_KEYS){
  const cap=body.statCaps[key],current=s.currentStats[key],enabled=secondaryEnabled.includes(key);
  if(hasExperience&&enabled&&current<cap){
   const divisor=key==='stamina'?15:10,hi=Math.floor((cap-current)/divisor)+2,roll=rolls.secondary[key];
   if(roll>hi)throw Error('mission-growth-secondary-roll-outside-native-range:'+key+':0-'+hi);
   s.currentStats[key]+=roll;growth[key]=(growth[key]||0)+roll;
  }else if(rolls.secondary[key]!==0)throw Error('mission-growth-unused-secondary-roll:'+key);
 }
 // OXCE promotes a rookie after any qualifying mission experience.
 let promoted=false;
 if(hasExperience&&s.rank===0){s.rank=1;promoted=true;}
 if(!STAT_KEYS.every(k=>Number.isSafeInteger(s.currentStats[k])&&s.currentStats[k]>=0))throw Error('mission-growth-invalid-result');
 return {ok:true,world,assumed:true,notes:['conditional-post-mission-experience:'+JSON.stringify(exp),
  'selected-native-improvement-rolls:'+JSON.stringify(rolls),'native-stat-cap-checks-and-mana-primary-secondary-order-applied',
  ...(promoted?['native-rookie-to-squaddie-promotion-assumed']:[]),
  'mission-completion-survival-kills-calendar-wounds-and-other-debrief-effects-not-simulated'],
  growth:{before,after:{...s.currentStats},delta:growth,promoted}};
}
export function applyConditionalCareerAction(input,step,data){
 try{
  if(!CAREER_ACTIONS.has(step.type)||step.assumption!==true||step.soldier!=='origin'||input.pendingFree)
   throw Error('career-action-assumption-or-context-invalid');
  const world=structuredClone(input),member=world.soldiers.find(s=>s.id===step.soldier),state=member?.state;
  if(!state?.exactStats||state.retired||state.status!=='healthy')throw Error('career-action-requires-live-exact-state');
  const body=data.soldiers.find(b=>b.id===state.soldierType);
  if(!body)throw Error('career-body-rule-missing');
  let notes;
  if(step.type==='conditionalMissionGrowth')return applyMissionGrowth(input,step,data);
  if(step.type==='conditionalCapGrowth'){
   const before=state.currentStats;
   state.currentStats=Object.fromEntries(STAT_KEYS.map(k=>[k,scalarCareerGrowth(body,k,before[k],data)]));
   notes=['conditional-battle-cap-growth','growth-opportunities-duration-and-rng-not-native-certified'];
  }else if(step.type==='conditionalPromotion'){
   const ranks=body.raw?.rankStrings;
   const evidence=data.campaignAssets?.sourceFingerprint===input.sourceFingerprint?data.campaignAssets?.defaultRankEvidence?.[body.id]:null;
   if(body.allowPromotion!==true)throw Error('promotion-disabled');
   const custom=Array.isArray(ranks)&&ranks.length>0;
   const fallback=!custom&&Number.isSafeInteger(evidence?.maxRank)&&evidence.maxRank===5&&evidence.archiveSha256==='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
   if(!custom&&!fallback)throw Error('promotion-rank-list-unindexed');
   const maxRank=custom?ranks.length-1:evidence.maxRank;
   if(!Number.isSafeInteger(step.rank)||step.rank!==state.rank+1||step.rank>maxRank)throw Error('invalid-promotion-rank');
   state.rank=step.rank;
   notes=['conditional-promotion','promotion-achievement-not-native-certified',...(fallback?['engine-default-rank-bound:'+maxRank,'engine-source-sha256:'+evidence.archiveSha256,'rank-rule-sha256:'+evidence.ruleSha256]:[])];
  }else{
   const def=data.commendationIndex?.[step.medal];
   if(!def||step.medal==='STR_MEDAL_WEAPON_PROFICIENCY_NAME')throw Error('medal-rule-unindexed');
   const n=Math.max(def.bonusLevels?.length||0,...Object.values(def.criteria||{}).map(v=>Array.isArray(v)?v.length:0));
   const old=member.commendations?.[step.medal]??-1;
   if(!Number.isSafeInteger(step.level)||step.level<=old||step.level>=n)throw Error('invalid-medal-level');
   member.commendations={...member.commendations,[step.medal]:step.level};
   notes=['conditional-medal','medal-achievement-not-native-certified'];
  }
  return {ok:true,world,notes,assumed:true};
 }catch(e){return {ok:false,world:input,reason:e.message};}
}
// Keep permanent and decoration-inclusive vectors distinct. OXCE's inactive
// psi skill cannot become active merely through a positive bonus.
export function careerStatVectors(member,data){
 const s=member.state;
 const raw=Object.fromEntries(STAT_KEYS.map(k=>[k,s.currentStats[k]]));
 if(!STAT_KEYS.every(k=>Number.isSafeInteger(raw[k])))throw Error('unresolved-stat-vector');
 const permanentBonus=bonusStats(s,data);
 const bonus=bonusStats(s,data,{commendations:member.commendations});
 const effective=b=>Object.fromEntries(STAT_KEYS.map(k=>[k,k==='psiSkill'&&raw[k]<=0&&(b[k]||0)>0?raw[k]:Math.max(k==='health'?1:0,raw[k]+(b[k]||0))]));
 return {raw,bonus,stats:effective(bonus),permanentBonus,permanentStats:effective(permanentBonus)};
}
