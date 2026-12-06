// Read-only admission regression: difficulty variants are not ordinary repairs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {preservesOriginalActions} from '../public/soldiers/modern/normalized-career-replay-v11.js';
const pins={
 'public/soldiers/modern/normalized-career-replay-v11.js':'1872d6de17368c874954961a99b5ce4eb4868062',
 'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1',
 'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed'
};
const read=p=>fs.readFileSync(p,'utf8');
for(const [p,h] of Object.entries(pins)){
 const bytes=Buffer.from(read(p).replace(/\r\n/g,'\n'));
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),h,p);
}
const s=read('public/data/soldier-career-normalized-v1-direct.js'),marker='export const directCareerRows = ';
assert(s.includes(marker));
const row=JSON.parse(s.slice(s.indexOf(marker)+marker.length).trim().replace(/;$/,''))['alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0'];
const original=row.actions,rules=JSON.parse(read('public/data/soldiers-modern-index.json')).researchRules;
assert.equal(original.length,2110);
assert.equal(original[508].type,'eventResearch');assert.equal(original[508].research,'STR_CLOAKING_DEVICE');
const context={type:'campaignContext',difficulty:1,assumption:true};
const replacement=original.map((x,i)=>i===508?{type:'research',id:'STR_CLOAKING_DEVICE'}:x);
const add=xs=>[context,...xs.map(x=>x.type==='collectItemReward'?{...x,sourceIndex:x.sourceIndex+1}:x)];
const check=(name,expected,actions,repairChanges=[])=>{
 const actual=preservesOriginalActions(original,{kind:repairChanges.length?'repaired':'replayed',actions,repairChanges},rules);
 assert.equal(actual,expected,name);console.log(JSON.stringify({name,expected,actual}));
};
check('unchanged',true,original);
check('insert difficulty only',false,add(original),[{kind:'inserted',id:'difficulty',at:0}]);
check('replace cloak event only',false,replacement,[{kind:'replaced',from:508,id:'STR_CLOAKING_DEVICE'}]);
check('both',false,add(replacement),[{kind:'inserted',at:0},{kind:'replaced',from:508,id:'STR_CLOAKING_DEVICE'}]);
console.log('PASS: separate candidate identity is required; do not weaken original repair gate');
