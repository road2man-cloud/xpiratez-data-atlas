// Explicit, conditional store acquisitions for the common chronology replay.
// Only the indexed research/function/price gates are modeled. Actual stock,
// country, monthly quotas and adjusted prices are NOT certified.
const list=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
const unique=x=>[...new Set(x)];
const own=(o,id)=>Number(o?.[id]||0);
const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
export function specimenPurchase(data,item,count){
 const s=data.itemSupply?.[item];
 if(!s?.exists||!valid(count)||!Number.isSafeInteger(s.buyCost)||s.buyCost<=0)return null;
 // Country and additional opaque requirements must be dealt with separately.
 const extra=s.buyRequirements;
 if(s.buyRequiresCountry||extra!=null&&(Array.isArray(extra)?extra.length:typeof extra==='object'?Object.keys(extra).length:!!extra))return null;
 const fields=[s.generalRequires,s.buyRequires,s.buyRequiresBaseFunc];
 if(fields.some(x=>x!=null&&(!Array.isArray(x)||x.some(id=>typeof id!=='string'))))return null;
 const cost=s.buyCost*count;if(!Number.isSafeInteger(cost)||cost>1000000000)return null;
 return {item,count,cost,research:unique([...list(s.generalRequires),...list(s.buyRequires)]),functions:unique(list(s.buyRequiresBaseFunc))};
}
export function applySpecimenPurchase(world,step,data){
 const p=specimenPurchase(data,step.item,step.count);
 const fail=reason=>({ok:false,world,reason});
 if(!p||step.assumeAvailability!==true)return fail('구매 규칙 또는 상점 공급·가격 가정 미확인');
 if(world.pendingFree)return fail('무료 지급 처리 전 구매 불가');
 const missing=p.research.filter(id=>!world.researched.has(id)||world.disabled.has(id));
 if(missing.length)return fail('구매 선행 연구 미완료/폐쇄: '+missing.join(', '));
 if(p.functions.some(id=>!world.baseFunctions.has(id)))return fail('구매 기지 기능 미확보');
 if(!Number.isSafeInteger(world.funds)||world.funds<p.cost)return fail('구매 기준 자금 부족');
 const total=own(world.items,p.item)+p.count;if(!Number.isSafeInteger(total)||total<1)return fail('구매 재고 범위 오류');
 const next=structuredClone(world);next.items[p.item]=total;next.funds-=p.cost;
 return {ok:true,world:next,assumed:true,notes:['색인 구매 조건 충족: '+p.item+' ×'+p.count+' · 기본 구매가 합계 '+p.cost,'실제 상점 재고·월별 구매 한도·조정 가격·수송 완료는 가정이며 게임 구매 인증 아님']};
}
// Detect an indexed finite-only supply pool conservatively. This is NOT an
// assertion that all in-game acquisition sources have been indexed.
const finiteCache=new WeakMap();
export function indexedFiniteSupply(data,item){
 let memo=finiteCache.get(data);if(!memo){memo=new Map();finiteCache.set(data,memo);}
 if(memo.has(item))return memo.get(item);
 const s=data.itemSupply?.[item],rules=data.researchRules||{};
 let result=null;
 if(s?.exists&&!(s.buyCost>0)&&!list(s.manufacture).length&&!list(s.randomManufacture).length&&!list(s.researchGrants).length&&
    !s.mapLoot?.sourceCount&&!list(s.mapLoot?.sources).length&&!s.mapLoot?.possiblyTruncated&&list(s.eventGrants).length){
  const grants=[];let complete=true;
  for(const g of s.eventGrants){
   const fixed=list(g.grants);
   const scripts=list(g.scriptIds);
   const routes=new Map(list(g.scriptRoutes).map(x=>[x.script,x]));
   const awards=new Set(list(g.directResearchAwards));
   for(const [id,rows] of Object.entries(data.eventResearchSources||{}))for(const e of list(rows))if(e.event===g.event){
    awards.add(id);for(const script of list(e.scripts))routes.set(script.script,script);
   }
   const viable=scripts.map(id=>routes.get(id));
   if(!fixed.length||fixed.some(x=>!['every','everyMulti'].includes(x.mode)||!valid(x.count))||!scripts.length||viable.some(x=>!x)){complete=false;break;}
   const live=viable.filter(x=>x.executionOdds!==0);
   if(!live.length||live.some(x=>!['oneTimeRandom','oneTimeSequential'].includes(x.mode)&&!list(x.researchNegative).some(id=>awards.has(id)&&rules[id]&&!rules[id].repeatable&&!Object.values(rules).some(r=>list(r.reenables).includes(id))))){complete=false;break;}
   const qty=fixed.reduce((a,x)=>a+x.count,0);
   grants.push({event:g.event,qty,maxOccurrences:new Set(live.map(x=>x.script)).size});
  }
  if(complete&&grants.length)result={grants,cap:grants.reduce((a,g)=>a+g.qty*g.maxOccurrences,0)};
 }
 memo.set(item,result);return result;
}
