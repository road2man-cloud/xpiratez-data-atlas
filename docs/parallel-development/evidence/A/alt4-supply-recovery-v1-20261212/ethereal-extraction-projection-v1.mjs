import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export function addEtherealExtraction(d){
 const bytes=readFileSync('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul');
 const sha=createHash('sha256').update(bytes).digest('hex');assert.equal(sha,'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),itemSupply={...d.itemSupply},proof=[];
 for(const rank of ['SOLDIER','NOVICE','LEADER','COMMANDER']){
  const input='STR_ETHEREAL_'+rank,id=input+'_EXTRACTION',header='  - name: '+id+'\n';assert.equal(raw.split(header).length,2);
  const start=raw.indexOf(header),block=raw.slice(start,raw.indexOf('\n  - ',start+header.length));
  const requires=[input,'STR_SKINNING',rank==='SOLDIER'?'STR_GODS_E2':'STR_GLAMOUR'],cost=rank==='SOLDIER'?100:250;
  assert(block.includes('    requires:\n'+requires.map(x=>'      - '+x+'\n').join('')));
  assert(block.includes('    cost: '+cost+'\n    requiredItems:\n      '+input+': 1\n    producedItems:\n'));
  const output=Object.fromEntries([...block.split('    producedItems:\n')[1].matchAll(/^      (\w+): (\d+)$/gm)].map(m=>[m[1],Number(m[2])]));
  assert.equal(output.STR_ETHEREAL_CORPSE,1);
  for(const [item,quantity] of Object.entries(output)){
   assert(d.sourceItemIds.has(item));const old=itemSupply[item]??{},recipe={id,requires,requiresBaseFunc:[],requiredItems:{[input]:1},cost,quantity,implicit:false},existing=(old.manufacture??[]).find(r=>r.id===id);
   if(existing){for(const k of ['requires','requiresBaseFunc','requiredItems','cost','quantity'])assert.deepEqual(existing[k],recipe[k]);}
   else itemSupply[item]={...old,exists:true,manufacture:[...(old.manufacture??[]),recipe]};
  }
  proof.push({id,input,requires,cost,output,block});
 }
 return {...d,itemSupply,etherealExtractionProof:{sha,proof}};
}
