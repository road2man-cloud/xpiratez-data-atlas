// followup-72: duel fixed-map regression and exact candidate replay on changed engine.
import {applyDuelProposal} from './XPZ-B-0001-duel-fixed-map-proposal.mjs';
import {applyCombinedProposal} from './XPZ-B-0001-combined-fix-proposal.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const A='20e2eef844bfe93fde567cc867d083821c22bccd';
const root=process.cwd(),git=(...args)=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),...args],{maxBuffer:100*1024*1024});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={},get=p=>{const b=git('show',A+':'+p);const h=git('rev-parse',A+':'+p).toString().trim();assert.equal(blob(b),h,p);pins[p]=h;return b;};
const artifact='XPZ-B-base-artifact-16046913545.zip',zipBytes=fs.readFileSync(artifact),zipSha=sha(zipBytes);
assert.equal(zipBytes.length,51719);assert.equal(zipSha,'92514bf8c004cd09e186cbdd98148356d9e9a67cce75d1011992fb6d3f6b3a2d');
const witness=JSON.parse(execFileSync('tar.exe',['-xOf',artifact,'dual-refresh.json'],{maxBuffer:20*1024*1024}));
const prefix=witness.routes.embrace;assert(witness.ok&&witness.embraceExtended.actions===2052&&witness.embraceExtended.research===1377&&witness.embraceExtended.month===30&&witness.embraceExtended.difficulty===1);
assert.equal(prefix.steps.length,2052);assert.equal(prefix.schema,'XPZ_VO2_FORWARD_WITNESS_V1');
const chain=[
  [
    "gdx-doctor-duel-continuation",
    "0f2113730759a32c92b8d466528d50a74a16337f09a9483d0e069c29b321ee3d",
    8
  ],
  [
    "gdx-a40-continuation",
    "5c185caa8569193580835aaf4f31f64e415b8d4c2aad75f6d7f44d6d972045e6",
    3
  ],
  [
    "gdx-offering-supply",
    "cc7f4f4616ba35acfe9025d98cbb1bc07f49ec1b175c4f16315910efdb8737b4",
    41
  ],
  [
    "gdx-lab-blueprint",
    "2d7acef97c2796831ab60ef23476eaaf052a9fbb2581175cc6a04ef0f8a97ecb",
    5
  ],
  [
    "gdx-knight-knowledge",
    "3393268185b3ed86d1c126b8f6a82f34f905d1cc6accffa536d4da7c12ee5610",
    14
  ],
  [
    "gdx-residence-princess-probe",
    "63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310",
    8
  ],
  [
    "gdx-emancipation-continuation",
    "337e037fde4464eb996178c21dbbe95449836dd265759775ecbcf7825490a831",
    8
  ],
  [
    "gdx-emancipation-supply-probe",
    "04d28cea42893843a1598b7e69417367b7a8d10afc5d9b1306625bf8efba23d7",
    14
  ],
  [
    "gdx-judicial-supply-probe",
    "8adf301f3ad09ebcf9ec7587dcd9e0820e2d7b9f5e3ea01a74f7c424040300f6",
    16
  ],
  [
    "gdx-gnome-emancipation-recovery",
    "a2025c47d2b79f7dea8924692331f537fd9edaf1977a4ccaf369c9d1f9c67768",
    11
  ],
  [
    "gdx-knight-manufacture",
    "44e919839de429cbe6638343a35935fb5e5a7dae838859e1451d44503c76e821",
    3
  ],
  [
    "gdx-knight-armor-frontier",
    "90fee0fbccfeaeca8678394f2aaebea35eb76aab622360751a67694b613b0989",
    1
  ],
  [
    "gdx-knight-electric-supply",
    "f83c1841a6618ad0430e24ac87964cafe49ae3ee395277b910a6123c1c4f85d7",
    5
  ],
  [
    "gdx-knight-laser-gauss",
    "afded2cd93efb33c315c1487d5067c1f9c9f2c2570a65df5875fe149d576b77f",
    0
  ],
  [
    "gdx-knight-gate-frontier",
    "b541c16fa65217b8135b62475d23b33d6bb43228cd90f38cce3d50a219fa74b9",
    2
  ],
  [
    "gdx-knight-jacklazy-disk",
    "40bb77dd28aafa9a78b5e07ea472e0d9b953073fe3a51da3da0f8afccd8d4478",
    6
  ],
  [
    "gdx-knight-laser-armor",
    "6e98a6d3eb74aeaf154dda5b02897a4aca2f7d9609fc3ff1c356cf44fc314094",
    7
  ],
  [
    "gdx-knight60-final",
    "80041db02f6b8df6b2aebb2fdff2580b664bafa6ea9e8437532e3480126f7dc5",
    7
  ]
];
const steps=structuredClone(prefix.steps),segments=[{file:artifact,entry:'dual-refresh.json/routes.embrace',sha256:zipSha,start:1,end:2052,count:2052}];
let expectedFinal;
for(const [name,h,n] of chain){const file='XPZ-B-0001-'+name+'-result.json',bytes=fs.readFileSync(file);assert.equal(sha(bytes),h,file);const x=JSON.parse(bytes);assert.equal(x.suffix.length,n,file);const start=steps.length+1;steps.push(...structuredClone(x.suffix));segments.push({file,sha256:h,start,end:steps.length,count:n});if(name==='gdx-knight60-final')expectedFinal={end:x.end,stocks:x.stocks};}
assert.equal(steps.length,2211);assert.equal(expectedFinal.end.actions,steps.length);assert.equal(expectedFinal.end.research,1480);
const record={...prefix,steps};const routeSha=sha(Buffer.from(JSON.stringify(record)));
const reconstruction={schema:'XPZ_B_EXACT_CANDIDATE_RECONSTRUCTION_V1',artifact,zipSha,routeSha,segments,expectedFinal,record,actualGameCertified:false};
assert(process.argv[2]&&process.argv[3]);const candidatePath=process.argv[2],resultPath=process.argv[3];
assert(!fs.existsSync(resultPath),'existing replay evidence');
const candidateBytes=Buffer.from(JSON.stringify(reconstruction,null,2)+'\n');
if(fs.existsSync(candidatePath))assert(fs.readFileSync(candidatePath).equals(candidateBytes),'existing reconstructed candidate differs');else fs.writeFileSync(candidatePath,candidateBytes,{flag:'wx'});
console.log(JSON.stringify({reconstructed:steps.length,prefix:2052,suffix:159,segments:segments.length,routeSha,candidateSha:sha(candidateBytes)}));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xpz-b-a-residence-combined-'));
const files=['package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js'];
try{
 const zip=path.join(temp,'a.zip');
 git('archive','--format=zip','--output='+zip,A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern');
 execFileSync('tar.exe',['-xf',zip,'-C',temp]);fs.unlinkSync(zip);
 const listed=git('ls-tree','-r',A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern').toString().trim().split('\n');
 for(const line of listed){const m=line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);assert(m,line);const p=path.join(temp,m[2]);let b=fs.readFileSync(p);if(blob(b)!==m[1]){b=get(m[2]);fs.writeFileSync(p,b);}assert.equal(blob(b),m[1],m[2]);pins[m[2]]=m[1];}
 const visited=new Set();
 function deps(p){if(visited.has(p))return;visited.add(p);const dst=path.join(temp,p);if(!fs.existsSync(dst)){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,get(p));}const t=fs.readFileSync(dst,'utf8');for(const m of t.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){const q=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(/\.(?:m?js)$/.test(q))deps(q);}}
 for(const p of ['public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js','public/db-runtime.js'])deps(p);
 const patchChanges=applyCombinedProposal(temp,git('cat-file','blob','ddb120b0c7def5a639116e9c085799013ae7a819'),git('cat-file','blob','09d50354f298399314a1948975908f3ba3ba3820'));
 const duelPatch=applyDuelProposal(temp);
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession,FORWARD_SCHEMA}=await imp('public/research-v2/forward/forward-core.js');
 const {bindOriginSources}=await imp('public/research-v2/forward/registered-routes.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const {mapSpecimenRoutes,boundedMapSpecimenClaimKey}=await imp('public/soldiers/modern/specimen-supply.js');
 const catalog=JSON.parse(fs.readFileSync(path.join(temp,files[3])));
 const dataFetch=[],missing=[];
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{let b=fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p);dataFetch.push(p);return new Response(b);}catch(e){missing.push(p);return new Response(null,{status:404});}};
 const baseIndex=JSON.parse(fs.readFileSync(path.join(temp,files[2])));
 const pack=JSON.parse(fs.readFileSync(path.join(temp,'public/research-v2/forward/registered-routes.json')));
 const bound=await bindOriginSources(prepareForwardData(baseIndex,catalog),catalog,pack);
 const data={...prepareForwardData(await loadRuntime(files[2]),catalog),originRows:bound.originRows};
 assert.equal(record.schema,FORWARD_SCHEMA);assert.equal(record.sourceVersion,'v.o2');assert.deepEqual(record.sourceHashes,data.meta.source.rules);
 const priorReplay=fs.readFileSync('XPZ-B-0001-combined-candidate-replay-result.json');assert.equal(sha(priorReplay),'2f91b5b4b24f0ec00bd59525787f25bcca0bb9c3d431074e9456c9416bddd1f5');
 assert.equal(sha(candidateBytes),'b6f338bb0f8713179a9f2b843a1757f9fd075dfba77d3726ead1fc50359eef65');
 const tests=[],test=(id,actual,pass)=>tests.push({id,actual,pass:!!pass});
 const mk=(d=data,month=30,gate=true)=>{const s=newForwardSession(d),w=s.current();w.month=month;w.difficulty=1;if(gate)w.researched.add('STR_GDX_010');return s;};
 const snap=s=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const denied=(id,s,step)=>{const before=snap(s),r=s.append(step);test(id,{ok:r.ok,reason:r.reason??null,unchanged:snap(s)===before},!r.ok&&snap(s)===before);};
 const claims=steps.slice(2055,2058);assert.deepEqual(claims.map(a=>a.mapLootEvidence.item),['STR_GDXCAR_ITEM','STR_LINGERIE','STR_GRAVBALL_OUTFIT']);
 for(const original of claims){
  const item=original.mapLootEvidence.item,n=original.items[item],at=m=>({...original,mapLootEvidence:{...original.mapLootEvidence,month:m}});
  for(const month of [0,30,60]){const s=mk(data,month),a=at(month),before=snap(s),r=s.append(a);test(item+'_month_'+month,{ok:r.ok,stock:s.current().items[item]??0},r.ok&&(s.current().items[item]??0)===n);if(r.ok){denied(item+'_duplicate_'+month,s,a);s.undo();test(item+'_undo_'+month,snap(s)===before,snap(s)===before);}}
  const s=mk(),r=s.append(original);assert(r.ok,r.reason);assert(s.append({type:'advanceMonth',month:31,assumeContinuity:true}).ok);denied(item+'_cross_month',s,at(31));
  test(item+'_stable_key',boundedMapSpecimenClaimKey(original.mapLootEvidence),!!boundedMapSpecimenClaimKey(original.mapLootEvidence)&&boundedMapSpecimenClaimKey(original.mapLootEvidence)===boundedMapSpecimenClaimKey(at(31).mapLootEvidence));
  denied(item+'_no_gate',mk(data,30,false),original);
  const disabled=mk();disabled.current().disabled.add('STR_GDX_010');denied(item+'_disabled_gate',disabled,original);
  const closed=mk();closed.current().researched.add('STR_LOC_GDX_DUEL_DONE');denied(item+'_closed',closed,original);
  denied(item+'_over_quantity',mk(),{...original,items:{[item]:n+1}});
  denied(item+'_wrong_month',mk(),at(29));
  denied(item+'_wrong_block',mk(),{...original,mapLootEvidence:{...original.mapLootEvidence,block:'OTHER'}});
  denied(item+'_mixed_funds',mk(),{...original,funds:1});
  denied(item+'_mixed_functions',mk(),{...original,functions:['WORKS']});
  const changed=structuredClone(data);changed.meta.source.rules.find(x=>x.file==='Piratez_Factions.rul').sha256='invalid';denied(item+'_wrong_raw_hash',mk(changed),original);
  const altered=structuredClone(data),src=altered.itemSupply[item].mapLoot.sources.find(x=>x.terrain==='GDX_DUEL'&&x.block==='DUEL_00');src.selectors[0].candidateCount=2;denied(item+'_wrong_selector',mk(altered),original);
 }
 const multi=mk(),initial=snap(multi);for(const a of claims){const r=multi.append(a);assert(r.ok,r.reason);}test('three_distinct_claims',[...(multi.current().boundedMapClaims||[])],multi.current().boundedMapClaims?.size===3);
 while(multi.actionCount())multi.undo();test('all_three_undo',snap(multi)===initial,snap(multi)===initial);
 const regression={tests,pass:tests.filter(t=>t.pass).length,fail:tests.filter(t=>!t.pass).length};
 console.log(JSON.stringify({duelRegression:{pass:regression.pass,fail:regression.fail,failed:tests.filter(t=>!t.pass)}}));
 assert.equal(regression.fail,0,'duel regression failed');
 const session=newForwardSession(data,{contextual:record.contextual===true});
 const state=()=>{const w=session.current();return {actions:session.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty??null,funds:w.funds,knight60:w.items.STR_DOCTOR_X_KNIGHT_60??0,pending:w.pendingFree??null,stock:w.items,active:[...w.researched].filter(x=>!w.disabled.has(x)).sort(),disabled:[...w.disabled].sort(),functions:[...w.baseFunctions].sort(),boundedClaims:[...(w.boundedMapClaims||[])].sort()};};
 const stateHash=()=>sha(Buffer.from(JSON.stringify(session.current(),(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v)));
 const checkpoints=[];let failure=null;
 for(let i=0;i<steps.length;i++){
  const step=steps[i];let r;const beforeHash=stateHash();
  try{r=session.append(step);}catch(e){r={ok:false,reason:String(e),exception:true};}
  if(!r.ok){failure={action:i+1,segment:segments.find(x=>x.count&&i+1>=x.start&&i+1<=x.end),step,reason:r.reason??null,exception:!!r.exception,unchanged:stateHash()===beforeHash,lastState:state(),previousSteps:steps.slice(Math.max(0,i-3),i)};break;}
  if((i+1)%250===0||segments.some(x=>x.end===i+1)){const w=state();const c={actions:w.actions,research:w.research,month:w.month,difficulty:w.difficulty,funds:w.funds,knight60:w.knight60};checkpoints.push(c);console.log(JSON.stringify({checkpoint:c}));}
 }
 const end=state();const matched=!failure&&end.actions===2211&&end.research===1480&&end.month===34&&end.difficulty===1&&end.funds===expectedFinal.end.funds&&end.knight60===1&&Object.entries(expectedFinal.stocks).every(([id,n])=>(end.stock[id]??0)===n);
 const result={schema:'XPZ_B_COMBINED_CANDIDATE_REPLAY_V1',A,pins,patchChanges,duelPatch,regression,priorReplaySha256:sha(priorReplay),artifact,zipSha,routeSha,candidateSha:sha(candidateBytes),segments,expectedFinal,checkpoints,failure,end,fullMatch:matched,scope:'actual combined engine, exact archive prefix and all original suffix actions, no state seeding or additional manual data projections; first rejected action terminates replay',missing,dataFetch,actualGameCertified:false,productionChanged:false};
 fs.writeFileSync(resultPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({fullMatch:matched,end:{actions:end.actions,research:end.research,month:end.month,difficulty:end.difficulty,knight60:end.knight60},failure:failure&&{action:failure.action,step:failure.step,reason:failure.reason,unchanged:failure.unchanged},missing,pins:Object.keys(pins).length}));if(!matched)process.exitCode=2;
}finally{fs.rmSync(temp,{recursive:true,force:true});}
