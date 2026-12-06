// Build a quarantined conditional-candidate registry, not a completion index.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
import {auditOriginCampaignContext} from '../public/soldiers/modern/origin-campaign-context.js';
import {preservesOriginalActions} from '../public/soldiers/modern/normalized-career-replay-v11.js';
import {digest} from './final-combination-production.mjs';
import {admitVerified,REQUIRED_PROOFS} from './atlas-career-completion-core.mjs';
const [dir,out]=process.argv.slice(2);assert(dir&&out);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=s=>createHash('sha256').update(s).digest('hex');
const pin={
 'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1',
 'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed',
 'public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819',
 'public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820',
 'public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',
 'public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4',
 'public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b',
 'public/soldiers/modern/normalized-career-replay-v11.js':'1872d6de17368c874954961a99b5ce4eb4868062',
 'tools/final-combination-production.mjs':'0adb4df720c1f997c2bfa144596cdbc963ec94ad',
 'tools/atlas-career-completion-core.mjs':'e5fe4ca429f784e01b7f11ec400f22e3a358ce37'
};
for(const [p,v] of Object.entries(pin)){
 const bytes=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),v,p);
}
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const sourceRow='alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0',branch='ALT4';
const source=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(source.slice(source.indexOf(marker)+marker.length).trim().replace(/;$/,''))[sourceRow];
assert.equal(row.actions.length,2110);
const base=new Set(row.extensionReplay.incrementalCheckpoint.state.researched);
assert.equal(base.size,1416);
const added=['STR_ADVANCED_MEDICINE_PREQ','STR_GDX_005','STR_GDX_007','STR_LOC_GDX_PRISON_DONE','STR_OFFERING_TO_PURPLE_BLOOM','STR_PINUP_128','STR_TEC_036','STR_TEC_051','STR_WASTELAND_SORCERESS'];
const expected=[...new Set([...base,...added])].sort();assert.equal(expected.length,1425);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const matrix=read(dir+'/summary.json');
assert.equal(matrix.allPassed,true);assert.equal(matrix.actualGameCertified,false);assert.equal(matrix.productionChanged,false);
assert.deepEqual(matrix.reports.map(r=>r.difficulty),[1,2,3,4]);
const report={schema:'XPZ_ALT4_CONDITIONAL_CANDIDATES_V1',sourceRow,sourceVersion:'v.o2',sourceArtifact:16002053942,sourceArtifactSha256:'7122e0161adba3529c51c78402e7a02d78ff569eff6c71f6589cb65fa1a486c4',pin,actualGameCertified:false,finalAdmission:false,productionChanged:false,records:[],negativeTests:[]};
function validateEnvelope(r,d){
 assert.equal(r.difficulty,d);assert.equal(r.ok,true);assert.equal(r.phase,'complete');
 assert.equal(r.actualGameCertified,false);assert.equal(r.productionChanged,false);
 assert.equal(r.sourceRepairArtifact,16001128430);
 assert.equal(r.sourceBBlob,'6514e3a31da29938556310bc9bb2389057884212');
 assert.equal(r.result.actions,2163);assert.equal(r.result.research,1425);assert.equal(r.result.month,44);
 assert.deepEqual(r.result.lostResearch,[]);assert.deepEqual(r.result.gainedResearch,added);
 assert.equal(r.duplicateRejected,14);assert.equal(r.receiptMappings.length,14);
 assert.equal(r.route.schema,'XPZ_VO2_FORWARD_WITNESS_V1');assert.equal(r.route.sourceVersion,'v.o2');
 assert.equal(r.route.contextual,true);assert.equal(r.route.actualGameCertified,false);
 assert.deepEqual(r.route.sourceHashes,raw.meta.source.rules);
 assert.equal(r.route.steps.length,2163);
 assert.deepEqual(r.route.steps[0],{type:'campaignContext',difficulty:d,assumption:true});
 assert.equal(r.route.steps.filter(s=>s.type==='campaignContext').length,1);
 const {route,...rest}=r;assert.deepEqual(rest,matrix.reports[d-1]);
}
function reject(label,fn){assert.throws(fn,label);report.negativeTests.push(label);}
for(const d of [1,2,3,4]){
 const r=read(dir+'/difficulty-'+d+'.json');validateEnvelope(r,d);
 const route=r.route,steps=route.steps;
 const actionHash=sha(JSON.stringify(steps)); // population key(actions) contract
 const groupKey=digest([row.origin,branch,actionHash]),workKey=digest([groupKey,d]);
 const ctx=auditOriginCampaignContext(steps,data);
 assert.equal(ctx.kind,'compatible');assert.deepEqual(ctx.allowedDifficulties,[d]);
 const recruits=steps.filter(s=>s.type==='recruit'&&s.soldier==='origin');
 assert.equal(recruits.length,1);assert.equal(recruits[0].profile,row.origin);
 const order=steps.filter(s=>s.type==='transform'&&s.soldier==='origin').map(s=>s.transform);
 assert.deepEqual(order,row.order);
 // Prior matrix checked totals and receipts. This independent read-only
 // projection checks active (not merely discovered) final goals and body.
 const session=restoreForwardSession(data,route),w=session.current();
 assert.equal(w.difficulty,d);assert.equal(w.month,44);assert(!w.pendingFree);
 assert.deepEqual([...w.researched].sort(),expected);
 const members=w.soldiers.filter(s=>s.id==='origin');assert.equal(members.length,1);
 const member=members[0];assert.equal(member.state.soldierType,row.body);
 const goalStatus=Object.fromEntries(goals.map(id=>[id,!w.researched.has(id)?'undiscovered':w.disabled.has(id)?'disabled':'active']));
 const unmet=goals.filter(id=>goalStatus[id]!=='active');
 assert.equal(preservesOriginalActions(row.actions,{kind:'repaired',actions:steps,repairChanges:[{kind:'difficulty-variant'}]},data.researchRules),false);
 // Never synthesize a completionProof. The real gate must reject absent
 // evidence regardless of successful conditional replay.
 assert.equal(admitVerified({row:{origin:row.origin,branch,hash:actionHash},raw:{},db:{},classification:{traceHashVerified:true}}),null);
 report.records.push({difficulty:d,origin:row.origin,branch,body:member.state.soldierType,order,actionHash,groupKey,workKey,
  actions:steps.length,research:w.researched.size,month:w.month,goalStatus,unmet,assumptions:steps.filter(s=>s.assumption===true||s.assumeOutcome===true||s.assumeDelivery===true).length,
  rank:member.state.rank,currentStats:member.state.currentStats,traitCounts:Object.fromEntries(member.state.bonusCounts||[]),
  originalRepairAccepted:false,requiredFinalProofs:REQUIRED_PROOFS,actualGameCertified:false,finalAdmission:false,route});
 if(d===1){
  reject('wrong difficulty identity',()=>validateEnvelope(r,2));
  const bad=structuredClone(r);bad.route.sourceHashes={};reject('source identity mismatch',()=>validateEnvelope(bad,1));
  const fake=structuredClone(r);fake.route.steps.push({type:'research',id:'STR_DOCTOR_X_KNIGHT_60'});reject('extra fabricated step',()=>validateEnvelope(fake,1));
  const context=structuredClone(r);context.route.steps[0].difficulty=4;reject('changed campaign context',()=>validateEnvelope(context,1));
  const certified=structuredClone(r);certified.actualGameCertified=true;reject('self-declared certification',()=>validateEnvelope(certified,1));
 }
 console.log('CANDIDATE '+JSON.stringify({difficulty:d,workKey,actionHash,goalStatus,unmet,body:member.state.soldierType,order,finalAdmission:false}));
}
assert.equal(new Set(report.records.map(r=>r.actionHash)).size,4);
assert.equal(new Set(report.records.map(r=>r.workKey)).size,4);
assert.deepEqual(missing,[]);
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('REGISTRY '+JSON.stringify({records:report.records.length,negativeTests:report.negativeTests,finalAdmission:false,productionChanged:false}));
