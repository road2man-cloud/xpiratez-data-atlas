// followup-96: separate passenger mission, two bounded crew receipts.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {leaderStep} from './XPZ-B-0001-leader-prison-proposal.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const {rank,captures,assumeOneFreeContainmentSlot,...source}=leaderStep;
export const crewStep={...source,type:'captureAcademyPassengerCrew',ranks:{STR_SECTOID_EXPLORER:6,STR_SECTOID_ENGINEER:2},captures:{STR_SECTOID_EXPLORER:1,STR_SECTOID_ENGINEER:1},assumeDistinctLaterMissionOccurrence:true,assumeTwoFreeContainmentSlots:true};
export function applyPassengerCrewProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const getRaw=(f,h)=>{const b=fs.readFileSync(f);assert.equal(sha(b),h,f);return b.toString('utf8').replace(/\r\n/g,'\n');};
 const F=getRaw(path.join(rawRoot,'Piratez_Factions.rul'),source.sourceHashes['Piratez_Factions.rul']),A=getRaw(path.join(rawRoot,'Piratez_Armors.rul'),source.sourceHashes['Piratez_Armors.rul']),std=getRaw(path.resolve(rawRoot,'../../../../standard/xcom1/items.rul'),'d1cdc6021ee5ad27033a3471de53ca1807b7bf8f992cd5f38f626eb640d016ec');
 const get=(t,tag,id,re)=>{const a=[...t.matchAll(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 const dep=get(F,'type',source.deployment,/data:/),members=[...get(F,'id',source.race,/members:/).matchAll(/^      - (STR_\w+)/gm)].map(x=>x[1]);
 assert(!/customUnitType:|\n    race:/.test(dep));
 for(const [id,rank,armor,corpse,itemText] of [['STR_SECTOID_EXPLORER',6,'SECTOID_ARMOR_P9','STR_ACADEMY_9_CORPSE_BATTLE',F],['STR_SECTOID_ENGINEER',2,'SECTOID_ARMOR_P3B','STR_ACADEMY_3_CORPSE_BATTLE',std]]){
  assert.equal(members[rank],id);assert.match(dep,new RegExp('alienRank: '+rank+'\\s+lowQty: 1\\s+highQty: 1\\s+dQty: 0'));
  const u=get(F,'type',id,/stats:/);assert.match(u,new RegExp('armor: '+armor+'(?:\\n|$)'));assert.match(u,/canSurrender: true/);assert(!/capturable: false|\n    liveAlien:/.test(u));
  assert.match(get(A,'type',armor,/corpseBattle:/),new RegExp('corpseBattle:\\s+- '+corpse));assert(!/recover: false/.test(get(F,'type',corpse,/battleType:/)));
  assert.match(get(itemText,'type',id,/liveAlien:/),/recover: true\s+liveAlien: true/);
 }
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const hook=[
 'const crewExpected='+JSON.stringify(crewStep)+';',
 'function passengerCrew(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' if(!sameLeaderPrison(step,crewExpected)||input.pendingFree||input.difficulty!==1||input.month<4||!input.inventoryKnown||input.researched.has("STR_ACADEMY_ANGRY")&&!input.disabled.has("STR_ACADEMY_ANGRY")||!history.some(h=>h.step?.type==="captureAcademyPassengerLeader")||history.some(h=>h.step?.type===step.type))return fail("crew requires distinct subsequent passenger mission");',
 ' if(!Object.entries(step.sourceHashes).every(([file,sha256])=>arr(data.meta?.source?.rules).some(x=>x.file===file&&x.sha256===sha256))||!Object.keys(step.captures).every(id=>data.sourceItemIds.has(id)&&(input.items[id]??0)===0))return fail("crew source or inventory invalid");',
 ' const world=structuredClone(input);for(const [id,n] of Object.entries(step.captures))world.items[id]=n;',
 ' return {ok:true,world,assumed:true,notes:["Distinct later academyNotAngry passenger occurrence, intact accessible hopper, noncom ranks 6/2, one live capture each. Ready crew, success, extraction, retained operational jail and two free slots assumed. No other loot or costs certified."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set(["captureAcademyPassengerCrew",');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=Object.hasOwn(leaderPrisonExpected,step.type)?','const result=step.type==="captureAcademyPassengerCrew"?passengerCrew(data,snapshots,before,step):Object.hasOwn(leaderPrisonExpected,step.type)?');
 fs.writeFileSync(p,out);return {sourceHashes:source.sourceHashes,rankMap:crewStep.ranks,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),scope:'Distinct subsequent passenger mission, exact two live captures, no further loot or economic simulation.'};
}
