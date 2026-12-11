// followup-109: original underground hunting bundle, no arbitrary specimens.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipe='STR_UNDERGROUND_HUNTING_XXX',input={STR_TORCH:5,STR_JAVELINS:2},output={STR_MUTANT_MEAT:6,STR_LOBSTERMAN_HIDE:1};
export const huntingStep={type:'settleUndergroundHunt',recipe,selectedOutput:output,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin};
export function applyHuntingSupplyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).filter(x=>x.startsWith('  - name: '+recipe+'\n'));assert.equal(rows.length,1);
 assert.match(rows[0],/requires:\s+- STR_UNDERGROUND_HUNTING\s+space: 0\s+time: 650\s+cost: 0\s+requiresBaseFunc: \[WELL\]\s+requiredItems:\s+STR_TORCH: 5\s+STR_JAVELINS: 2\s+producedItems: \{\}/);
 assert(rows[0].includes('- [1, {STR_MUTANT_MEAT: 6, STR_LOBSTERMAN_HIDE: 1}]'));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const huntingExpected=${JSON.stringify(huntingStep)};
 function huntingSupplyReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason});
  if(!sameLeaderPrison(step,huntingExpected)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has("STR_UNDERGROUND_HUNTING")||input.disabled.has("STR_UNDERGROUND_HUNTING")||!input.baseFunctions.has("WELL")||history.some(h=>h.step?.type===step.type))return fail("hunt source or prerequisites or duplicate");
  if(!Object.entries(${JSON.stringify(input)}).every(([id,n])=>(input.items[id]??0)>=n)||!Object.keys(${JSON.stringify(output)}).every(id=>data.sourceItemIds.has(id)))return fail("hunt input or output identity");
  const world=structuredClone(input);for(const [id,n] of Object.entries(${JSON.stringify(input)}))world.items[id]-=n;for(const [id,n] of Object.entries(${JSON.stringify(output)}))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original hunt: five torches and two javelins consumed; six meat and one hide selected whole positive-weight bundle, work completion and outcome conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};replace('const allowed=new Set([','const allowed=new Set(["settleUndergroundHunt",');replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');replace('const result=step.type==="settleEuropeanSalvage"?','const result=step.type==="settleUndergroundHunt"?huntingSupplyReplay(data,snapshots,before,step):step.type==="settleEuropeanSalvage"?');fs.writeFileSync(p,src);return {pin,recipe,input,output,time:650,weight:1};
}
