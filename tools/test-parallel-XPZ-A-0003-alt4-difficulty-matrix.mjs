// Independently replay the verified repaired ALT4 route at each difficulty,
// then append the immutable B suffix. No production or admission.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const [repairPath,bPath,outDir]=process.argv.slice(2);
assert(repairPath&&bPath&&outDir);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const repair=read(repairPath),b=read(bPath);
const pins={
 'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1',
 'public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed',
 'public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819',
 'public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820',
 'public/soldiers/modern/logical-research-route.js':'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7',
 'public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4',
 'public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b'
};
const added=['STR_PINUP_128','STR_TEC_036','STR_TEC_051','STR_WASTELAND_SORCERESS'];
const diff=(a,b)=>[...a].filter(x=>!b.has(x)).sort();
const stateSummary=w=>({research:w.researched.size,month:w.month,blessings:w.items.STR_MUTANT_BLESSINGS??0,complaint:w.items.STR_MUTANT_COMPLAINT??0,offering:w.items.STR_OFFERING_TO_PURPLE_BLOOM??0,credit:w.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE??0,pendingFree:w.pendingFree??null,redOccurrences:w.generatedEvents?.STR_RED_WANDERING_MONSTERS??0});
const stripReceipt=s=>{const {sourceIndex,receiptKey,...rest}=s;return rest;};
for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);
assert.equal(blob(bPath),'6514e3a31da29938556310bc9bb2389057884212');
assert.equal(repair.schema,'XPZ_ALT4_DIFFICULTY_REPAIR_DIAGNOSTIC_V1');
assert.deepEqual(repair.pins,pins);
assert.equal(repair.phase,'complete');assert.equal(repair.fullReplay,true);
assert.equal(repair.actualGameCertified,false);assert.equal(repair.productionChanged,false);
assert.equal(repair.result.actions,2115);assert.equal(repair.result.originalAccepted,2110);
assert.equal(repair.result.research,1420);assert.equal(repair.result.month,30);
assert.deepEqual(repair.result.lostResearch,[]);assert.deepEqual(repair.result.gainedResearch,added);
assert.deepEqual(repair.blocked,[]);assert.deepEqual(repair.unaccepted,[]);
assert.equal(repair.receipts.length,322);
assert.equal(repair.route.contextual,true);assert.equal(repair.route.actualGameCertified,false);
assert.equal(b.result.actions,2158);assert.equal(b.result.final.research,1421);assert.equal(b.suffix.length,48);
assert.deepEqual(b.result.lostResearch,[]);assert.deepEqual(b.result.failures,[]);
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[repair.row];
assert.equal(row.actions.length,2110);
const expected0=new Set(row.extensionReplay.incrementalCheckpoint.state.researched);
assert.equal(expected0.size,1416);
const expectedPrefix=new Set([...expected0,...added]),expectedFinal=new Set([...expectedPrefix,...b.result.addedResearch]);
assert.equal(expectedPrefix.size,1420);assert.equal(expectedFinal.size,1425);
const steps=repair.route.steps,indices=new Map(repair.originalIndices);
assert.equal(indices.size,2110);assert.equal(steps.length,2115);
assert.deepEqual(steps[0],{type:'campaignContext',difficulty:1,assumption:true});
assert.deepEqual([...indices.values()].sort((a,b)=>a-b),Array.from({length:2110},(_,i)=>i+1));
assert(indices.get(1638)<indices.get(508));
for(const [i,old] of row.actions.entries()){
 const actual=steps[indices.get(i)];
 if(i===508){assert.deepEqual(actual,{type:'research',id:'STR_CLOAKING_DEVICE'});continue;}
 if(old.type==='collectItemReward'){
  assert.deepEqual(stripReceipt(actual),stripReceipt(old),'receipt payload '+i);
  assert.equal(actual.sourceIndex,indices.get(old.sourceIndex),'receipt source '+i);
 }else assert.deepEqual(actual,old,'original action '+i);
 if(old.type==='freeResearch')assert.equal(indices.get(i),indices.get(i-1)+1,'free source adjacency '+i);
}
assert.deepEqual(steps.slice(2111).map(s=>s.research).sort(),added);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
assert.deepEqual(repair.route.sourceHashes,raw.meta.source.rules);
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
const missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
fs.mkdirSync(outDir,{recursive:true});
const reports=[];
for(const difficulty of [1,2,3,4]){
 const session=newForwardSession(data,{contextual:true});
 const report={difficulty,sourceRepairArtifact:16001128430,sourceBBlob:'6514e3a31da29938556310bc9bb2389057884212',actualGameCertified:false,productionChanged:false,phase:'repaired-prefix',receiptMappings:[],duplicateRejected:0};
 const append=(step,index)=>{const r=session.append(step);if(!r.ok){report.blocker={index,step,reason:r.reason};throw Error('replay rejected at '+index+': '+r.reason);}};
 try{
  // Difficulty 1 is restored to continue its already validated prefix; 2-4
  // are independent sessions, with only campaignContext difficulty changed.
  for(const [i,s] of steps.entries())append(i===0?{...s,difficulty}:s,i);
  assert.equal(session.actionCount(),2115);assert.equal(session.current().difficulty,difficulty);
  assert.deepEqual(diff(expectedPrefix,session.current().researched),[]);
  assert.deepEqual(diff(session.current().researched,expectedPrefix),[]);
  const prefix=stateSummary(session.current());
  assert.deepEqual(prefix,{...b.prefix.initial,research:1420});
  report.prefix=prefix;
  report.phase='B-suffix';
  const suffixIndices=new Map();
  for(const [offset,original] of b.suffix.entries()){
   const oldIndex=2110+offset,newIndex=session.actionCount();
   let step=structuredClone(original);
   if(step.type==='collectItemReward'){
    const sourceIndex=suffixIndices.get(step.sourceIndex);
    assert(Number.isSafeInteger(sourceIndex),'B receipt source not found');
    const matches=session.itemRewards(step.randomItem??null).filter(r=>r.sourceIndex===sourceIndex&&r.source===step.source&&r.sourceType===step.sourceType&&r.script===step.script&&r.randomItem===step.randomItem);
    assert.equal(matches.length,1,'ambiguous/missing B receipt '+oldIndex);
    assert.deepEqual(stripReceipt(matches[0].step),stripReceipt(step));
    step=matches[0].step;
    report.receiptMappings.push({oldIndex,newIndex,oldSource:original.sourceIndex,newSource:sourceIndex,oldKey:original.receiptKey,newKey:step.receiptKey});
   }
   append(step,newIndex);suffixIndices.set(oldIndex,newIndex);
   if(step.type==='collectItemReward'){
    const n=session.actionCount();
    assert.equal(session.append(step).ok,false,'duplicate reward accepted');
    assert.equal(session.actionCount(),n);report.duplicateRejected++;
   }
  }
  report.phase='compare-final';
  assert.equal(session.actionCount(),2163);
  assert.equal(report.duplicateRejected,14);assert.equal(report.receiptMappings.length,14);
  const final=stateSummary(session.current());
  assert.deepEqual(final,{...b.result.final,research:1425});
  assert.deepEqual(diff(expectedFinal,session.current().researched),[]);
  assert.deepEqual(diff(session.current().researched,expectedFinal),[]);
  assert.deepEqual(missing,[]);
  report.phase='complete';report.ok=true;
 }catch(e){report.ok=false;report.error=String(e.stack??e);process.exitCode=2;}
 finally{
  const w=session.current();
  report.result={actions:session.actionCount(),...stateSummary(w),lostResearch:diff(expected0,w.researched),gainedResearch:diff(w.researched,expected0)};
  report.route=session.exportRoute();
  fs.writeFileSync(outDir+'/difficulty-'+difficulty+'.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  const {route,...summary}=report;reports.push(summary);
  console.log('RESULT '+JSON.stringify(summary));
 }
}
fs.writeFileSync(outDir+'/summary.json',JSON.stringify({actualGameCertified:false,productionChanged:false,allPassed:reports.every(x=>x.ok),reports},null,2)+'\n',{flag:'wx'});
