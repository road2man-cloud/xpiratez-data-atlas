// A saved normalization is a replay shortcut, not evidence of current success.
const arr=x=>Array.isArray(x)?x:[];
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const same=(a,b)=>canonical(a)===canonical(b);
const activeActions=new Set(['recruit','transform','equip','campaignContext','conditionalCapGrowth','conditionalPromotion','conditionalMedal']);
const insertionTypes=new Set(['research','repeatResearch','freeResearch','eventResearch','eventItem','missionResearch','advanceMonth','externalInputs','manufacture','collectItemReward','purchaseSpecimen']);
function movable(a,rules,allowClosure=false){
 const r=rules[a?.id];
 return a?.type==='research'&&Object.keys(a).every(k=>k==='type'||k==='id')&&r&&r.cost>0&&!r.repeatable&&!arr(r.requires).length&&!arr(r.getOneFree).length&&!Object.values(r.getOneFreeProtected||{}).some(v=>arr(v).length)&&!r.lookup&&(allowClosure||!arr(r.disables).length&&!arr(r.reenables).length);
}
// Preserve reward identity even when a valid repair shifts its position.
// The referenced action and occurrence, not merely the topic, must match.
function receiptAwareKeys(actions){
 const signatures=actions.map(canonical),occurrences=[],counts=new Map(),sources=new Set();
 const keys=actions.map((a,i)=>{
  const sig=signatures[i];
  occurrences[i]=(counts.get(sig)||0)+1;counts.set(sig,occurrences[i]);
  if(a?.type!=='collectItemReward')return 'action:'+sig;
  const j=a.sourceIndex;
  if(!Number.isSafeInteger(j)||j<0||j>=i||actions[j]?.type==='collectItemReward')return null;
  const {sourceIndex,...receipt}=a,source=signatures[j];
  sources.add(source);
  return 'receipt:'+canonical([receipt,source,occurrences[j]]);
 });
 return keys.includes(null)?null:{keys,counts,sources};
}
export function preservesOriginalActions(original,saved,rules){
 if(!Array.isArray(original)||!Array.isArray(saved?.actions))return false;
 if(saved.kind==='replayed')return Array.isArray(saved.repairChanges)&&saved.repairChanges.length===0&&same(original,saved.actions);
 if(saved.kind!=='repaired'||!arr(saved.repairChanges).length)return false;
 // Preserve the precise sequence of soldier, rank, equipment and campaign actions.
 if(!same(original.filter(a=>activeActions.has(a.type)),saved.actions.filter(a=>activeActions.has(a.type))))return false;
 // Every original action and original reward occurrence must remain.
 const beforeKeys=receiptAwareKeys(original),afterKeys=receiptAwareKeys(saved.actions);
 if(!beforeKeys||!afterKeys||[...beforeKeys.sources].some(k=>beforeKeys.counts.get(k)!==afterKeys.counts.get(k)))return false;
 const counts=new Map();
 for(const k of afterKeys.keys)counts.set(k,(counts.get(k)||0)+1);
 for(const k of beforeKeys.keys){const n=counts.get(k)||0;if(!n)return false;counts.set(k,n-1);}
 // No new lifecycle actions or unrecognized action types may be inserted.
 for(const [i,a] of saved.actions.entries())if((counts.get(afterKeys.keys[i])||0)>0&&!insertionTypes.has(a.type))return false;
 // All nonmovable original actions must remain in order, not just in a bag.
 // The common closure-window repair can postpone a deterministic closing
 // lab action. Accept only its explicitly recorded unique original move;
 // free/lookup/repeated actions and lifecycle actions stay anchored unless
 // a unique original free award has an explicit pending-window repair.
 const delayed=new Set();
 for(const ch of saved.repairChanges){
  if(ch?.kind!=='moved'||ch.reason!=='delay-closure'||!Number.isInteger(ch.from))continue;
  const a=original[ch.from];
  if(a?.id!==ch.id||!movable(a,rules,true)||original.filter(x=>['research','repeatResearch'].includes(x.type)&&x.id===a.id).length!==1)continue;
  delayed.add(ch.from);
 }
 // Explicitly moved recorded payouts may leave their old position, but
 // never change the source, selected topic, parameters or occurrence count.
 // A repeated identical payout or ambiguous destination stays anchored.
 const movedAwards=new Set();
 for(const ch of saved.repairChanges){
  if(ch?.kind!=='moved'||ch.reason!=='recorded-free-award-window'||!Number.isInteger(ch.from)||!Number.isInteger(ch.before))continue;
  const a=original[ch.from],anchor=original[ch.before];
  if(a?.type!=='freeResearch'||a.research!==ch.id||!a.source||!anchor||ch.before<0||ch.before>=ch.from)continue;
  if(original.slice(ch.before,ch.from+1).some(x=>x.type==='campaignContext'))continue;
  const key=beforeKeys.keys[ch.from],dest=beforeKeys.keys[ch.before];
  if(beforeKeys.keys.filter(x=>x===key).length!==1||afterKeys.keys.filter(x=>x===key).length!==1||
     beforeKeys.keys.filter(x=>x===dest).length!==1||afterKeys.keys.filter(x=>x===dest).length!==1)continue;
  if(afterKeys.keys.indexOf(key)>=afterKeys.keys.indexOf(dest))continue;
  movedAwards.add(ch.from);
 }
 const required=beforeKeys.keys.filter((_,j)=>!movable(original[j],rules)&&!delayed.has(j)&&!movedAwards.has(j));let i=0;
 // No movable research may cross a campaign-context boundary. Compare
 // original occurrences within each exact campaign segment; extra repair
 // actions are allowed but every original occurrence must remain there.
 const segments=(xs,keys)=>{const out=[new Map()];for(const [j,a] of xs.entries()){if(a.type==='campaignContext'){out.push(new Map());continue;}const k=keys[j],m=out.at(-1);m.set(k,(m.get(k)||0)+1);}return out;};
 const before=segments(original,beforeKeys.keys),after=segments(saved.actions,afterKeys.keys);
 if(before.length!==after.length||before.some((m,j)=>[...m].some(([k,n])=>(after[j].get(k)||0)<n)))return false;
 for(const k of afterKeys.keys)if(k===required[i])i++;
 return i===required.length;
}
export function matchesCareerIdentity(result,row){
 const p=result?.careerProjection;
 if(!p||p.origin!==row.origin||p.body!==row.body||!Array.isArray(result.history))return false;
 const order=result.history.filter(x=>x.step?.type==='transform'&&x.step.soldier==='origin').map(x=>x.step.transform);
 return same(order,row.order)&&[p.current,p.cap].every(v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger));
}
// The same admission rule is used by browser repairs and cloud production.
export function acceptsCareerRepair(result,row,original,rules){
 if(result?.kind!=='conditional-replayed'||!matchesCareerIdentity(result,row))return false;
 const repairChanges=arr(result.repairChanges),actions=result.history.map(x=>x.step);
 return preservesOriginalActions(original,{kind:repairChanges.length?'repaired':'replayed',actions,repairChanges},rules||{});
}
export function tryNormalizedCareer(saved,row,original,data,{replay,contextual=true}={}){
 // A malformed or outdated shortcut must never prevent the original route
 // from being repaired by the current engine.
 try {
  if(!saved||!contextual||typeof replay!=='function'||!preservesOriginalActions(original,saved,data?.researchRules||{}))return null;
  const r=replay(saved.actions,data,{contextual});
  const result={...r,repairChanges:saved.repairChanges,scope:saved.kind==='repaired'?'repaired-ledger':r?.scope,precomputed:true};
  // Always use the new projection, not the archived projection or a stored status.
  return acceptsCareerRepair(result,row,original,data?.researchRules)?result:null;
 } catch {
  return null;
 }
}
export function visibleCareerResult(result,row,{original=null,rules=null}={}){
 if(result?.kind!=='conditional-replayed')return result;
 if(matchesCareerIdentity(result,row)){
  if(original===null||acceptsCareerRepair(result,row,original,rules))return result;
  return {...result,kind:'unresolved',careerProjection:null,reason:'복구 경로의 기존 행동·무료 지급 출처·캠페인 순서 보존 조건 불일치. 정상 경로로 표시하지 않습니다.'};
 }
 return {...result,kind:'unresolved',careerProjection:null,reason:'현재 재생 결과의 출생처·최종 병종·시술 순서 또는 12능력치가 기존 행과 일치하지 않음. 원장 수치를 정상 경로로 표시하지 않습니다.'};
}
// Scope follows the original ledger membership for the existing complete
// URL, while status, scores and frontier eligibility follow the live result.
export function keepOriginalCompleteScope(original,projected,scope){
 return scope==='complete'?original.complete===true:scope==='all'?projected.complete!==true:scope==='combined'?!projected.birthOnly&&!projected.missing:scope==='birth'?!!projected.birthOnly:scope==='missing'?!!projected.missing:scope==='conditional'?!projected.complete&&!projected.birthOnly&&!projected.missing:true;
}
