import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readCanonicalCareerActions} from '../public/branch-soldier-atlas-career-core.js';
const hash=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const meta='rules',birth={type:'recruit',profile:'P',soldier:'origin',band:'min'},research={type:'research',id:'A'},transform={type:'transform',transform:'T',soldier:'origin'},growth={type:'conditionalCapGrowth',soldier:'origin',assumption:true};
const prefix=[research,birth],steps=[...prefix,growth,transform];
const p={origin:'P',branch:'B',root:'R',suffix:[birth],fullActionHash:hash(prefix)};
const route={kind:'unlock',input:'unlock:pair',pair:'pair',root:'R',origin:'P',branch:'B',body:'OGRE',order:['T'],birthActionHash:p.fullActionHash,actions:[growth,transform],fullActionHash:hash(steps)};
const row={source:'frontier',id:'r',origin:'P',branch:'B',body:'OGRE',order:['T'],hash:route.fullActionHash};
const ledger={sourceMetadataSha256:meta,routes:{r:route}};
const db={sourceMetadataSha256:meta,originUnlockSearch:{pairs:{pair:p},roots:{R:{actions:[research]}}},populationFrontierChronology:ledger,populationResearchCareer:ledger,populationChronologicalCareer:ledger,populationGrowthReplay:ledger};
for(const source of ['frontier','research','chronological','growth']){
 test(source+' recovers exact birth, growth and treatment sequence',async()=>assert.deepEqual(await readCanonicalCareerActions(db,{...row,source},meta),steps));
}
test('reject changed action hash and wrong order',async()=>{
 await assert.rejects(readCanonicalCareerActions(db,{...row,hash:'bad'},meta));
 await assert.rejects(readCanonicalCareerActions(db,{...row,order:['OTHER']},meta));
});
test('new-pair entry strips only trailing initial growth already removed by producer',async()=>{
 const r={...route,seed:'S'},d={...db,populationNewPairCareer:{sourceMetadataSha256:meta,routes:{r}},populationNewPairEntry:{routes:{S:{origin:'P',branch:'B',root:'R',actions:[birth,growth]}},roots:{R:{actions:[research]}}}};
 assert.deepEqual(await readCanonicalCareerActions(d,{...row,source:'newpair'},meta),steps);
});
test('event birth insertion preserves original root order',async()=>{
 const b={origin:'P',branch:'B',root:'R',insertionAt:1,extraBeforeBirth:[],inserted:[birth],fullActionHash:hash(prefix)};
 const d={...db,originEventBirth:{variants:{E:b},roots:{R:{actions:[research]}}},populationGrowthReplay:{sourceMetadataSha256:meta,routes:{r:{...route,kind:'event',input:'event:E'}}}};
 assert.deepEqual(await readCanonicalCareerActions(d,{...row,source:'growth'},meta),steps);
});
test('do not invent original action evidence for unsupported source',async()=>assert.equal(await readCanonicalCareerActions(db,{...row,source:'alternating'},meta),null));
