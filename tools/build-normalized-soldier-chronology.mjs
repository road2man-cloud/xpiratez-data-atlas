// Produce corrected full-action witnesses from the existing signed origin archive.
// Original data stays immutable; only genuinely repaired, fully replayed same-career paths are emitted.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {prepareForwardData,repairLogicalResearchRoute,replayLogicalResearchRoute} from '../public/soldiers/modern/logical-research-route.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const hashJSON=x=>hash(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const root='public/data/';
const outfile=root+'soldier-normalized-origin-routes.json';
const modern=JSON.parse(gunzipSync(fs.readFileSync(root+'soldiers-modern-index.json.gz')));
const catalog=read(root+'soldier-source-catalog.json');
let report=read(root+'soldier-origin-candidates.json');
if(report.format==='xpz-origin-report-gzip-v2'){
 if(report.compression!=='gzip'||report.encoding!=='base64')throw Error('Origin archive format');
 const bytes=gunzipSync(Buffer.from(report.payload,'base64'));
 if(bytes.length!==report.byteLength||hash(bytes)!==report.sha256)throw Error('Origin archive digest');
 report=JSON.parse(bytes);
}
if(report.kind!=='origin-provisional-witnesses'||report.sourceVersion!=='v.o2'||!same(report.sourceHashes,modern.meta.source.rules)||!Array.isArray(report.records))throw Error('Origin archive source mismatch');
const profiles=new Map(modern.profiles.map(p=>[p.id,p])),originSources=report.records.map(r=>r.sourceProof).sort((a,b)=>a.id.localeCompare(b.id,'en'));
if(new Set(report.records.map(r=>r.profileId)).size!==report.records.length||report.records.some(r=>!profiles.has(r.profileId)||r.sourceProof?.id!==r.profileId))throw Error('Origin profiles mismatch');
if(hashJSON({rules:modern.meta.source.rules,profiles:modern.profiles,soldiers:modern.soldiers,bonuses:modern.bonuses,transforms:modern.transformations,research:modern.researchRules,missionResearch:modern.missionResearchSources||{},itemIds:catalog.itemIds,originSources})!==report.sourceHash)throw Error('Origin archive fingerprint mismatch');
modern.originRows=originSources;
const data=prepareForwardData(modern,catalog);
const engineFiles=['public/soldiers/modern','public/research-v2/forward'].flatMap(dir=>fs.readdirSync(dir).filter(f=>/\.(js|mjs)$/.test(f)).sort().map(f=>path.join(dir,f))).concat('public/research-methods-v173.js');
const engineHash=hashJSON(engineFiles.map(f=>[f,hash(fs.readFileSync(f))]));
const meta={schema:'ATLAS_NORMALIZED_ORIGIN_ROUTES_V1',sourceVersion:'v.o2',sourceMetadataSha256:modern.meta.source.metadataSha256,archiveSourceHash:report.sourceHash,engineHash};
let prior=null;
if(fs.existsSync(outfile)){try{prior=read(outfile);}catch{}}
const sameArchive=prior&&prior.schema===meta.schema&&prior.sourceMetadataSha256===meta.sourceMetadataSha256&&prior.archiveSourceHash===meta.archiveSourceHash;
const routes=sameArchive?{...prior.routes}:{},attempted=sameArchive&&prior.engineHash===engineHash?{...prior.attempted}:{};
const groups=report.records.map(record=>({record,candidates:(record.candidates||[]).filter(c=>typeof c.id==='string'&&c.profileId===record.profileId&&!c.certifiedMaximum&&c.startsWithNoResearch&&c.researchSequenceComplete&&Array.isArray(c.steps)&&typeof c.resultHash==='string')}));
const ogre=x=>/OGRE|REBEL_BRUTE/i.test(x.record.profileId+' '+x.record.soldierType);
groups.sort((a,b)=>Number(ogre(b))-Number(ogre(a))||a.record.profileId.localeCompare(b.record.profileId,'en'));
const prioritized=groups.filter(ogre).flatMap(g=>g.candidates.map(c=>({g,c})));
const others=groups.filter(g=>!ogre(g));for(let i=0;i<Math.max(0,...others.map(g=>g.candidates.length));i++)for(const g of others)if(g.candidates[i])prioritized.push({g,c:g.candidates[i]});
const validKeys=new Set(prioritized.map(({g,c})=>'origin-archive:'+g.record.profileId+':'+c.id));
for(const k of Object.keys(routes))if(!validKeys.has(k))delete routes[k];
for(const k of Object.keys(attempted))if(!validKeys.has(k))delete attempted[k];
const limit=Number(process.env.NORMALIZATION_LIMIT||48),deadline=Date.now()+Number(process.env.NORMALIZATION_MILLISECONDS||600000);
if(!Number.isSafeInteger(limit)||limit<1||limit>10000)throw Error('Invalid normalization batch limit');
let processed=0;
for(const {g,c} of prioritized){
 const origin=g.record.profileId,key='origin-archive:'+origin+':'+c.id;
 if(attempted[key]?.originalHash===c.resultHash)continue;
 if(processed>=limit||Date.now()>=deadline)break;
 processed++;delete routes[key];
 const order=c.steps.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform);
 const mark=(status,reason=null)=>{attempted[key]={originalHash:c.resultHash,status,...(reason?{reason:String(reason).slice(0,300)}:{})};};
 try{
  if(hashJSON({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})!==c.resultHash||!same(order,c.transforms)){mark('source-mismatch');continue;}
  const result=repairLogicalResearchRoute(c.steps,data,{contextual:true});
  if(result.kind!=='conditional-replayed'){mark('unresolved',result.reason);continue;}
  if(!result.repairChanges?.length){mark('original-replayed');continue;}
  const actions=result.history.map(x=>x.step);
  const replay=replayLogicalResearchRoute(actions,data,{contextual:true}),p=replay.careerProjection;
  if(replay.kind!=='conditional-replayed'||p?.origin!==origin||p?.body!==c.finalSoldierType||!same(actions.filter(a=>a.type==='transform'&&a.soldier==='origin').map(a=>a.transform),order)){mark('identity-mismatch',replay.reason);continue;}
  routes[key]={originalHash:c.resultHash,origin,body:c.finalSoldierType,order,actions,repairChanges:result.repairChanges};
  mark('repaired');
 }catch(e){mark('unresolved',e.message);}
}
const counts={};for(const v of Object.values(attempted))counts[v.status]=(counts[v.status]||0)+1;
const result={...meta,summary:{candidates:prioritized.length,attempted:Object.keys(attempted).length,storedRepairs:Object.keys(routes).length,counts},attempted,routes};
fs.writeFileSync(outfile+'.tmp',JSON.stringify(result)+'\n');fs.renameSync(outfile+'.tmp',outfile);
console.log(JSON.stringify({processed,...result.summary},null,2));
