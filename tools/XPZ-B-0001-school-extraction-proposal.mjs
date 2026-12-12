// followup-121: three original late-campaign extraction outcomes, full bundle accounting.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipes=[
 {key:'romanica',recipe:'STR_LOOTBOX_SCAVENGING_EUROPE',research:'STR_LOOTBOX_SCAVENGING',input:'STR_LOOTBOX_SCAVENGING_EUROPE',fixed:{STR_SCRAP_METAL:10},random:{STR_ART_PIECE:3,STR_GOLDEN_CUP:2,STR_GOLDEN_CROSS:1,STR_RING:5,STR_MEDALLION:2,STR_COINS:40},weight:10,time:20},
 {key:'pba',recipe:'STR_LOOTBOX_SCAVENGING_EUROPE',research:'STR_LOOTBOX_SCAVENGING',input:'STR_LOOTBOX_SCAVENGING_EUROPE',fixed:{STR_SCRAP_METAL:10},random:{STR_PBA_CORPSE:1},weight:5,time:20},
 {key:'missile',recipe:'STR_LOOTBOX_SUPPLIES_EX',research:'STR_LOOTBOX_SUPPLIES',input:'STR_LOOTBOX_SUPPLIES',fixed:{STR_SCRAP_METAL:2},random:{STR_SIDEWINDER_MISSILES:1},weight:1,time:5}
];
export const schoolExtractionStep=key=>{const r=recipes.find(x=>x.key===key);assert(r);return {type:'settleSchoolExtraction',key,recipe:r.recipe,selectedRandomOutput:r.random,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin};};
export function applySchoolExtractionProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const evidence=[];
 for(const r of recipes){
  const a=rows.filter(b=>b.startsWith('  - name: '+r.recipe+'\n')&&b.includes('category: STR_EXTRACTION'));assert.equal(a.length,1);const b=a[0];
  const field=name=>b.match(new RegExp('^    '+name+':\\n((?:      STR_\\w+: \\d+\\n)+)','m'))[1];
  const obj=t=>Object.fromEntries([...t.matchAll(/^      (STR_\w+): (\d+)$/gm)].map(m=>[m[1],+m[2]]));
  assert.deepEqual(obj(field('requiredItems')),{[r.input]:1});assert.deepEqual(obj(field('producedItems')),r.fixed);
  assert(b.includes('requires:\n      - '+r.research+'\n'));assert(b.includes('time: '+r.time+'\n')&&b.includes('cost: 0\n'));assert(!/^    requiresBaseFunc:/m.test(b));
  assert(b.includes('- ['+r.weight+', {'+Object.entries(r.random).map(([id,n])=>id+': '+n).join(', ')+'}]'));
  const total=[...b.matchAll(/^      - \[(\d+), \{/gm)].reduce((n,m)=>n+Number(m[1]),0);assert(total>r.weight);
  evidence.push({...r,total,cost:0});
 }
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const schoolExtractionRecipes=${JSON.stringify(recipes)};
 function schoolExtractionReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),r=schoolExtractionRecipes.find(x=>x.key===step.key);
  if(!r||!sameLeaderPrison(step,{type:"settleSchoolExtraction",key:r.key,recipe:r.recipe,selectedRandomOutput:r.random,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:"${pin}"})||history.some(h=>h.step?.type===step.type&&h.step.key===step.key)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.baseFunctions.has("WORKS")||!input.researched.has(r.research)||input.disabled.has(r.research))return fail("school extraction source, sequence or prerequisites");
  if((input.items[r.input]??0)<1||!Object.keys({...r.fixed,...r.random}).every(id=>data.sourceItemIds.has(id)))return fail("school extraction stock or item identity");
  const world=structuredClone(input);world.items[r.input]--;for(const [id,n] of [...Object.entries(r.fixed),...Object.entries(r.random)])world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original positive-weight extraction, fresh box consumed and complete fixed/random bundle; completion and selected outcome conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set(["settleSchoolExtraction",');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=Object.hasOwn(studyExpected,step.type)?','const result=step.type==="settleSchoolExtraction"?schoolExtractionReplay(data,snapshots,before,step):Object.hasOwn(studyExpected,step.type)?');
 fs.writeFileSync(p,src);return {pin,recipes:evidence};
}
