import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/';
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const defs={
 orders:{item:'STR_BLACK_SUN_ORDERS',gate:'STR_GDX_131',script:'blackSunCultOutpost1',stages:['STR_LOC_MOON_NAZIS_1'],terrain:'MOONBERIA',block:'MOONBERIA20',map:'NOOBERIA',group:5,position:[13,9,1],odds:100},
 database:{item:'STR_BLACK_SUN_DATABASE',gate:'STR_GDX_132',script:'blackSunCultHQ',stages:['STR_LOC_MOON_NAZIS_2','STR_LOC_THULEBASE'],terrain:'THULEBASE',block:'THULEBASE_08B',map:'THULEBASE',group:7,position:[3,7,1],odds:35}
};
const done='STR_MOON_MISSION_DONE';
const moonSource={deployment:defs.orders.stages[0],reward:'mission-success',startingCondition:'STR_STARCON_EXO',scripts:[{script:defs.orders.script,mode:'fixed',firstMonth:0,lastMonth:-1,executionOdds:100,researchPositive:[defs.orders.gate],researchNegative:[defs.orders.item],itemPositive:[],itemNegative:[]}]};
function prove(){
 const files={};const load=n=>{const b=readFileSync(root+n);files[n]=createHash('sha256').update(b).digest('hex');return b.toString('utf8').replace(/\r\n/g,'\n');};
 const p=load('Piratez_Planet.rul'),f=load('Piratez_Factions.rul'),m=load('Piratez_Mapscripts.rul'),r=load('Piratez.rul');
 function block(s,h){const i=s.indexOf(h+'\n');assert(i>=0,h);const j=s.indexOf('\n  - ',i+1);return s.slice(i,j<0?undefined:j);}
 for(const d of Object.values(defs)){
  const terrain=block(p,'  - name: '+d.terrain),idx=terrain.indexOf('      - name: '+d.block+'\n');assert(idx>=0);
  const tail=terrain.slice(idx),e=tail.indexOf('\n      - name:',1),b=tail.slice(0,e<0?undefined:e);
  assert(b.includes('groups: '+d.group)&&b.includes(d.item+':\n            - ['+d.position.join(', ')+']'));
  assert(terrain.includes('script: '+d.map));const map=block(m,'  - type: '+d.map);assert(map.includes('groups: '+d.group));
  const sc=block(f,'  - type: '+d.script);assert(sc.includes('        '+d.stages[0]+': 100')&&sc.includes('      '+d.gate+': true')&&sc.includes('      '+d.item+': false')&&sc.includes('executionOdds: '+d.odds));
  assert(block(r,'  - name: '+d.item).includes('destroyItem: true'));
 }
 const out=block(f,'  - type: STR_LOC_MOON_NAZIS_1\n    startingCondition: STR_STARCON_EXO');assert(out.includes('unlockedResearch: '+done)&&out.includes('- MOONBERIA'));
 const hq=block(f,'  - type: STR_LOC_MOON_NAZIS_2\n    startingCondition: STR_STARCON_EXO');assert(hq.includes('nextStage: STR_LOC_THULEBASE'));
 assert(block(f,'  - type: STR_LOC_THULEBASE').includes('- THULEBASE'));
 return {schema:'XPZ_BLACK_SUN_RECOVERY_V1',files,defs,moonSource,policy:'Conditional original map placement, eligible exo craft and squad, successful full victory, stage transition and return; not actual game observation.'};
}
export function addBlackSun(d){const proof=prove();for(const x of Object.values(defs))assert(d.sourceItemIds.has(x.item));return {...d,blackSunProof:proof,missionResearchSources:{...d.missionResearchSources,[done]:[...(d.missionResearchSources[done]??[]).filter(x=>x.deployment!==moonSource.deployment),moonSource]}};}
export function blackSunStep(kind,month){const d=defs[kind];assert(d);return {type:'blackSunRecovery',kind,month,script:d.script,stages:d.stages,terrain:d.terrain,block:d.block,item:d.item,receiptKey:'blackSun:'+kind,assumeEligibleCraft:true,assumeEligibleSquad:true,assumeOutcome:true,assumeMapPlacement:true,assumeFullVictory:true,assumeTransport:true,assumeStageTransition:kind==='database'};}
export function applyBlackSun(w,s,d,origin){const fail=reason=>({ok:false,world:w,reason});const x=defs[s.kind];if(!x||!eq(s,blackSunStep(s.kind,w.month))||!eq(d.blackSunProof?.defs,defs)||w.pendingFree||!active(w,x.gate)||active(w,x.item)||w.mapClaimKeys.includes(s.receiptKey)||w.items[x.item]>0)return fail('black sun prerequisites or receipt mismatch');
 let res={ok:true,world:structuredClone(w),notes:[],assumed:true};
 if(s.kind==='orders'&&!active(w,done)){res=origin(w,{type:'missionResearch',research:done,deployment:moonSource.deployment,script:x.script,assumeOutcome:true},d);if(!res.ok||!active(res.world,done)||res.world.pendingFree)return fail(res.reason??'moon completion mismatch');}
 res.world.items[x.item]=(res.world.items[x.item]||0)+1;res.world.mapClaimKeys.push(s.receiptKey);return {...res,assumed:true,notes:[...(res.notes??[]),'Conditional source-bound '+x.block+' item recovery; eligible transport and full mission success assumed']};}
