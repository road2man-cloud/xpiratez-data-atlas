// Narrow conditional witness for one successful Dream Tower recovery.
// Source projection must be generated from hash-pinned raw mission, units,
// armors, item rules, map and MCD data by the audit runner. Never a free stock grant.
const mission='STR_SEA_LOC_DREAM_TOWER', script='SeaDreamTower', gate='STR_MISSION_SEA_DREAM_TOWER';
const items=Object.freeze({'STR_AQUATOID_MEDIC':1,'STR_DEEP_ONE_9_CORPSE_BATTLE':1,'STR_AQUAMAN_CORPSE':1,'STR_TLETH_BIOCOMPUTER':1});
export const dreamTowerReceiptKey='missionRecovery:'+mission+':one-victory';
export function applyMissionRecovery(world,step,data){
 const fail=reason=>({ok:false,world,reason});
 const proof=data.dreamTowerRecovery;
 const active=id=>world.researched.has(id)&&!world.disabled.has(id);
 if(!proof||proof.schema!=='XPZ_DREAM_TOWER_SOURCE_V1'||proof.mission!==mission||proof.script!==script||proof.gate!==gate||proof.odds!==50||proof.race!=='STR_DEEP_ONE_UNDERWATER'||proof.depth!==1||proof.medicsMin!==4||proof.aquamenMin!==1||proof.specialType!==87||proof.specialTileCount<1||
    !Object.keys(items).every(id=>proof.items?.[id]===1&&data.sourceItemIds?.has(id))||Object.keys(proof.items).length!==4)
  return fail('원본 꿈의 탑 회수 증거 없음 또는 불일치');
 const keys=['assumeFullVictory','assumeIntactRecovery','assumeOutcome','assumeTransport','mission','month','receiptKey','script','type'];
 if(JSON.stringify(Object.keys(step).sort())!==JSON.stringify(keys)||step.type!=='missionRecovery'||step.mission!==mission||step.script!==script||step.receiptKey!==dreamTowerReceiptKey||step.assumeOutcome!==true||step.assumeFullVictory!==true||step.assumeIntactRecovery!==true||step.assumeTransport!==true)
  return fail('원본 범위 외 표본/수량 또는 임무·승리·회수 가정 불일치');
 if(world.pendingFree||!active(gate)||!Number.isSafeInteger(step.month)||world.month!==step.month||step.month<proof.earliestTestMonth)
  return fail('임무 연구·월·무료 지급 조건 불충족');
 if(!Array.isArray(world.mapClaimKeys)||world.mapClaimKeys.includes(dreamTowerReceiptKey))
  return fail('동일 회수 증거 중복 또는 이력 없음');
 const next=structuredClone(world);
 for(const [id,n] of Object.entries(items)){
  const total=(next.items[id]||0)+n;if(!Number.isSafeInteger(total)||total<=0)return fail('재고 범위 오류');
  next.items[id]=total;
 }
 next.mapClaimKeys.push(dreamTowerReceiptKey);
 return {ok:true,world:next,assumed:true,notes:['원본 SeaDreamTower 성공 조건부 회수 1회: 서로 다른 의무병 1명 생포/1명 시체, 아쿠아맨 시체 1, specialType 87 보존 타일 1','실제 임무 생성, 적 배치, 승리, 시체 보존, 수용 및 운송은 가정. 임의의 추가 물품·돈·기지 기능은 부여하지 않음']};
}
