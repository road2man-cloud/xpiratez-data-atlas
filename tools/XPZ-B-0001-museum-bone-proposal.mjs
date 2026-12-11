// followup-111: separately paid hunt for museum bone, exact original bundle.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const recipe='STR_UNDERGROUND_HUNTING_XXX',input={STR_TORCH:5,STR_JAVELINS:2},output={STR_MUTANT_MEAT:10,STR_BIG_BONE:1};
export const boneHuntStep={type:'settleMuseumBoneHunt',recipe,selectedOutput:output,assumeOutcome:true,assumeCompletion:true,assumeIdleEngineerAndWorkspace:true,rawSha256:pin};
export function applyBoneHuntProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez.rul'));assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m).filter(x=>x.startsWith('  - name: '+recipe+'\n'));assert.equal(rows.length,1);
 assert.match(rows[0],/requires:\s+- STR_UNDERGROUND_HUNTING\s+space: 0\s+time: 650\s+cost: 0\s+requiresBaseFunc: \[WELL\]\s+requiredItems:\s+STR_TORCH: 5\s+STR_JAVELINS: 2\s+producedItems: \{\}/);
 assert(rows[0].includes('- [1, {STR_MUTANT_MEAT: 10, STR_BIG_BONE: 1}]'));
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const hook=`const museumHuntExpected=${JSON.stringify(boneHuntStep)};
 function museumHuntReplay(data,history,input,step){
  const fail=reason=>({ok:false,world:input,reason});
  if(!sameLeaderPrison(step,museumHuntExpected)||!data.meta.source.rules.some(x=>x.file==="Piratez.rul"&&x.sha256==="${pin}")||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!input.researched.has("STR_UNDERGROUND_HUNTING")||input.disabled.has("STR_UNDERGROUND_HUNTING")||!input.baseFunctions.has("WELL")||history.some(h=>h.step?.type===step.type))return fail("museum hunt prerequisites or duplicate");
  if(!Object.entries(${JSON.stringify(input)}).every(([id,n])=>(input.items[id]??0)>=n)||!Object.keys(${JSON.stringify(output)}).every(id=>data.sourceItemIds.has(id)))return fail("museum hunt input or output identity");
  const world=structuredClone(input);for(const [id,n] of Object.entries(${JSON.stringify(input)}))world.items[id]-=n;for(const [id,n] of Object.entries(${JSON.stringify(output)}))world.items[id]=(world.items[id]??0)+n;
  return {ok:true,world,assumed:true,notes:["Distinct original hunt, full input consumed, 10 meat and 1 big bone selected positive-weight bundle; completion conditional."]};
 }
 `;
 const replace=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b);};replace('const allowed=new Set([','const allowed=new Set(["settleMuseumBoneHunt",');replace('export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');replace('const result=step.type==="settleUndergroundHunt"?','const result=step.type==="settleMuseumBoneHunt"?museumHuntReplay(data,snapshots,before,step):step.type==="settleUndergroundHunt"?');fs.writeFileSync(p,src);return {pin,recipe,input,output,time:650,weight:1};
}
