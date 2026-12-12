// Followup-118: source-pinned, inventory-funded extraction chain to examination room.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipes=[
 {recipe:'STR_LOOTBOX_SCAVENGING_EUROPE',research:'STR_LOOTBOX_SCAVENGING',functions:['WORKS'],input:{STR_LOOTBOX_SCAVENGING_EUROPE:1},fixed:{STR_SCRAP_METAL:10},random:{STR_LOOTBOX_SMUGGLER:3},weight:5,total:970,time:20,cost:0},
 {recipe:'STR_LOOTBOX_SMUGGLER_EX',research:'STR_LOOTBOX_SMUGGLER',functions:['WORKS','CPU'],input:{STR_LOOTBOX_SMUGGLER:1},fixed:{STR_ELECTRONIC_PIECES:1,STR_ALIEN_ALLOYS:2},random:{STR_EXAMINATION_ROOM:1},weight:1,total:50,time:200,cost:1000}
];
export const smugglerStep=(recipe,run)=>{const r=recipes.find(x=>x.recipe===recipe);assert(r&&Number.isSafeInteger(run)&&run>0);return {type:'openSmugglerSupply',recipe,run,selectedRandomOutput:r.random,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin};};
export function applySmugglerSupplyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 for(const r of recipes){
  const a=rows.filter(b=>b.startsWith('  - name: '+r.recipe+'\n')&&b.includes('category: STR_EXTRACTION'));assert.equal(a.length,1);const b=a[0];
  const field=name=>b.match(new RegExp('^    '+name+':\\n((?:      STR_\\w+: \\d+\\n)+)','m'))[1];
  const obj=t=>Object.fromEntries([...t.matchAll(/^      (STR_\w+): (\d+)$/gm)].map(m=>[m[1],+m[2]]));
  assert.deepEqual(obj(field('requiredItems')),r.input);assert.deepEqual(obj(field('producedItems')),r.fixed);
  assert(b.includes('requires:\n      - '+r.research+'\n'));assert(b.includes('time: '+r.time+'\n')&&b.includes('cost: '+r.cost+'\n'));
  if(r.functions.length===2)assert(b.includes('requiresBaseFunc: [WORKS, CPU]'));else assert(!b.includes('requiresBaseFunc:'));
  const outcome='- ['+r.weight+', {'+Object.entries(r.random).map(([id,n])=>id+': '+n).join(', ')+'}]';
  assert(b.includes(outcome));assert.equal([...b.matchAll(/^      - \[(\d+), \{/gm)].reduce((n,m)=>n+Number(m[1]),0),r.total);
 }
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const smugglerRecipes=${JSON.stringify(recipes)};
 function smugglerSupplyReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),r=smugglerRecipes.find(x=>x.recipe===step.recipe),run=1+history.filter(h=>h.step?.type==="openSmugglerSupply"&&h.step.recipe===step.recipe).length;
  if(!r||!sameLeaderPrison(step,{type:"openSmugglerSupply",recipe:r.recipe,run,selectedRandomOutput:r.random,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:"${pin}"})||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has(r.research)||input.disabled.has(r.research)||!r.functions.every(x=>input.baseFunctions.has(x)))return fail("extraction source, sequential occurrence or requirements");
  if(!Number.isFinite(input.funds)||input.funds<r.cost||!Object.entries(r.input).every(([id,n])=>(input.items[id]??0)>=n)||!Object.keys({...r.fixed,...r.random}).every(id=>data.sourceItemIds.has(id)))return fail("extraction funds, stock or item identity");
  const world=structuredClone(input);world.funds-=r.cost;for(const [id,n] of Object.entries(r.input))world.items[id]-=n;for(const [id,n] of [...Object.entries(r.fixed),...Object.entries(r.random)])world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original positive-weight extraction outcome with full fixed bundle, fresh input and cost debited; engineer availability and completion conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set(["openSmugglerSupply",');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=Object.hasOwn(civicZombieExpected,step.type)?','const result=step.type==="openSmugglerSupply"?smugglerSupplyReplay(data,snapshots,before,step):Object.hasOwn(civicZombieExpected,step.type)?');
 fs.writeFileSync(p,src);return {pin,recipes};
}
