import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const [input,out]=process.argv.slice(2);
assert(input&&out);
const sha=b=>createHash('sha256').update(b).digest('hex');
const stable=v=>v instanceof Set?[...v].sort():v instanceof Map?Object.fromEntries([...v].sort(([a],[b])=>String(a).localeCompare(String(b))).map(([k,x])=>[k,stable(x)])):Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const report={schema:'XPZ_C_B35_EFFECTIVE_REPLAY_V1',candidate:'077510b0d90935656172ef85603b1b073608c59d',sourceArtifact:16080087626,actualGameCertified:false,finalAdmission:false,productionChanged:false};
try {
 const bytes=await readFile(input); report.inputJsonSha256=sha(bytes);
 const old=JSON.parse(bytes); assert(old.ok&&old.mode==='hardened'); assert.equal(old.after.actions,2146); assert.equal(old.after.research,1429); assert.equal(sha(JSON.stringify(old.projection)),old.projectionSha256);
 const root=pathToFileURL(resolve('public')+sep),page=new URL('soldiers/modern/',root),missing=[];
 globalThis.fetch=async input=>{const u=new URL(input instanceof Request?input.url:String(input),page);if(u.protocol!=='file:'||!u.pathname.startsWith(root.pathname))throw Error('Unsupported source '+u);try{return new Response(await readFile(fileURLToPath(u)),{status:200})}catch{missing.push(u.pathname.slice(root.pathname.length));return new Response(null,{status:404})}};
 const {loadRuntime}=await import('../public/db-runtime.js'),{loadOriginRows}=await import('../public/soldiers/modern/comparison-main.js'),{loadBranchSoldierResults}=await import('../public/branch-soldier-catalog.js');
 const {prepareForwardData,restoreForwardSession}=await import('../public/research-v2/forward/forward-core.js');
 const {mapSpecimenClaimKey,residenceProjectionVerified}=await import('../public/soldiers/modern/specimen-supply.js');
 const modern=await loadRuntime('../../data/soldiers-modern-index.json'),catalog=await (await fetch('../../data/soldier-source-catalog.json')).json(),archive=await loadOriginRows(modern,catalog);
 assert(modern.originRows?.length,archive.errors.join('; '));const registry=await loadBranchSoldierResults(),metadata=modern.meta.source.metadataSha256;assert.equal(metadata,registry.sourceMetadataSha256);
 const data={...prepareForwardData(modern,catalog),careerReplayPolicies:registry.populationMissingOriginCareer?.summary};
 assert(residenceProjectionVerified(data),'B35 must be admitted by real prepareForwardData, without test patch');
 assert.equal(modern.b35Residence,undefined); assert.deepEqual(data.b35Residence,old.residenceProjection.bounty);
 assert.deepEqual(data.itemSupply.STR_BOOK_OF_SORCERY.mapLoot.sources,[old.residenceProjection.map]);
 const lines=fs.readFileSync('.github/workflows/produce-soldier-chronology.yml','utf8').split('\n').map(s=>s.trimStart()),i=lines.findIndex(s=>s==="const engineHash=createHash('sha256');");assert(i>=0);
 const j=lines.findIndex((s,k)=>k>i&&s.startsWith('const acquisitionVersion=')),k=lines.findIndex((s,n)=>n>j&&s.startsWith('const stateKey='));assert(j>i&&k===j+2);
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const versionOf=d=>new AsyncFunction('createHash','readFile','metadata','data',lines.slice(i,j+1).join('\n')+'\nreturn acquisitionVersion;')(createHash,readFile,metadata,d);
 const preparedVersion=await versionOf(data);
 // Only the three previously admitted conditional duel map rows remain a witness-only overlay.
 const projected={...data,itemSupply:{...data.itemSupply}};
 assert.deepEqual(old.projection.map(x=>[x.id,x.count]),[['STR_GDXCAR_ITEM',1],['STR_LINGERIE',2],['STR_GRAVBALL_OUTFIT',1]]);
 for(const p of old.projection){
  assert.equal(p.terrain,'GDX_DUEL');assert.equal(p.block,'DUEL_00');assert.equal(p.script,'gdxDuelMission');assert.equal(p.deployment,'STR_LOC_GDX_DUEL');
  assert.deepEqual(p.before,[{month:0,weight:100}]);assert.deepEqual(p.after,[...p.before,{month:30,weight:100}]);
  const copy=structuredClone(data.itemSupply[p.id]);projected.itemSupply[p.id]=copy;
  const src=copy.mapLoot.sources.filter(x=>x.terrain===p.terrain&&x.block===p.block&&x.placement==='fixedOnBlock');assert.equal(src.length,1);assert.equal(src[0].count,p.count);
  const paths=src[0].missionPaths.filter(x=>x.script===p.script&&x.deployment===p.deployment);assert.equal(paths.length,1);
  if(JSON.stringify(paths[0].monthWeights)!==JSON.stringify(p.after)){assert.deepEqual(paths[0].monthWeights,p.before);paths[0].monthWeights=p.after;}
 }
 assert(residenceProjectionVerified(projected));
 const version=await versionOf(projected);const s=restoreForwardSession(projected,old.route),w=s.current(),route=s.exportRoute(),keys=route.steps.filter(x=>x.mapLootEvidence).map(x=>mapSpecimenClaimKey(x.mapLootEvidence));
 const identity=new Function('createHash','acquisitionVersion','session',lines.slice(j-2,j-1).join('\n')+'\n'+lines.slice(j+1,k+1).join('\n')+'\nreturn stateKey;');
 report.preparedAcquisitionVersion=preparedVersion;report.projectedAcquisitionVersion=version;report.stateKey=identity(createHash,version,s)(w);
 report.worldDigest=sha(JSON.stringify(stable(w)));report.priorWorldDigest=old.worldDigest;report.actions=s.actionCount();report.research=w.researched.size;report.month=w.month;report.difficulty=w.difficulty;report.claims=keys.length;
 assert.deepEqual(route,old.route);assert.equal(report.actions,2146);assert.equal(report.research,1429);assert.equal(w.month,34);assert.equal(w.difficulty,1);assert.equal(keys.length,24);assert.equal(new Set(keys).size,24);assert.deepEqual(w.mapClaimKeys,keys);assert.equal(w.items?.STR_BOOK_OF_SORCERY??0,0);
 for(const id of ['STR_FOWLER_SWORD','STR_DOCTOR_X_A40','STR_GDX_LAB_BLUEPRINT','STR_GNOME'])assert.equal(w.items?.[id],1);
 for(const id of [...old.after.goals,'STR_GDX_064'])assert(w.researched.has(id)&&!w.disabled.has(id),id);
 assert(!w.pendingFree);assert.deepEqual(missing,[]);assert.equal(report.worldDigest,old.worldDigest,'changed world must be reconciled, not silently accepted');
 report.ok=true;
}catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=1;console.error(report.error);}
finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}
