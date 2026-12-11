// XPZ-B followup-107: source-pinned European salvage extraction.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipe='STR_LOOTBOX_SCAVENGING_EUROPE',requires='STR_LOOTBOX_SCAVENGING',output={STR_SCRAP_METAL:10,STR_NECROPLANE_PARTS:25};
export const salvageStep={type:'settleEuropeanSalvage',recipe,selectedRandomOutput:{STR_NECROPLANE_PARTS:25},assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin};
export function applyEuropeanSalvageProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).filter(x=>x.startsWith('  - name: '+recipe+'\n'));
 assert.equal(rows.length,1);const b=rows[0];
 assert.match(b,/requires:\s+- STR_LOOTBOX_SCAVENGING\s+space: 0\s+time: 20\s+cost: 0\s+requiredItems:\s+STR_LOOTBOX_SCAVENGING_EUROPE: 1\s+producedItems:\s+STR_SCRAP_METAL: 10\s+randomProducedItems:/);
 assert.match(b,/\[25, \{STR_NECROPLANE_PARTS: 25\}\]/);assert(!/requiresBaseFunc:/.test(b));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const europeanSalvageExpected=${JSON.stringify(salvageStep)};
 function europeanSalvageReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason});
  if(!sameLeaderPrison(step,europeanSalvageExpected)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has("${requires}")||input.disabled.has("${requires}")||!input.baseFunctions.has("WORKS")||history.some(h=>h.step?.type===step.type))return fail("salvage recipe prerequisites, workshop or duplicate");
  if((input.items["${recipe}"]??0)<1||!Object.keys(${JSON.stringify(output)}).every(id=>data.sourceItemIds.has(id)))return fail("salvage box or output identity");
  const world=structuredClone(input);world.items["${recipe}"]--;for(const [id,n] of Object.entries(${JSON.stringify(output)}))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Original European salvage extraction: consume one box; fixed scrap metal 10 plus selected positive-weight necroplane parts 25. No other output credited. Engineer and completion conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};
 replace('const allowed=new Set([','const allowed=new Set(["settleEuropeanSalvage",');
 replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 replace('const result=step.type==="industrialSupplyRecipe"?','const result=step.type==="settleEuropeanSalvage"?europeanSalvageReplay(data,snapshots,before,step):step.type==="industrialSupplyRecipe"?');
 fs.writeFileSync(p,src);return {pin,recipe,requires,output,randomWeight:25,time:20,cost:0};
}
