// XPZ-B followup-106: exact original casino reward outcomes, bounded by inputs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipes=[
 {recipe:'STR_SPIN_THE_WHEEL',input:{STR_CREDIT_CHIP_M:1,STR_TROPHY_CREDIT_JACK:1},output:{STR_CASINO_KUPON_1:1},weight:50},
 {recipe:'STR_CASINO_KUPON_1_RECLAIM',input:{STR_CASINO_KUPON_1:1},output:{STR_POLICE_SHIELD:1},weight:1}
];
export const industrialSupplySteps=recipes.map(r=>({type:'industrialSupplyRecipe',recipe:r.recipe,selectedOutput:r.output,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin}));
export function applyIndustrialSupplyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));
 assert.equal(sha(bytes),pin);
 const t=bytes.toString('utf8').replace(/\r\n/g,'\n');
 const evidence=[];
 for(const r of recipes){
  const rows=t.split(/(?=^  - (?:type|name|id): )/m).filter(x=>x.startsWith('  - name: '+r.recipe+'\n')&&x.includes('requiredItems:'));
  assert.equal(rows.length,1);const b=rows[0];
  assert.match(b,/requiresBaseFunc: \[GAMB\]/);assert.match(b,/requires:\s+- STR_GAMBLING/);assert.match(b,/cost: 0/);assert.match(b,/producedItems: \{\}/);
  const block=b.match(/^    requiredItems:\n((?:      STR_\w+: \d+\n)+)/m);
  assert.deepEqual(Object.fromEntries([...block[1].matchAll(/^      (STR_\w+): (\d+)$/gm)].map(m=>[m[1],+m[2]])),r.input);
  assert(b.includes('- ['+r.weight+', {'+Object.entries(r.output).map(([id,n])=>id+': '+n).join(', ')+'}]'));
  evidence.push({recipe:r.recipe,input:r.input,output:r.output,weight:r.weight});
 }
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const industrialRecipes=${JSON.stringify(recipes)};
 const industrialExpected=${JSON.stringify(industrialSupplySteps)};
 function industrialSupplyReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason}),r=industrialRecipes.find(x=>x.recipe===step.recipe),expected=industrialExpected.find(x=>x.recipe===step.recipe);
  if(!r||!sameLeaderPrison(step,expected)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has("STR_GAMBLING")||input.disabled.has("STR_GAMBLING")||!input.baseFunctions.has("GAMB")||history.some(h=>h.step?.type===step.type&&h.step.recipe===step.recipe))return fail("industrial recipe conditions or duplicate");
  if(!Object.entries(r.input).every(([id,n])=>(input.items[id]??0)>=n)||!Object.keys(r.output).every(id=>data.sourceItemIds.has(id)))return fail("industrial recipe stock or item identity");
  const world=structuredClone(input);for(const [id,n] of Object.entries(r.input))world.items[id]-=n;for(const [id,n] of Object.entries(r.output))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original casino recipe, full positive-weight bundle, input consumed. One occurrence per new recipe; outcome and completion conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set(["industrialSupplyRecipe",');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=["settleHistoricalGdxDuelLoot"','const result=step.type==="industrialSupplyRecipe"?industrialSupplyReplay(data,snapshots,before,step):["settleHistoricalGdxDuelLoot"');
 fs.writeFileSync(p,src);
 return {pin,evidence};
}
