import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export function addSharedGateSupply(d){
 const bytes=readFileSync('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul');
 const sha=createHash('sha256').update(bytes).digest('hex');assert.equal(sha,'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),id='STR_TROPHY_ETHEREAL_DESTROYER';
 const block='  - name: '+id+'\n    category: STR_TROPHIES\n    requiresBaseFunc: [CULT]\n    requires:\n      - STR_TROPHY_ETHEREAL_DESTROYER_PREQ\n    space: 0\n    time: 10\n    cost: 0\n    requiredItems:\n      STR_ETHEREAL_CORPSE: 33\n    refund: true';
 assert(raw.includes(block));assert(d.sourceItemIds.has(id));
 const recipe={id,requires:[id+'_PREQ'],requiresBaseFunc:['CULT'],requiredItems:{STR_ETHEREAL_CORPSE:33},cost:0,quantity:1,implicit:true};
 const old=d.itemSupply[id]??{},existing=(old.manufacture??[]).find(r=>r.id===id);
 if(existing)for(const k of Object.keys(recipe).filter(k=>k!=='implicit'))assert.deepEqual(existing[k],recipe[k]);
 return {...d,itemSupply:{...d.itemSupply,[id]:{...old,exists:true,manufacture:existing?old.manufacture:[...(old.manufacture??[]),recipe]}},sharedGateSupplyProof:{sha,block,recipe}};
}
