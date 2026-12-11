// followup-112: raw-pinned recurring enemy encounter and original briefcase recipe.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pins={'Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6','Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6'};
function blocks(file){const b=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',file));assert.equal(createHash('sha256').update(b).digest('hex'),pins[file]);return b.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);}
export const enemyEvent='STR_TROUBLESEEKING_ENEMY';
export function projectEnemySupply(data){
 const rows=blocks('Piratez_Events.rul');assert(data.meta.source.rules.some(x=>x.file==='Piratez_Events.rul'&&x.sha256===pins['Piratez_Events.rul']));
 const one=(tag,id)=>{const r=rows.filter(x=>x.startsWith('  - '+tag+': '+id+'\n'));assert.equal(r.length,1,id);return r[0];};
 const e=one('name',enemyEvent),choices=e.match(/randomItemList: \[([^\]]+)\]/)[1].split(', ');
 assert(!/\n    (researchList|funds|fundsRandom|points|everyItemList|everyMultiItemList):/.test(e));
 assert.equal(new Set(choices).size,choices.length);
 const routes=[];
 for(const [n,positive] of [[2,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_JACKDUMB']],[3,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_JACKDUMB']],[4,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_DUMBASS','STR_CAPTAIN_SAINT']]]){
  const script='STR_TROUBLESEEKING_'+n,b=one('type',script);
  const weights=[...b.matchAll(/^        (STR_\w+): (\d+)$/gm)];const weight=Number(weights.find(m=>m[1]===enemyEvent)?.[2]),totalWeight=weights.reduce((sum,m)=>sum+Number(m[2]),0);
  assert.equal(weight,50);assert.match(b,/firstMonth: 1\s+executionOdds: 23\s+researchTriggers:/);
  assert.deepEqual([...b.matchAll(/^       (STR_\w+): true$/gm)].map(m=>m[1]),positive);
  assert(!/\n    (lastMonth|minDifficulty|maxDifficulty|minScore|maxScore|itemTriggers|facilityTriggers):/.test(b));
  routes.push({script,mode:'weighted',monthWeights:[{month:0,weight,totalWeight}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:1,lastMonth:null,executionOdds:23,researchPositive:positive,researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}});
 }
 const itemSupply={...data.itemSupply},omitted=[];
 for(const id of choices){
  if(!data.sourceItemIds.has(id)){omitted.push(id);continue;}
  const old=itemSupply[id]??{},gs=old.eventGrants??[];
  for(const g of gs.filter(x=>x.event===enemyEvent)){assert(g.grants.every(x=>x.mode==='randomOneOf'));assert(!(g.directResearchAwards??[]).length);}
  itemSupply[id]={...old,exists:true,eventGrants:[...gs.filter(g=>g.event!==enemyEvent),{event:enemyEvent,grants:[{mode:'randomOneOf',choices:choices.length}],scriptIds:routes.map(r=>r.script),directResearchAwards:[],scriptRoutes:routes}]};
 }
 for(const id of ['STR_BANDIT_RUFFIAN','STR_BANDIT_TROUBLEMAKER','STR_BANDIT_HIGHWAYMAN','STR_GUILD_ENGINEER','STR_OGRE_KONVIKT','STR_GOVT_AGENT','STR_RAIDER_BUZZARD'])assert(choices.includes(id)&&!omitted.includes(id),id);
 return {data:{...data,itemSupply},evidence:{pin:pins['Piratez_Events.rul'],event:enemyEvent,choices,routes,omitted}};
}
const recipe='STR_BLACKMAIL',input={STR_GOVT_CORPSE:1,STR_PORN:2},output={STR_BRIEFCASE:1};
export const briefcaseStep={type:'settleBriefcaseRecipe',recipe,selectedOutput:output,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pins['Piratez.rul']};
export function applyBriefcaseProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rows=blocks('Piratez.rul').filter(x=>x.startsWith('  - name: '+recipe+'\n')&&x.includes('category:'));assert.equal(rows.length,1);
 assert.match(rows[0],/requires:\s+- STR_BLACKMAIL\s+space: 0\s+time: 250\s+cost: 0\s+requiredItems:\s+STR_GOVT_CORPSE: 1\s+STR_PORN: 2\s+producedItems: \{\}/);
 assert(rows[0].includes('- [25, {STR_BRIEFCASE: 1}]'));assert(!/\n    requiresBaseFunc:/.test(rows[0]));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const briefcaseExpected=${JSON.stringify(briefcaseStep)};
 function briefcaseReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason});
  if(!sameLeaderPrison(step,briefcaseExpected)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pins['Piratez.rul']}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has("STR_BLACKMAIL")||input.disabled.has("STR_BLACKMAIL")||!input.baseFunctions.has("WORKS")||history.some(h=>h.step?.type===step.type))return fail("briefcase recipe conditions or duplicate");
  if(!Object.entries(${JSON.stringify(input)}).every(([id,n])=>(input.items[id]??0)>=n)||!data.sourceItemIds.has("STR_BRIEFCASE"))return fail("briefcase recipe stock or identity");
  const world=structuredClone(input);for(const [id,n] of Object.entries(${JSON.stringify(input)}))world.items[id]-=n;world.items.STR_BRIEFCASE=(world.items.STR_BRIEFCASE??0)+1;
  return {ok:true,world,assumed:true,notes:["Original game recipe: consumes one government corpse and two magazines, selected weight-25 briefcase, completion conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};replace('const allowed=new Set([','const allowed=new Set(["settleBriefcaseRecipe",');replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');replace('const result=step.type==="settleMuseumBoneHunt"?','const result=step.type==="settleBriefcaseRecipe"?briefcaseReplay(data,snapshots,before,step):step.type==="settleMuseumBoneHunt"?');fs.writeFileSync(p,src);return {pin:pins['Piratez.rul'],recipe,input,output,time:250,weight:25};
}
