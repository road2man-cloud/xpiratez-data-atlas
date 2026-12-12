import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/';
export const item='STR_ZAN_01',gate='STR_GDX_135',done='STR_LABYRINTHUS_NOCTIS_DONE',script='LabyrinthusNoctisMissionA',stages=['STR_LABYRINTHUS_NOCTIS_LANDING','STR_LABYRINTHUS_NOCTIS'];
export const craftKey='craftBuild:STR_CAPSULE:1',claimKey='mission-bounty:STR_LABYRINTHUS_NOCTIS:STR_ZAN_01';
export const materials={STR_ALIEN_ALLOYS:200,STR_ELERIUM_115:500,STR_UFO_NAVIGATION:4,STR_ALIEN_FOOD:8,STR_FUSION_TORCH_CLIP:3,STR_CLOAKING_DEVICE:1,STR_SPACE_SUIT:8};
export const cost=1000000,fixtureSha='57544d7080da2374764525c146112aa7aca97ca791a270b3a05704b49c90d2c5';
export const missionSource={deployment:stages[1],reward:'mission-success',startingCondition:'STR_STARCON_MARS',scripts:[{script,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:100,researchPositive:[gate],researchNegative:[done],itemPositive:[],itemNegative:[]}]};
const proof={schema:'XPZ_ZAN01_CAMPAIGN_V1',fixtureSha,craft:'STR_CAPSULE',craftResearch:'STR_MARS_CAPSULE',materials,cost,time:30000,space:20,functions:['WORKS'],stages,script,gate,done,item,quantity:1};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function addZanSource(data){
 const b=readFileSync(new URL('alt4-zan01-bounty-contract-result-20261211.json',import.meta.url));assert.equal(sha(b),fixtureSha);const f=JSON.parse(b);assert(Object.values(f.checks).every(Boolean)&&f.fixtureOnly);
 const r=readFileSync(root+'Piratez.rul'),g=readFileSync(root+'Piratez_Globals.rul');assert.equal(sha(r),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');assert.equal(sha(g),'edb8bcb32e37592bade81150e2cc7b42f3ec8b85b9a892cc015698a5168f2104');
 const lines=r.toString('utf8').split(/\r?\n/),i=lines.indexOf('  - name: STR_CAPSULE'),j=lines.findIndex((l,k)=>k>i&&/^  - |^[A-Za-z]/.test(l));assert(i>=0&&j>i);
 const recipe=lines.slice(i,j);assert.deepEqual(recipe,['  - name: STR_CAPSULE','    category: STR_CRAFT','    requires:','      - STR_MARS_CAPSULE','    space: 20','    time: 30000','    cost: 1000000','    requiresBaseFunc: [WORKS]','    requiredItems:',...Object.entries(materials).map(([k,v])=>'      '+k+': '+v),'    refund: true','    listOrder: 390']);
 const gl=g.toString('utf8').split(/\r?\n/),a=gl.indexOf('    allowedCraft: &allowedCraftIPL'),z=gl.findIndex((x,k)=>k>a&&!/^      - /.test(x));assert(gl.slice(a,z).includes('      - STR_CAPSULE'));const m=gl.indexOf('  - type: STR_STARCON_MARS');assert(gl.slice(m,m+9).includes('    allowedCraft: *allowedCraftIPL'));
 assert(data.sourceItemIds.has(item));const old=data.missionResearchSources[done]??[];
 return {...data,zan01Proof:proof,missionResearchSources:{...data.missionResearchSources,[done]:[...old.filter(x=>x.deployment!==stages[1]),missionSource]}};
}
export const buildStep=month=>({type:'zanCapsuleBuild',month,craft:'STR_CAPSULE',receiptKey:craftKey,assumeWorkshopCapacity:true,assumeHangarCapacity:true,assumeBuildTime:true});
export const bountyStep=month=>({type:'zan01Bounty',month,stages:[...stages],script,receiptKey:claimKey,craftReceipt:craftKey,assumeOutcome:true,assumeFullVictory:true,assumeEligibleSquad:true,assumeStageTransition:true,assumeTransport:true});
const exact=(s,e)=>eq(Object.keys(s).sort(),Object.keys(e).sort())&&Object.keys(e).every(k=>eq(s[k],e[k]));
export function applyZanStep(w,s,d,applyOrigin){
 const fail=reason=>({ok:false,world:w,reason});
 const active=id=>w.researched.has(id)&&!w.disabled.has(id);
 if(!eq(d.zan01Proof,proof)||!d.sourceItemIds.has(item)||!(d.missionResearchSources[done]??[]).some(x=>eq(x,missionSource)))return fail('ZAN source mismatch');
 if(w.pendingFree||!Array.isArray(w.mapClaimKeys)||!Number.isSafeInteger(w.month)||w.month<0)return fail('ZAN world context mismatch');
 if(s.type==='zanCapsuleBuild'){
  if(!exact(s,buildStep(w.month))||w.mapClaimKeys.includes(craftKey)||!active('STR_MARS_CAPSULE')||!w.baseFunctions.has('WORKS')||!Number.isSafeInteger(w.funds)||w.funds<cost||Object.entries(materials).some(([k,v])=>!Number.isSafeInteger(w.items[k])||w.items[k]<v))return fail('Capsule research/material/fund/capacity or duplicate blocked');
  const next=structuredClone(w);next.funds-=cost;for(const [k,v] of Object.entries(materials))next.items[k]-=v;next.mapClaimKeys.push(craftKey);
  return {ok:true,world:next,assumed:true,notes:['One conditional capsule build, original materials and cost charged; workshop/hangar/time not observed. Craft receipt is a modeled asset, not a stock item.']};
 }
 if(!exact(s,bountyStep(w.month))||!active(gate)||active(done)||w.disabled.has(done)||!w.mapClaimKeys.includes(craftKey)||w.mapClaimKeys.includes(claimKey)||w.completedMissions?.has(stages[1]))return fail('ZAN stage/gate/craft/duplicate blocked');
 const res=applyOrigin(w,{type:'missionResearch',research:done,deployment:stages[1],script,assumeOutcome:true},d);
 if(!res.ok||!res.world.researched.has(done)||res.world.disabled.has(done)||!res.world.completedMissions?.has(stages[1])||res.world.pendingFree)return fail('ZAN mission award rejected: '+(res.reason??'completion mismatch'));
 const n=Number(res.world.items[item]||0)+1;if(!Number.isSafeInteger(n)||n<1)return fail('ZAN inventory overflow');
 res.world.items[item]=n;res.world.mapClaimKeys.push(claimKey);
 return {...res,assumed:true,notes:[...(res.notes??[]),'Original two-stage success reward, ZAN01 x1; actual launch, crew, stage transition, battle and return conditional.']};
}
export function patchZanCore(b){
 let s=Buffer.isBuffer(b)?b.toString('utf8'):String(b);
 const edit=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,b);};
 edit("'missionRecovery','prissBounty'","'missionRecovery','prissBounty','zanCapsuleBuild','zan01Bounty'");
 edit("const before=current(),result=step.type==='prissBounty'?","const before=current(),result=['zanCapsuleBuild','zan01Bounty'].includes(step.type)?globalThis.__xpzZanApply(before,step,data,applyOriginWitnessStep):step.type==='prissBounty'?");
 return s;
}
