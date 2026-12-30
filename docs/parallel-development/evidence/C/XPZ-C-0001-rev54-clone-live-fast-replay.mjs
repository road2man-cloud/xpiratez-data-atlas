import vm from 'node:vm';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const ref=process.argv[2]||'514454b3c40e9d0a00a3bc9a0aa5ba22ccd7c6c1';
const git=p=>execFileSync('git',['show',ref+':'+p],{maxBuffer:192*1024*1024,timeout:25000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
const json=p=>JSON.parse(git(p).toString());
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const mods=new Map();
function mod(p){
 if(!mods.has(p))mods.set(p,new vm.SourceTextModule(git(p).toString(),{identifier:p,initializeImportMeta(m){m.url='file:///'+p;}}));
 return mods.get(p);
}
async function load(p){const m=mod(p);if(m.status==='unlinked')await m.link((specifier,referrer)=>mod(path.posix.normalize(path.posix.join(path.posix.dirname(referrer.identifier),specifier.split('?')[0]))));if(m.status==='linked')await m.evaluate();return m.namespace;}
const {prepareForwardData,replayLogicalResearchRoute,repairLogicalResearchRoute}=await load('public/soldiers/modern/logical-research-route.js');
const {acceptsCareerRepair}=await load('public/soldiers/modern/normalized-career-replay-v11.js');
const modern=json('public/data/soldiers-modern-index.json'),catalog=json('public/data/soldier-source-catalog.json');
let report=json('public/data/soldier-origin-candidates.json');if(report.payload)report=JSON.parse(gunzipSync(Buffer.from(report.payload,'base64')));
modern.originRows=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
const rec=report.records.find(r=>r.profileId==='manufacture:STR_THEBAN_ASSAULT_CLONE'),c=rec.candidates.find(c=>c.id==='bd5c9804440d1e3960e2'),data=prepareForwardData(modern,catalog),row={origin:rec.profileId,body:c.finalSoldierType,order:c.transforms};
if(sha({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})!==c.resultHash)throw Error('source hash mismatch');
const summary=r=>({kind:r.kind,actions:r.history?.length,failedAt:r.failedAt,reason:r.reason,repairReason:r.repairReason,repairs:r.repairChanges,admitted:acceptsCareerRepair(r,row,c.steps,data.researchRules),projection:r.careerProjection?{origin:r.careerProjection.origin,body:r.careerProjection.body,current:r.careerProjection.current,cap:r.careerProjection.cap}:null});
const start=performance.now(),direct=replayLogicalResearchRoute(c.steps,data,{contextual:true});console.log(JSON.stringify({ref,candidate:c.id,sourceHash:c.resultHash,originalActions:c.steps.length,direct:summary(direct),failedAction:c.steps[direct.failedAt-1],ms:Math.round(performance.now()-start)}));
if(process.argv.includes('--repair')&&!acceptsCareerRepair(direct,row,c.steps,data.researchRules)){const r=repairLogicalResearchRoute(c.steps,data,{contextual:true,acceptRepair:r=>acceptsCareerRepair(r,row,c.steps,data.researchRules)});console.log(JSON.stringify({repair:summary(r),ms:Math.round(performance.now()-start)}));}
