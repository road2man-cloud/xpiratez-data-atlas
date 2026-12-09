// One source-bound three-stage mission success and bounty, atomic with research.
const stages=['STR_LOC_TEC_BASE_TUNNELS','STR_LOC_TEC_BASE_COURTYARD','STR_LOC_TEC_BASE_BRAIN'];
const script='technocracyAuroraPRISSComplex',gate='STR_TEC_109',done='STR_TEC_BASE_DONE',item='STR_TEC_110';
export const prissReceiptKey='missionBounty:STR_LOC_TEC_BASE_BRAIN:one-victory';
export function applyPrissBounty(world,step,data,applyOrigin){
 const fail=reason=>({ok:false,world,reason});
 const p=data.prissBounty;const active=id=>world.researched.has(id)&&!world.disabled.has(id);
 if(!p||p.schema!=='XPZ_PRISS_SOURCE_V1'||JSON.stringify(p.stages)!==JSON.stringify(stages)||p.script!==script||p.gate!==gate||p.done!==done||p.item!==item||p.count!==1||p.odds!==100||p.race!=='STR_TECHNOCRACY'||!data.sourceItemIds?.has(item))return fail('PRISS source proof mismatch');
 const keys=['assumeFullVictory','assumeOutcome','assumeTransport','month','receiptKey','script','stages','type'];
 if(JSON.stringify(Object.keys(step).sort())!==JSON.stringify(keys)||step.type!=='prissBounty'||step.receiptKey!==prissReceiptKey||step.script!==script||JSON.stringify(step.stages)!==JSON.stringify(stages)||step.assumeFullVictory!==true||step.assumeOutcome!==true||step.assumeTransport!==true)return fail('PRISS stages or victory proof mismatch');
 if(!active(gate)||active(done)||world.disabled.has(done)||world.pendingFree||!Number.isSafeInteger(step.month)||step.month!==world.month||step.month<p.earliestTestMonth)return fail('PRISS gate/month mismatch');
 if(!Array.isArray(world.mapClaimKeys)||world.mapClaimKeys.includes(prissReceiptKey)||world.completedMissions?.has(stages[2]))return fail('PRISS duplicate');
 const next=applyOrigin(world,{type:'missionResearch',research:done,deployment:stages[2],script,assumeOutcome:true},data);
 if(!next.ok||!next.world.researched.has(done)||next.world.disabled.has(done)||next.world.pendingFree||!next.world.completedMissions?.has(stages[2]))return fail('PRISS mission research rejected: '+(next.reason??'completion mismatch'));
 const n=(next.world.items[item]||0)+1;if(!Number.isSafeInteger(n)||n<1)return fail('PRISS stock overflow');
 next.world.items[item]=n;next.world.mapClaimKeys.push(prissReceiptKey);
 return {...next,assumed:true,notes:[...(next.notes||[]),'Conditional full three-stage success: original missionBountyItem STR_TEC_110 x1; actual combat/transport unverified']};
}
