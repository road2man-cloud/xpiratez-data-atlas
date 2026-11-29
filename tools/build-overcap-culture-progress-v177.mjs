import fs from 'node:fs';
import assert from 'node:assert/strict';
import {read,sha,rp,receipt} from './atlas-overcap-forward-library-checkpoint-v1.mjs';
import {restoreV176} from './build-overcap-hybrid-culture-wave-v1.mjs';
import {createNewspaperWitness} from './atlas-overcap-forward-newspaper-v1.mjs';
import {monthly,lab,settle} from './atlas-overcap-forward-ranked-checkpoint-v1.mjs';
const prior='tools/data/overcap-hybrid-culture-wave-v1-91be5dffc5d4f62e6721.json.gz',source='tools/data/overcap-hybrid-culture-completion-v1-1c6aa48b919d419ee1b3.json.gz',input='public/data/soldier-forward-trait-progress-v176.json',output='public/data/soldier-forward-trait-progress-v177.json';
const d=read(input),r=read(source),bulk=read('tools/data/overcap-forward-bulk-normalization-v3-f332fe05e2e4b74e9eff.json.gz');
assert.equal(r.priorSha256,sha(fs.readFileSync(prior)));assert.equal(r.proofSha256,sha(JSON.stringify(r.proof)));assert.equal(r.branch,'culture');assert.equal(r.errors.length,0);assert.equal(r.finalAdmission,false);
let s=restoreV176(prior,'culture');const ad=createNewspaperWitness(r.proof,rp);
for(const a of r.actions)s=a.type==='sourceMonthlyBoundary'?monthly.advance(s,a):a.type.startsWith('sourceNewspaper')?ad.apply(s,a):rp.research(s,a);
assert.equal(receipt(s).stateHash,r.continuation.stateHash);
const b=d.branches.find(x=>x.id==='culture'),active=k=>s.world.researched.has(k)&&!s.world.disabled.has(k);assert.equal(b.stateHash,r.seed.stateHash);
Object.assign(b,{month:s.world.month,stateHash:r.continuation.stateHash,actionCount:s.actions.length});
Object.assign(b.checkpoint,{version:177,newActions:r.actions.length,newResearch:r.continuation.activeResearch.filter(k=>!r.seed.activeResearch.includes(k)).length,museumDone:8,cultureDone:10,cultureStock:s.world.items.STR_PORN,cultureApplications:r.summary.cultureApplications,linkedGoals:r.summary.linkedGoals,newspaper:true});
for(const g of d.groups){const row=g.branches.find(x=>x.id==='culture');row.missing=g.required.filter(k=>!active(k));row.disabled=row.missing.filter(k=>s.world.disabled.has(k));}
for(const a of d.acquisitions){const q=bulk.acquisitions.find(x=>x.id===a.id);assert(q);a.branches.find(x=>x.id==='culture').missing=rp.missing(s,q.requirements);}
const keys=d.culturePartialRoutes[0].statKeys;
const map=new Map(d.culturePartialRoutes.map(x=>[x.id,x]));
for(const x of r.routes.filter(x=>x.cultureApplied)){assert(!map.has(x.id));map.set(x.id,{id:x.id,body:x.actual.body,traits:x.actual.traits,statKeys:keys,effective:x.actual.effective,applied:x.applied.map(a=>a.transform),finalAdmission:false});}
d.culturePartialRoutes=[...map.values()];
const links=new Map(r.links.map(x=>[x.goal,x.partialRoute]));
for(const g of d.goals){if(links.has(g.id)){g.previousCulturePartialRoute=g.culturePartialRoute||null;g.culturePartialRoute=links.get(g.id);}}
d.cultureCompletionSource=source;d.cultureCompletionSourceSha256=sha(fs.readFileSync(source));d.previousProducer=d.producer;d.producer=source;d.producerSha256=d.cultureCompletionSourceSha256;
assert.equal(d.goals.length,184);assert.equal(d.groups.length,148);assert.equal(d.finalAdmission,0);
fs.writeFileSync(output,JSON.stringify(d)+'\n');console.log(JSON.stringify({output,goals:d.goals.length,groups:d.groups.length,cultureRoutes:d.culturePartialRoutes.length,linkedGoals:links.size}));
