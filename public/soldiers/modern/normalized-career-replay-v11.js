// A saved normalization is a replay shortcut, not evidence of current success.
const arr=x=>Array.isArray(x)?x:[];
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const same=(a,b)=>canonical(a)===canonical(b);
const activeActions=new Set(['recruit','transform','equip','campaignContext','conditionalCapGrowth','conditionalPromotion','conditionalMedal']);
const insertionTypes=new Set(['research','repeatResearch','freeResearch','eventResearch','missionResearch','advanceMonth','externalInputs','manufacture','collectItemReward','purchaseSpecimen']);
function movable(a,rules){
 const r=rules[a?.id];
 return a?.type==='research'&&Object.keys(a).every(k=>k==='type'||k==='id')&&r&&r.cost>0&&!arr(r.requires).length&&!arr(r.getOneFree).length&&!Object.values(r.getOneFreeProtected||{}).some(v=>arr(v).length)&&!r.lookup&&!arr(r.disables).length&&!arr(r.reenables).length;
}
export function preservesOriginalActions(original,saved,rules){
 if(!Array.isArray(original)||!Array.isArray(saved?.actions))return false;
 if(saved.kind==='replayed')return Array.isArray(saved.repairChanges)&&saved.repairChanges.length===0&&same(original,saved.actions);
 if(saved.kind!=='repaired'||!arr(saved.repairChanges).length)return false;
 // Preserve the precise sequence of soldier, rank, equipment and campaign actions.
 if(!same(original.filter(a=>activeActions.has(a.type)),saved.actions.filter(a=>activeActions.has(a.type))))return false;
 // Every original action must remain, including each repeated draw.
 const counts=new Map();
 for(const a of saved.actions){const k=canonical(a);counts.set(k,(counts.get(k)||0)+1);}
 for(const a of original){const k=canonical(a),n=counts.get(k)||0;if(!n)return false;counts.set(k,n-1);}
 // No new lifecycle actions or unrecognized action types may be inserted.
 for(const a of saved.actions)if((counts.get(canonical(a))||0)>0&&!insertionTypes.has(a.type))return false;
 // All nonmovable original actions must remain in order, not just in a bag.
 const required=original.filter(a=>!movable(a,rules)).map(canonical);let i=0;
 for(const a of saved.actions)if(canonical(a)===required[i])i++;
 return i===required.length;
}
export function matchesCareerIdentity(result,row){
 const p=result?.careerProjection;
 if(!p||p.origin!==row.origin||p.body!==row.body||!Array.isArray(result.history))return false;
 const order=result.history.filter(x=>x.step?.type==='transform'&&x.step.soldier==='origin').map(x=>x.step.transform);
 return same(order,row.order)&&[p.current,p.cap].every(v=>Array.isArray(v)&&v.length===12&&v.every(Number.isSafeInteger));
}
export function tryNormalizedCareer(saved,row,original,data,{replay,contextual=true}={}){
 // A malformed or outdated shortcut must never prevent the original route
 // from being repaired by the current engine.
 try {
  if(!saved||!contextual||typeof replay!=='function'||!preservesOriginalActions(original,saved,data?.researchRules||{}))return null;
  const r=replay(saved.actions,data,{contextual});
  if(r?.kind!=='conditional-replayed'||!matchesCareerIdentity(r,row))return null;
  // Always use the new projection, not the archived projection or a stored status.
  return {...r,repairChanges:saved.repairChanges,scope:saved.kind==='repaired'?'repaired-ledger':r.scope,precomputed:true};
 } catch {
  return null;
 }
}
export function visibleCareerResult(result,row){
 if(result?.kind!=='conditional-replayed')return result;
 if(matchesCareerIdentity(result,row))return result;
 return {...result,kind:'unresolved',careerProjection:null,reason:'현재 재생 결과의 출생처·최종 병종·시술 순서 또는 12능력치가 기존 행과 일치하지 않음. 원장 수치를 정상 경로로 표시하지 않습니다.'};
}
// Scope follows the original ledger membership for the existing complete
// URL, while status, scores and frontier eligibility follow the live result.
export function keepOriginalCompleteScope(original,projected,scope){
 return scope==='complete'?original.complete===true:scope==='all'?projected.complete!==true:scope==='combined'?!projected.birthOnly&&!projected.missing:scope==='birth'?!!projected.birthOnly:scope==='missing'?!!projected.missing:scope==='conditional'?!projected.complete&&!projected.birthOnly&&!projected.missing:true;
}
