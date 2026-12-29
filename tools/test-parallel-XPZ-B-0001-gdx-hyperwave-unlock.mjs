// Focused new regression: test direct unlock without Dark Star or a codex award.
// No campaign reconstruction, only the prior pinned checkpoint-derived fixture.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {verifyCampaignSequence} from '../public/soldiers/modern/campaign-proof.js';
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const p=process.argv[2]||'XPZ-B-0001-gdx-codex-protected-result.json',bytes=fs.readFileSync(p);
assert.equal(sha(bytes),'1fc76f1e9a2ab249e5e9f1d6aea26dfc5cb9ca599c1267cc43861cf65ae3f5f6');
const report=JSON.parse(bytes),rawPath='public/data/soldiers-modern-index.json',raw=read(rawPath);
for(const [path,h] of Object.entries(report.source.pins)){const b=Buffer.from(fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n'));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,path);}
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data=await loadRuntime(rawPath),chase='STR_SHADOW_CHASING',dep='STR_SHADOW_CHASING_DEP',dark='STR_DARK_STAR',hyper='STR_HYPERWAVE_MYSTICISM',embrace='STR_EMBRACE_THE_POWER',gold='STR_CODEX_GOLD';
assert.deepEqual(raw.researchRules[dep].dependencies,[chase,dark]);assert.deepEqual(raw.researchRules[dep].requires,[]);assert.equal(raw.researchRules[dep].cost,0);assert(raw.researchRules[chase].unlocks.includes(dep));assert(raw.researchRules[dark].unlocks.includes(dep));
const seed={researched:new Set(report.fixture.seededIds),disabled:new Set(raw.researchRules[gold].disables),items:{[gold]:1},baseFunctions:new Set(['CPU']),activeResearch:new Set(),soldiers:[],month:30,autoZeroScenario:true,inventoryKnown:true,baseFunctionsKnown:true};
const steps=[embrace,chase,hyper].map(id=>({type:'research',id}));
const negative=verifyCampaignSequence(seed,[steps[2]],data,{includeChronology:true});assert.equal(negative.kind,'blocked');
const positive=verifyCampaignSequence(seed,steps,data,{includeChronology:true});assert(positive.trace.every(x=>x.kind==='applied'),JSON.stringify(positive.trace));
assert(positive.world.researched.has(chase)&&positive.world.researched.has(dep)&&positive.world.researched.has(hyper));assert(!positive.world.researched.has(dark));assert(!positive.world.researched.has('STR_WASTELAND_PRIESTESS_4'));assert(!positive.world.pendingFree);
const result={schema:'XPZ_B_GDX_HYPERWAVE_UNLOCK_V1',sourceReportSha256:sha(bytes),steps,negative:{kind:negative.kind,trace:negative.trace},positive:{kind:positive.kind,trace:positive.trace,chronology:positive.chronology,active:[chase,dep,hyper].filter(x=>positive.world.researched.has(x)),darkStar:false,priestess4:false,pending:null},scope:'isolated checkpoint-derived prerequisite fixture',actualGameCertified:false,fullCampaignReplayed:false};
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({kind:positive.kind,negative:negative.kind,active:result.positive.active,darkStar:false,priestess4:false}));
