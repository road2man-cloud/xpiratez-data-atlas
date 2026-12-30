// Exact data delta, no execution of imported JS or production writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const pin={oldSeed:'d3e0e001e9ea2ead5fe92a8847875b93d8b9146d',newSeed:'595a4259a34bb02660f344a68ba9612ab08d75f3',oldDirect:'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c',newDirect:'ce3deb99da76ceeab673e206bc0bae964a55982a'};
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function get(h){const b=execFileSync('git',['cat-file','blob',h],{maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});assert.equal(sha(b),h);return b.toString()}
function parseExport(s,k){const a=s.match(new RegExp('(?:^|\\n)export const '+k+'\\s*=\\s*'));assert(a,k);let x=s.slice(a.index+a[0].length).trim();const next=x.search(/;\s*(?:\r?\n)export const /);if(next>=0)x=x.slice(0,next);else x=x.replace(/;\s*$/,'');return JSON.parse(x)}
const a=parseExport(get(pin.oldSeed),'RESEARCH_SEED_PACK'),b=parseExport(get(pin.newSeed),'RESEARCH_SEED_PACK');
const x=get(pin.oldDirect),y=get(pin.newDirect),oldDirect=parseExport(x,'directCareerRows'),newDirect=parseExport(y,'directCareerRows');
assert.equal(a.sourceMetadataSha256,b.sourceMetadataSha256);
assert.equal(parseExport(x,'directCareerMetadata'),a.sourceMetadataSha256);assert.equal(parseExport(y,'directCareerMetadata'),a.sourceMetadataSha256);
function delta(a,b){const keys=Object.keys(a),newKeys=Object.keys(b),added=newKeys.filter(k=>!Object.hasOwn(a,k)),removed=keys.filter(k=>!Object.hasOwn(b,k)),changed=newKeys.filter(k=>Object.hasOwn(a,k)&&digest(a[k])!==digest(b[k]));return {before:keys.length,after:newKeys.length,added,removed,changed,unchanged:keys.length-removed.length-changed.length}}
const sd=delta(a.rows,b.rows),dd=delta(oldDirect,newDirect);
const seedTargets=[...sd.added,...sd.changed].map(id=>({id,oldActions:a.rows[id]?.steps?.length??null,newActions:b.rows[id]?.steps?.length??null,oldDigest:a.rows[id]?digest(a.rows[id]):null,newDigest:digest(b.rows[id])}));
const directTargets=[...dd.added,...dd.changed].map(id=>({id,origin:newDirect[id].origin,body:newDirect[id].body,oldActions:oldDirect[id]?.actions?.length??null,newActions:newDirect[id]?.actions?.length??null,oldDigest:oldDirect[id]?digest(oldDirect[id]):null,newDigest:digest(newDirect[id])}));
const result={schema:'XPZ_C_REV54_MAIN_DATA_DELTA_V1',pin,sourceMetadataSha256:a.sourceMetadataSha256,seed:sd,direct:dd,seedTargets,directTargets,seedTopLevelDelta:delta(a,b),engineBlobsDelta:delta(a.engineBlobs||{},b.engineBlobs||{}),oldSourceCommit:a.sourceCommit,newSourceCommit:b.sourceCommit,productionChanged:false,replayPerformed:false};
fs.writeFileSync('XPZ-C-0001-rev54-latest-main-data-delta-result.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
