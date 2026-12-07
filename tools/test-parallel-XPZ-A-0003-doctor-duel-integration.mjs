// A integration of B's exact saved duel witness, not a second acquisition search.
// The 3 fixed-map month projections are explicitly scoped to this witness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [input,bInput,out]=process.argv.slice(2);assert(input&&bInput&&out);
const wf='.github/workflows/produce-soldier-chronology.yml';
const pins={'public/data/soldier-career-normalized-v1-direct.js':'6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c','public/soldiers/modern/precomputed-research-seeds-v10.js':'d3e0e001e9ea2ead5fe92a8847875b93d8b9146d','public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed','public/research-v2/forward/forward-core.js':'229444f907104e9767b6c16a2f77a59d1f44e639','public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7','public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820',[wf]:'f55199fb6fa50b7fcb317aa95cd28ad61bd91b83',[bInput]:'65da46520fac6b185a89e586da4bb4e61f895bc2'};
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=p=>{const b=fs.readFileSync(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const report={schema:'XPZ_A_DOCTOR_DUEL_INTEGRATION_V1',base:'c0f433e889c6a43b20fdec8778f693be778dee47',b:'b38c39ab49035ae66623efa5f5e01a849de9d205',sourceArtifact:16050233134,checks:[],projection:[],attempts:[],actualGameCertified:false,productionChanged:false,finalAdmission:false};
const check=(label,fn)=>{fn();report.checks.push(label);console.log('PASS '+label)};
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id),stock=(w,id)=>Number(w.items?.[id]??0);
const goals=['STR_CYDONIA_OR_BUST','STR_BASIC_INTERCEPTOR','STR_MARS_CAPSULE','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'];
const doc='STR_DOCTOR_X',done='STR_LOC_GDX_DUEL_DONE',duel='STR_LOC_GDX_DUEL',script='gdxDuelMission';
const fixed=[['STR_GDXCAR_ITEM',1],['STR_LINGERIE',2],['STR_GRAVBALL_OUTFIT',1]];
const expected=[[doc,1],['STR_OCCULAR',1],['STR_ACADEMY_CORPSE',1],...fixed];
const serialized=w=>JSON.stringify(w,(_k,v)=>v instanceof Set?[...v]:v instanceof Map?Object.fromEntries(v):v);
try{
 check('exact A inputs and immutable B report',()=>{for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);assert.equal(sha(fs.readFileSync(bInput)),'0f2113730759a32c92b8d466528d50a74a16337f09a9483d0e069c29b321ee3d')});
 const old=read(input),br=read(bInput);
 assert(old.ok&&!old.actualGameCertified&&!old.productionChanged);
 assert.equal(old.month30.actions,2054);assert.equal(old.month30.research,1377);assert.equal(old.month30.month,30);assert.equal(br.end.actions,2052);assert.equal(br.end.research,1374);
 assert.equal(br.actualGameCertified,false);assert.equal(br.productionChanged,false);assert.equal(br.finalAdmission,false);assert.deepEqual(br.lost,[]);
 const rawPins={'Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b','Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Globals.rul':'edb8bcb32e37592bade81150e2cc7b42f3ec8b85b9a892cc015698a5168f2104'};
 check('B pinned raw excerpts and exact eight-action suffix',()=>{
  assert.deepEqual(br.source.rawPins,rawPins);assert.equal(br.source.ruleSha256,'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
  assert.match(br.raw.rawScript,/missionWeights:\s*0:\s*STR_LOC_GDX_DUEL: 100\s*regionWeights:\s*0:\s*REGION_LOC_GDX_DUEL: 100\s*researchTriggers:\s*STR_GDX_010: true\s*STR_LOC_GDX_DUEL_DONE: false/);
  assert.match(br.raw.rawScript,/executionOdds: 70\s*maxRuns: 3\s*avoidRepeats: 3/);assert(!/firstMonth:|lastMonth:|minDifficulty:|maxDifficulty:/.test(br.raw.rawScript));
  assert.match(br.raw.terrain,/mapBlocks:\s*- name: DUEL_00\s*width: 40\s*length: 40/);assert.match(br.raw.mapScript,/commands:\s*- type: addBlock\s*groups: 0\s*size: 4/);
  assert.equal(br.suffix.length,8);
  for(const [i,[id,count]] of expected.entries()){const step=br.suffix[i];assert.equal(step.type,'externalInputs');assert.deepEqual(step.items,{[id]:count});assert.deepEqual(step.functions,[]);assert.equal(step.funds,0);assert.equal(step.assumption,true);assert.equal(step.mapLootEvidence.item,id);assert.equal(step.mapLootEvidence.script,script);assert.equal(step.mapLootEvidence.deployment,duel);assert.equal(step.mapLootEvidence.mission,duel);assert.equal(step.mapLootEvidence.month,30);}
  assert.deepEqual(br.suffix[6],{type:'missionResearch',deployment:duel,script,research:done,assumeOutcome:true});assert.deepEqual(br.suffix[7],{type:'research',id:doc});
  assert.deepEqual(br.added,[doc,'STR_GDX_011',done]);
 });
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {mapSpecimenClaimKey}=await import('../public/soldiers/modern/specimen-supply.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 const lines=fs.readFileSync(wf,'utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 assert(lines[i+3].startsWith('const acquisitionVersion='));assert(lines[i+4].startsWith('const stable='));assert(lines[i+5].startsWith('const receiptState='));assert(lines[i+6].startsWith('const stateKey='));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const acquisitionVersion=await new AsyncFunction('createHash','readFile','metadata',lines.slice(i,i+4).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata);assert.equal(acquisitionVersion,old.acquisitionVersion);
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(i+4,i+7).join('\n')+'\nreturn stateKey;');
 const key=s=>identity(createHash,acquisitionVersion,s)(s.current());
 const summary=s=>{const w=s.current(),keys=s.exportRoute().steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));assert.equal(keys.length,new Set(keys).size);return {actions:s.actionCount(),research:w.researched.size,month:w.month,difficulty:w.difficulty,pendingFree:!!w.pendingFree,baseFormulaStateKey:key(s),mapClaims:keys.length,distinctClaims:new Set(keys).size,goals:goals.filter(id=>active(w,id)),gnomeStock:stock(w,'STR_GNOME')}};
 const prefix=old.routes.month30,baseline=restoreForwardSession(data,prefix);
 report.before=summary(baseline);report.baseAcquisitionVersion=acquisitionVersion;
 const prior=baseline.current(),priorResearch=[...prior.researched],priorActive=priorResearch.filter(id=>active(prior,id));
 check('newest month30 prefix and exact live identity',()=>{assert.equal(key(baseline),old.month30.stateKey);assert.equal(baseline.actionCount(),2054);assert.equal(prior.researched.size,1377);assert.equal(stock(prior,'STR_GNOME'),1);assert(active(prior,'STR_GDX_010')&&active(prior,'STR_EMBRACE_THE_POWER'));assert(!active(prior,done)&&!active(prior,doc));assert.deepEqual(baseline.exportRoute(),prefix)});
 // Isolate the only required source correction and show unmodified runtime
 // cannot admit the same fixed-map step at the witness month.
 const unprojected=restoreForwardSession(data,prefix);
 for(const st of br.suffix.slice(0,3)){const r=unprojected.append(st);assert.equal(r.ok,true,r.reason)}
 const beforeBad=unprojected.current(),bad=unprojected.append(br.suffix[3]);
 check('unmodified data rejects missing month projection without mutation',()=>{assert.equal(bad.ok,false);assert.equal(unprojected.current(),beforeBad);assert.equal(unprojected.actionCount(),2057)});
 report.unprojectedFailure={step:br.suffix[3],reason:bad.reason};
 const projected={...data,itemSupply:{...data.itemSupply}};
 for(const [id,count] of fixed){
  const original=data.itemSupply[id],copy=structuredClone(original);projected.itemSupply[id]=copy;
  const matching=copy.mapLoot.sources.filter(x=>x.terrain==='GDX_DUEL'&&x.block==='DUEL_00'&&x.placement==='fixedOnBlock');assert.equal(matching.length,1,id);
  const source=matching[0];assert.equal(source.count,count);assert.equal(source.blockSelection,'soleCandidateForAddBlock');
  const paths=source.missionPaths.filter(x=>x.script===script&&x.deployment===duel);assert.equal(paths.length,1,id);const p=paths[0];
  assert.deepEqual(p.monthWeights,[{month:0,weight:100}]);assert.deepEqual(p.researchPositive,['STR_GDX_010']);assert.deepEqual(p.researchNegative,[done]);assert.equal(p.firstMonth,0);assert.equal(p.lastMonth,null);assert.equal(p.executionOdds,70);
  const rx=new RegExp('          '+id+':\\n((?:            - \\[.*?\\]\\n?)+)');assert.equal((br.raw.terrain.match(rx)?.[1].match(/\n?\s*- \[/g)||[]).length,count,id);
  const before=structuredClone(p.monthWeights);p.monthWeights=[...before,{month:30,weight:100}];
  const expectedProjection=br.projections.find(x=>x.id===id);assert.deepEqual(expectedProjection,{id,count,terrain:'GDX_DUEL',block:'DUEL_00',script,month:30,monthWeights:p.monthWeights});
  report.projection.push({id,count,terrain:'GDX_DUEL',block:'DUEL_00',script,deployment:duel,before,after:p.monthWeights});
  assert.deepEqual(original.mapLoot.sources.find(x=>x.terrain==='GDX_DUEL'&&x.block==='DUEL_00'&&x.placement==='fixedOnBlock').missionPaths.find(x=>x.script===script&&x.deployment===duel).monthWeights,before);
 }
 report.projectionSha256=sha(JSON.stringify(report.projection));report.projectedWitnessVersion=sha(JSON.stringify([acquisitionVersion,report.projectionSha256]));
 const s=restoreForwardSession(projected,prefix);assert.deepEqual(s.current(),prior);assert.equal(key(s),key(baseline));
 for(const [i,step] of br.suffix.entries()){
  const w=s.current(),n=s.actionCount(),r=s.append(step);assert.equal(r.ok,true,'suffix '+i+': '+r.reason);assert.equal(s.actionCount(),n+1);
  if(i<6){const [id,count]=expected[i];assert.equal(stock(s.current(),id)-stock(w,id),count,id)}
  report.attempts.push({i,step,ok:true,added:[...s.current().researched].filter(id=>!w.researched.has(id)).sort()});
 }
 report.after=summary(s);report.after.projectedWitnessStateKey=sha(JSON.stringify([report.projectedWitnessVersion,key(s)]));
 report.added=priorResearch.length?[...s.current().researched].filter(id=>!prior.researched.has(id)).sort():[];
 report.lost=priorResearch.filter(id=>!s.current().researched.has(id));report.lostActive=priorActive.filter(id=>!active(s.current(),id));
 report.stockDeltas=expected.map(([id])=>({id,before:stock(prior,id),after:stock(s.current(),id)}));
 check('all B actions accepted, no loss of earlier recovery or branch',()=>{assert.equal(s.actionCount(),2062);assert.equal(s.current().researched.size,1380);assert.deepEqual(report.added,br.added);assert.deepEqual(report.lost,[]);assert.deepEqual(report.lostActive,[]);assert.deepEqual(s.current().disabled,prior.disabled);assert.equal(stock(s.current(),'STR_GNOME'),1);assert.equal(stock(s.current(),doc),0);assert(active(s.current(),doc)&&active(s.current(),'STR_GDX_011')&&active(s.current(),done));assert.equal(report.after.mapClaims,23);assert.equal(s.current().month,30);assert.equal(s.current().difficulty,1);assert(!s.current().pendingFree);assert.deepEqual(s.exportRoute().steps.slice(0,2054),prefix.steps);assert.deepEqual(s.exportRoute().steps.slice(2054),br.suffix)});
 // In this integrated candidate, rejecting repeated recovery is still needed.
 const before=s.current(),beforeKey=key(s),route=s.exportRoute();
 for(const step of br.suffix.slice(0,6)){const r=s.append(step);assert(!r.ok);assert.equal(s.current(),before)}
 check('integrated receipt duplicates rejected without changing state',()=>{assert.equal(key(s),beforeKey);assert.deepEqual(s.exportRoute(),route)});
 const endings=['STR_GDX_012','STR_GDX_013','STR_GDX_014','STR_GDX_015','STR_GDX_016','STR_GDX_017','STR_GDX_018'];
 report.endingAudit=endings.map(id=>{const r=projected.researchRules[id];return {id,active:active(s.current(),id),disabled:s.current().disabled.has(id),missing:[...(r?.dependencies??[]),...(r?.requires??[])].filter(x=>!active(s.current(),x)),disables:r?.disables??[]}});
 assert(report.endingAudit.every(x=>!x.active));assert(report.endingAudit.find(x=>x.id==='STR_GDX_012').disables.includes('STR_GDX_013'));assert(report.endingAudit.find(x=>x.id==='STR_GDX_016').disables.includes('STR_GDX_013'));
 report.route=route;const replay=restoreForwardSession(projected,route);
 check('full projected route replay with explicit witness identity',()=>{assert.deepEqual(replay.current(),s.current());assert.equal(key(replay),report.after.baseFormulaStateKey);assert.equal(sha(JSON.stringify([report.projectedWitnessVersion,key(replay)])),report.after.projectedWitnessStateKey);assert.deepEqual(replay.exportRoute(),route);assert.deepEqual(baseline.exportRoute(),prefix);assert.deepEqual(missing,[])});
 report.limitations=['Three in-memory month projections are not production index changes. Base producer stateKey is recorded as base-formula only; the separate projected witness version and key include the overlay hash. Restore requires the exact overlay.','Raw file hashes independently checked on Windows by A; CI verifies B report bytes and raw excerpts, not the complete original files.','Actual mission generation, equipment eligibility, live capture, containment, recovery and full game inventory parity remain conditional, not actual gameplay. No exclusive ending chosen.'];
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});const {route,attempts,...compact}=report;console.log('RESULT '+JSON.stringify({...compact,acceptedActions:attempts.length}))}
