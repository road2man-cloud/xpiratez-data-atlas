const valid=n=>Number.isSafeInteger(n)&&n>=0;
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
export function purchaseVerdict(data,w,item,count=1){
 const r=data.itemSupply?.[item],fail=reason=>({ok:false,reason});
 if(w.pendingFree)return fail('무료 연구 지급 처리 필요');
 if(!r?.exists||!Number.isSafeInteger(r.buyCost)||r.buyCost<=0)return fail('양의 원본 구매가 없음: '+item);
 if(!Number.isSafeInteger(count)||count<1||count>10000)return fail('구매 수량 범위 오류');
 for(const k of ['buyRequires','generalRequires','buyRequiresBaseFunc','buyRequirements'])if(!Array.isArray(r[k]))return fail('구매 조건 색인 미확인: '+k);
 if(r.buyRequirements.length||r.buyRequiresCountry!=null)return fail('추가 구매/국가 조건 재생 미지원');
 const research=[...new Set([...r.buyRequires,...r.generalRequires])].filter(id=>!active(w,id));
 const functions=[...new Set(r.buyRequiresBaseFunc)].filter(id=>!w.baseFunctions.has(id));
 const total=r.buyCost*count;if(!valid(total)||!valid(w.funds))return fail('구매 비용/자금 범위 오류');
 const funds=Math.max(0,total-w.funds);
 return {ok:true,ready:!research.length&&!functions.length&&!funds,item,count,unitCost:r.buyCost,total,research,functions,funds,step:{type:'purchaseItem',item,count,unitCost:r.buyCost,assumeDelivery:true}};
}
export function applyPurchaseItem(data,w,step,clone){
 const v=purchaseVerdict(data,w,step.item,step.count);if(!v.ok)return v;
 if(step.assumeDelivery!==true||step.unitCost!==v.unitCost)return {ok:false,reason:'원본 구매가 및 배송 가정 불일치'};
 if(!v.ready)return {ok:false,reason:'구매 선행 조건 미충족: '+JSON.stringify({research:v.research,functions:v.functions,funds:v.funds})};
 const before=Object.hasOwn(w.items,step.item)?w.items[step.item]:0;if(!valid(before)||!valid(before+step.count))return {ok:false,reason:'재고 범위 오류'};
 const world=clone(w);world.funds-=v.total;world.items[step.item]=before+step.count;
 return {ok:true,world,assumed:true,notes:['원본 기본 구매가 $'+v.unitCost+' × '+step.count+' = $'+v.total,'자금 '+w.funds+' → '+world.funds+' · 재고 '+before+' → '+world.items[step.item],'구매 조건 충족 및 배송 가정; 실제 상점 가격 변동·운송·저장 공간 미검증']};
}