import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/';
export const item='STR_DOCTOR_X_A70',done='STR_LOC_STYX_BLACK_TOWER_DONE',script='GudrunSorceressRetrieval',stages=['STR_LOC_STYX_BLACK_TOWER_OUTSIDE','STR_LOC_STYX_BLACK_TOWER'],receiptKey='missionRescue:STR_LOC_STYX_BLACK_TOWER:one-victory';
export const proofSha='7b22ade559b5e18d05e8b2ca232f2eeb3e57518985ce670f3a548487a8de3ed4';
const corpse='STR_CORPSE_DOCTOR_X_SORCERESS',token='STR_GDX_117';
export const missionSource={deployment:stages[1],reward:'mission-success',startingCondition:'STR_STARCON_SHADOWLANDS_1',scripts:[{script,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:70,researchPositive:[corpse],researchNegative:['STR_GDX_151',done],itemPositive:[token],itemNegative:[item]}]};
export function loadProof(){
 const b=readFileSync(new URL('a70-native-source-v1-result.json',import.meta.url));assert.equal(sha(b),proofSha);
 const p=JSON.parse(b);assert.equal(p.schema,'XPZ_A_A70_NATIVE_SOURCE_V1');assert.equal(p.fixturePassed,16);
 for(const [n,h] of Object.entries(p.raw))assert.equal(sha(readFileSync(root+'Ruleset/'+n)),h);
 assert.equal(sha(readFileSync(root+'MAPS/STYX_DARKTOWER.MAP')),p.source.mapSha);
 assert.equal(sha(readFileSync(new URL('a70-final-recovery-contract-result-20261211.json',import.meta.url))),p.fixtureSha);
 return p;
}
const exactProof={schema:'XPZ_A_A70_RESCUE_V1',proofSha,item,done,script,stages,quantity:1,terrain:'STYXTOWER',block:'STYX_DARKTOWER',spawn:'STR_SPAWN_DOCTOR_X_A70',spawnFaction:0,vipSurvival:100,position:[11,14,14],recovery:'surviving summoned unit converted to fake neutral civilian'};
export function addRescueSource(data){
 loadProof();assert(data.sourceItemIds.has(item));
 const old=data.missionResearchSources[done]??[];
 const match=old.filter(x=>x.deployment===stages[1]);assert(match.length<=1);
 return {...data,a70RescueProof:exactProof,missionResearchSources:{...data.missionResearchSources,[done]:[...old.filter(x=>x.deployment!==stages[1]),missionSource]}};
}
export function rescueStep(month){return {type:'a70Rescue',stages:[...stages],script,month,receiptKey,proofSha,assumeOutcome:true,assumeFullVictory:true,assumeEligibleSquad:true,assumeStageTransition:true,assumeSpawnSurvival:true,assumeTransport:true};}
export function applyA70Rescue(world,step,data,applyOrigin){
 const fail=reason=>({ok:false,world,reason});
 const active=id=>world.researched.has(id)&&!world.disabled.has(id);
 const stock=id=>Number(world.items?.[id]||0)+Number(world.otherItems?.[id]||0);
 if(JSON.stringify(data.a70RescueProof)!==JSON.stringify(exactProof)||!data.sourceItemIds?.has(item)||!(data.missionResearchSources?.[done]??[]).some(x=>JSON.stringify(x)===JSON.stringify(missionSource)))return fail('A70 original source proof mismatch');
 const expected=rescueStep(world.month);
 if(JSON.stringify(Object.keys(step).sort())!==JSON.stringify(Object.keys(expected).sort())||Object.keys(expected).some(k=>JSON.stringify(step[k])!==JSON.stringify(expected[k])))return fail('A70 exact stages and assumptions required');
 if(!Number.isSafeInteger(world.month)||world.month<0||world.pendingFree||!active(corpse)||active('STR_GDX_151')||active(done)||world.disabled.has(done)||stock(token)<1||stock(item)!==0||world.otherItems==null)return fail('A70 mission research/item gates blocked');
 if(!Array.isArray(world.mapClaimKeys)||world.mapClaimKeys.includes(receiptKey)||world.completedMissions?.has(stages[1]))return fail('A70 duplicate or missing receipt history');
 const result=applyOrigin(world,{type:'missionResearch',research:done,deployment:stages[1],script,assumeOutcome:true},data);
 if(!result.ok||!result.world.researched.has(done)||result.world.disabled.has(done)||!result.world.completedMissions?.has(stages[1])||result.world.pendingFree)return fail('A70 atomic final mission research rejected: '+(result.reason??'completion mismatch'));
 const next=result.world;
 if(Number(next.items[item]||0)!==0||Number(next.items[token]||0)!==Number(world.items[token]||0))return fail('A70 unexpected inventory mutation');
 next.items[item]=1;next.mapClaimKeys.push(receiptKey);
 return {...result,world:next,assumed:true,notes:[...(result.notes||[]),'Conditional two-stage rescue: successful spawn, 100% VIP survival, final neutral civilian recovery A70 x1 and tower completion in one receipt; eligible squad/craft and installed game not certified']};
}
export function patchCore(b){
 let s=Buffer.isBuffer(b)?b.toString('utf8'):String(b);
 function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 patch("'missionRecovery','prissBounty'","'missionRecovery','prissBounty','a70Rescue'");
 patch("const before=current(),result=step.type==='prissBounty'?","const before=current(),result=step.type==='a70Rescue'?globalThis.__xpzA70Apply(before,step,data,applyOriginWitnessStep):step.type==='prissBounty'?");
 return s;
}
