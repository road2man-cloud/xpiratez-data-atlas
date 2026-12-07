// A integration gate: actual latest main input blobs, exact producer identity, live session replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [oldDirect,oldSeed,pupil,out]=process.argv.slice(2);assert(oldDirect&&oldSeed&&pupil&&out);
const direct='public/data/soldier-career-normalized-v1-direct.js',seed='public/soldiers/modern/precomputed-research-seeds-v10.js',workflow='.github/workflows/produce-soldier-chronology.yml';
const pins={ [direct]:'2140a395e8ddfae6d430045b84b185a51a78cc22',[seed]:'ea427199777c68d207c7ae6fe3e471c39cfb94ab',[oldDirect]:'a2b534fcefcae84626c7fd4eda1c73944af75ff1',[oldSeed]:'6247b26fd7a3f15b8c58d28df415bed588f65b1b',[workflow]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7'};
const blob=p=>{const b=fs.readFileSync(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const serialize=(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v;
const report={schema:'XPZ_A_LATEST_INPUT_INTEGRATION_V1',base:'1c81ceba9ffa68d7b9817526420e62490188fd66',main:'d3483003c76219cd04467642ae5c112b07a0af6a',checks:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const directRows=p=>{const s=fs.readFileSync(p,'utf8'),m='export const directCareerRows = ';assert(s.includes(m));return JSON.parse(s.slice(s.indexOf(m)+m.length).trim().replace(/;$/,''))};
const seedData=p=>{const s=fs.readFileSync(p,'utf8');return JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))};
try{
 check('exact overlay and original input blob identities',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p)});
 const old=directRows(oldDirect),latest=directRows(direct);
 assert.deepEqual(Object.keys(old),Object.keys(latest));const id=Object.keys(latest)[0];assert(id.startsWith('alternating:ALT4:'));assert.equal(Object.keys(latest).length,1);
 const row=latest[id],before=old[id],cp=row.extensionReplay.incrementalCheckpoint;
 const attempts=row.extensionReplay.cloudAttempts,prior=before.extensionReplay.cloudAttempts;
 const count=x=>Object.values(x.targets).reduce((s,t)=>s+Number(t.tries||0),0);
 check('canonical actions and checkpoint unchanged; historic attempts preserved',()=>{assert.equal(row.actions.length,2110);assert.deepEqual(before.actions,row.actions);assert.deepEqual(before.extensionReplay.incrementalCheckpoint,cp);assert.equal(cp.state.researched.length,1416);assert.equal(Object.keys(attempts.targets).length,935);assert.equal(count(prior),11575);assert.equal(count(attempts),11874);assert.equal(attempts.pendingCascadeTasks.length,30);assert.deepEqual(cp.chronologicalHistory.map(x=>x.step),row.actions)});
 report.attempts={old:count(prior),latest:count(attempts),delta:count(attempts)-count(prior),targets:Object.keys(attempts.targets).length,pendingCascade:attempts.pendingCascadeTasks.length};
 const priorSeed=seedData(oldSeed),latestSeed=seedData(seed);
 check('463 seed paths and prefix index unchanged',()=>{assert.equal(Object.keys(latestSeed.rows).length,463);assert.deepEqual(priorSeed.rows,latestSeed.rows);assert.deepEqual(priorSeed.prefixIndex,latestSeed.prefixIndex)});
 // Use the producer's actual loading and identity code, not a second simulator.
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root);
 const missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js');
 const {loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js');
 const {loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,newForwardSession,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {directCareerMetadata}=await import('../public/data/soldier-career-normalized-v1-direct.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json');
 const catalog=await (await fetch('../../data/soldier-source-catalog.json')).json();
 const archive=await loadOriginRows(modern,catalog);
 if(!modern.originRows?.length)throw Error('Origin archive not connected: '+archive.errors.join('; '));
 const registry=await loadBranchSoldierResults();
 const metadata=modern.meta.source.metadataSha256;
 assert.equal(metadata,directCareerMetadata);assert.equal(metadata,registry.sourceMetadataSha256);assert.equal(metadata,cp.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(workflow,'utf8').split('\n').map(s=>s.trimStart());
 const i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));
 assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const hashCode=lines.slice(i,i+4).join('\n');
 const calculate=new AsyncFunction('createHash','readFile','metadata',hashCode+'\nreturn acquisitionVersion;');
 const acquisitionVersion=await calculate(createHash,readFile,metadata);
 const previousGuardVersion=await calculate(createHash,p=>readFile(p===seed?oldSeed:p),metadata);
 assert.notEqual(acquisitionVersion,previousGuardVersion);
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const summary=s=>{const w=s.current();return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty??null,pendingFree:!!w.pendingFree}};
 const key=(s,v=acquisitionVersion)=>identity(createHash,v,s)(s.current());
 const session=newForwardSession(data,{contextual:true});
 for(const [n,step] of row.actions.entries()){const r=session.append(step);assert.equal(r.ok,true,'canonical '+(n+1)+': '+r.reason)}
 report.canonical={...summary(session),stateKey:key(session),previousVersionKeyOnSameWorld:key(session,previousGuardVersion)};
 report.acquisitionVersion=acquisitionVersion;report.previousGuardVersion=previousGuardVersion;report.metadata=metadata;
 check('canonical 2110-action live replay matches checkpoint research and history',()=>{assert.equal(session.actionCount(),2110);assert.equal(session.current().researched.size,1416);assert.deepEqual([...session.current().researched].sort(),[...cp.state.researched].sort());assert.deepEqual(session.exportRoute().steps,row.actions);assert(!session.current().pendingFree);assert.notEqual(report.canonical.stateKey,report.canonical.previousVersionKeyOnSameWorld)});
 // A serialized checkpoint is not itself a live signature. Record differences
 // rather than altering historical entries to make the new state match.
 const actual=JSON.parse(JSON.stringify(session.current(),serialize));
 const fieldDiff=[...new Set([...Object.keys(actual),...Object.keys(cp.state)])].filter(k=>!eq(actual[k],cp.state[k]));
 report.canonical.serializedWorldDiffFields=fieldDiff;
 check('canonical material state and disabled research match checkpoint',()=>{for(const f of ['items','otherItems','month','funds','generatedEvents','disabled','baseFunctions','facilities','soldiers'])assert.deepEqual(actual[f],cp.state[f],f)});
 const recordValues=Object.values(attempts.targets);
 report.attempts.historicalSignaturesMatchingNewLiveKey=recordValues.filter(t=>t.stateSignature===report.canonical.stateKey).length;
 report.attempts.historicalSignatureCount=new Set(recordValues.map(t=>t.stateSignature).filter(Boolean)).size;
 check('old attempt signatures are retained, never relabeled as current state',()=>{assert.equal(report.attempts.historicalSignaturesMatchingNewLiveKey,0);assert.equal(blob(direct),pins[direct]);assert.equal(count(attempts),11874)});
 const priorPupil=JSON.parse(fs.readFileSync(pupil,'utf8'));assert.equal(priorPupil.ok,true);assert.equal(priorPupil.fullReplay,true);assert.equal(priorPupil.actualGameCertified,false);
 const s=restoreForwardSession(data,priorPupil.route);
 report.candidate={...summary(s),stateKey:key(s),previousVersionKeyOnSameWorld:key(s,previousGuardVersion)};
 check('guarded 2134-action candidate preserved with refreshed inputs',()=>{assert.deepEqual(summary(s),{actions:2134,research:1427,month:30,difficulty:1,pendingFree:false});assert.deepEqual(s.exportRoute(),priorPupil.route);assert.notEqual(report.candidate.stateKey,report.canonical.stateKey);assert.notEqual(report.candidate.stateKey,report.candidate.previousVersionKeyOnSameWorld)});
 check('live state identity is reversible and stable',()=>{const last=s.exportRoute().steps.at(-1),hash=key(s);s.undo();assert.notEqual(key(s),hash);const r=s.append(last);assert.equal(r.ok,true,r.reason);assert.equal(key(s),hash);assert.deepEqual(s.exportRoute(),priorPupil.route)});
 report.missingFetchPaths=missing;
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify(report))}
