// XPZ-C-0001: isolate physical planner-blob replacement cost; derived from the verified matched A/B harness (29f768a3c2c294b1f86f2d7bfb9acb206a088892).
// Run on an isolated cloud checkout of exact main, with both planner blobs fetched.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,openSync,closeSync,readSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const planner='public/soldiers/modern/logical-research-route.js';
const workflow='.github/workflows/produce-soldier-chronology.yml';
const oldBlob='1cd4b19942f12500b2e052fcea279f6c9a8e9134';
const newBlob='7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7';
const begin="if ! timeout 840s node --input-type=module - \"$out\" <<'JS'";
const budget='const maxTargets=100,maxNewResearch=100,maxBatchMs=780000,maxAppend=64,started=Date.now();';
const plan='const plan=opts=>task.event?produceLogicalResearchRoute(null,data,{...opts,eventGoals:[target]}):task.stock?produceLogicalStockRoute(target,task.count||1,data,{...opts,preserveStockResearch:protectedGoals}):produceLogicalResearchRoute(target,data,opts);';
const base='const canonicalCount=session.actionCount(),canonicalWorld=session.current();';
const marker='XPZ_C_AB ';
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'changed or duplicate anchor: '+from);return s.replace(from,to);}
function instrument(yaml,targets,expected){
 const lines=yaml.split(/\r?\n/),starts=lines.flatMap((l,i)=>l.trim()===begin?[i]:[]);
 assert.equal(starts.length,1,'ALT4 production start changed');
 const end=lines.findIndex((l,i)=>i>starts[0]&&l.trim()==='JS');assert(end>starts[0]);
 let body=lines.slice(starts[0]+1,end).join('\n');
 body=replaceOnce(body,budget,budget.replace('maxTargets=100','maxTargets='+targets));
 const directAnchor="const {directCareerMetadata,directCareerRows}=await import('./public/data/soldier-career-normalized-v1-direct.js');";
 body=replaceOnce(body,directAnchor,"const {directCareerMetadata,directCareerRows}=await import(process.env.XPZ_AB_WARM_INPUT?pathToFileURL(process.env.XPZ_AB_WARM_INPUT).href:'./public/data/soldier-career-normalized-v1-direct.js');");
 body=replaceOnce(body,base,base+'\nif(canonicalCount!=='+expected+')throw Error("unexpected ALT4 checkpoint: "+canonicalCount);');
 body=replaceOnce(body,plan,plan.replace('const plan=opts=>','const __plan=opts=>')+'\nconst plan=opts=>{const r=__plan(opts);if(!Number.isSafeInteger(r?.attempts)||!Number.isSafeInteger(r?.visits)){__instrumentationErrors.push("missing planner counters: "+targetKey);throw Error("missing planner counters");}__plans.push({target:targetKey,kind:r.kind,attempts:r.attempts,visits:r.visits,cachedActionFailures:r.cachedActionFailures??0,deadline:!!r.deadlineStopped||Date.now()>=opts.deadlineMs});return r;};');
 const signatureAnchor='          const cascade=new Map(),resolvedSourceCandidates=new Set(),freshCascade=new Set();';
 body=replaceOnce(body,signatureAnchor,'const __initialSignature=stateKey(session.current()),__initialWorld=__digest(stable(session.current())),__initialMatchingRecords=Object.values(attempts).filter(r=>!r.targetResolved&&r.stateSignature===__initialSignature).length,__initialLedger=__digest(stable(row.extensionReplay.cloudAttempts));\n'+signatureAnchor);
 const prefix=`import {registerHooks as __register} from 'node:module';
 import {readFileSync as __read} from 'node:fs';
 import {pathToFileURL as __url} from 'node:url';
 import {resolve as __resolve} from 'node:path';
 import {createHash as __hash} from 'node:crypto';
 const __plans=[],__instrumentationErrors=[],__loads=new Set();
 const __planner=__url(__resolve(${JSON.stringify(planner)})).href;
 __register({load(url,ctx,next){const path=new URL(url);path.search='';path.hash='';if(path.href===__planner){__loads.add(url);return {format:'module',source:__read(process.env.XPZ_AB_PLANNER,'utf8'),shortCircuit:true};}return next(url,ctx);}});
 const __digest=v=>__hash('sha256').update(JSON.stringify(v)).digest('hex');
 const __start=performance.now();\n`;
 return prefix+body+`\nif(__instrumentationErrors.length)throw Error(__instrumentationErrors.join('; '));\nif(!__loads.has(__planner))throw Error('direct planner override not loaded');\nif(!currentRow?.extensionReplay?.cloudAttempts)throw Error('missing final cloud attempt ledger');
 console.log(${JSON.stringify(marker)}+JSON.stringify({metadata,key,acquisitionVersion,initialSignature:__initialSignature,initialWorld:__initialWorld,initialMatchingRecords:__initialMatchingRecords,initialLedger:__initialLedger,finalMatchingRecords:Object.values(currentRow.extensionReplay.cloudAttempts.targets||{}).filter(r=>!r.targetResolved&&r.stateSignature===__initialSignature).length,baseActions:canonicalCount,baseHistory:__digest(row.actions.slice(0,canonicalCount)),finalActions:session.actionCount(),history:__digest(session.history().map(x=>x.step)),state:__digest(stable(session.current())),processed,attemptLedger:__digest(stable(currentRow.extensionReplay.cloudAttempts)),plannerAliases:[...__loads].sort(),plans:__plans,deadline:__plans.some(p=>p.deadline)||Date.now()-started>=maxBatchMs,wallMs:performance.now()-__start,peakRssKiB:process.resourceUsage().maxRSS}));\n`;
}
function run(cwd,source,blob,dir,evidenceDir=dir,warmInput=''){
 mkdirSync(join(dir,'recovery'),{recursive:true});
 mkdirSync(evidenceDir,{recursive:true});
 const stdoutPath=join(evidenceDir,'stdout.log'),stderrPath=join(evidenceDir,'stderr.log'),processPath=join(evidenceDir,'process.json');
 const fds=[];let out;
 try{
  // Reserve every evidence file before launch. Child writes directly to disk, not a bounded pipe.
  for(const path of [stdoutPath,stderrPath,processPath])fds.push(openSync(path,'wx'));
  out=spawnSync(process.execPath,['--max-old-space-size=6144','--input-type=module','-',join(dir,'candidate.js')],{cwd,input:source,encoding:'utf8',env:{...process.env,ALT4_RECOVERY_DIR:join(dir,'recovery'),XPZ_AB_PLANNER:blob,XPZ_AB_WARM_INPUT:warmInput},timeout:900000,stdio:['pipe',fds[0],fds[1]]});
  writeFileSync(fds[2],JSON.stringify({status:out.status,signal:out.signal,error:out.error?{code:out.error.code??null,message:out.error.message}:null},null,2)+'\n');
 }finally{for(const fd of fds)closeSync(fd);}
 const tail=path=>{const fd=openSync(path,'r');try{const size=statSync(path).size,n=Math.min(size,3000),buf=Buffer.alloc(n);readSync(fd,buf,0,n,size-n);return buf.toString('utf8');}finally{closeSync(fd);}};
 assert.equal(out.status,0,String(out.error||tail(stderrPath)||tail(stdoutPath)).slice(-3000));
 // Retain the old report-memory bound without killing the child or truncating evidence.
 assert(statSync(stdoutPath).size<=32*1024*1024,'stdout exceeds report parsing limit; complete diagnostics preserved');
 const lines=readFileSync(stdoutPath,'utf8').split('\n'),reports=lines.filter(l=>l.startsWith(marker));assert.equal(reports.length,1);
 const result=JSON.parse(reports[0].slice(marker.length));
 const logs=lines.flatMap(l=>{try{const v=JSON.parse(l);return v.target?[{target:v.target,status:v.status??null,reason:v.reason??null,added:v.added??null,deadline:!!v.deadlineStopped}]:[];}catch{return [];}});
 result.deadline||=logs.some(l=>l.deadline);result.targets=logs;assert(result.plans.length>0,'no planner exercise');return result;
}
function comparable(r){const {wallMs,peakRssKiB,...rest}=r;return rest;}
function compare(a,b){assert(!a.deadline&&!b.deadline,'deadline-limited sample is inconclusive');assert.deepEqual(comparable(a),comparable(b),'planner result/counters differ');}
function git(...args){const r=spawnSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(r.status,0,r.stderr);return r.stdout;}
function verifyPair(a,b){
 for(const k of ['metadata','key','baseActions','baseHistory','initialWorld','initialLedger','plannerAliases'])assert.deepEqual(a[k],b[k],'base/loader mismatch: '+k);
 assert(!a.deadline&&!b.deadline,'deadline-limited pair: inconclusive');
 assert.notEqual(a.acquisitionVersion,b.acquisitionVersion,'physical replacement did not change acquisitionVersion');
 assert.notEqual(a.initialSignature,b.initialSignature,'physical replacement did not change stateKey');
 assert(a.initialMatchingRecords>0,'baseline has no reusable stored records');
 assert.equal(b.initialMatchingRecords,0,'unexpected stored record matches new signature');
}
function main(){
 const [sha,n,t='4',s='2']=process.argv.slice(2),expected=Number(n),targets=Number(t),samples=Number(s);
 assert(/^[a-f0-9]{40}$/.test(sha||''));assert(Number.isSafeInteger(expected)&&expected>128);assert(Number.isSafeInteger(targets)&&targets>=1&&targets<=10);assert(Number.isSafeInteger(samples)&&samples>=2&&samples<=3);
 assert.equal(git('rev-parse','HEAD').trim(),sha);assert.equal(git('status','--porcelain','--untracked-files=no').trim(),'');
 assert.equal(git('hash-object',planner).trim(),oldBlob);
 const original=readFileSync(planner),body=instrument(readFileSync(workflow,'utf8'),targets,expected),dir=mkdtempSync(join(tmpdir(),'xpz-c-signature-cost-'));
 try{
  const optimized=join(dir,'optimized.js');writeFileSync(optimized,git('cat-file','blob',newBlob));assert.equal(git('hash-object',optimized).trim(),newBlob);
  const evidenceRoot=process.env.XPZ_AB_LOG_DIR||null,pairs=[];
  // The real checkpoint was already cold at both tested acquisition versions.
  // Produce genuine same-version retry records with the existing production
  // body; do not relabel stale signatures or fabricate failed attempts.
  const warmDir=join(dir,'warmup');
  const warm=run(process.cwd(),body,optimized,warmDir,join(evidenceRoot||dir,'warmup'));
  console.log(JSON.stringify({phase:'warmup-not-timed-comparison',...warm}));
  assert(!warm.deadline,'warmup deadline: inconclusive');
  assert.equal(warm.finalActions,expected,'warmup added actions; cannot isolate same-state retry cost');
  assert.equal(warm.state,warm.initialWorld,'warmup changed world');
  assert.equal(warm.history,warm.baseHistory,'warmup changed history');
  assert(warm.finalMatchingRecords>0,'warmup failed to generate genuine same-version unresolved records');
  const warmInput=join(dir,'warm-input.mjs'),warmBytes=readFileSync(join(warmDir,'candidate.js'));
  writeFileSync(warmInput,warmBytes,{flag:'wx'});
  const warmInputHash=createHash('sha256').update(warmBytes).digest('hex');
  console.log(JSON.stringify({phase:'frozen-warm-input',sha256:warmInputHash,attemptLedger:warm.attemptLedger,matchingRecords:warm.finalMatchingRecords,actions:warm.finalActions}));
  for(let i=0;i<samples;i++){
   const pair=[];for(const v of i%2?[1,0]:[0,1]){
    writeFileSync(planner,v?readFileSync(optimized):original);
    const diskBlob=git('hash-object',planner).trim();assert.equal(diskBlob,v?newBlob:oldBlob);
    assert.equal(git('hash-object',optimized).trim(),newBlob);
    assert.equal(createHash('sha256').update(readFileSync(warmInput)).digest('hex'),warmInputHash,'warm input changed');
    pair[v]=run(process.cwd(),body,optimized,join(dir,i+'-'+v),join(evidenceRoot||dir,i+'-'+v),warmInput);
    assert.equal(pair[v].initialLedger,warm.attemptLedger,'warm ledger not replayed');
    assert.equal(pair[v].initialWorld,warm.initialWorld,'warm input world differs');
    assert.equal(pair[v].baseHistory,warm.baseHistory,'warm input history differs');
    if(v===0){assert.equal(pair[v].initialSignature,warm.initialSignature);assert.equal(pair[v].initialMatchingRecords,warm.finalMatchingRecords);}
    console.log(JSON.stringify({sample:i,variant:v,diskBlob,loadedPlannerBlob:newBlob,...pair[v]}));
   }
   verifyPair(...pair);if(pairs.length){compare(pairs[0][0],pair[0]);compare(pairs[0][1],pair[1]);}pairs.push(pair);
  }
  console.log(JSON.stringify({status:'measured-signature-replacement-cost',sha,oldBlob,newBlob,loadedPlannerBlob:newBlob,expected,targets,samples,warmInputHash,warmMatchingRecords:warm.finalMatchingRecords,measurements:pairs.map(p=>p.map(r=>({acquisitionVersion:r.acquisitionVersion,initialSignature:r.initialSignature,initialMatchingRecords:r.initialMatchingRecords,initialLedger:r.initialLedger,wallMs:r.wallMs,peakRssKiB:r.peakRssKiB,processed:r.processed,visits:r.plans.reduce((n,p)=>n+p.visits,0),uniqueTargets:[...new Set(r.targets.map(t=>t.target))],finalActions:r.finalActions,history:r.history,state:r.state,attemptLedger:r.attemptLedger}))),production:false,actualGameCertified:false}));
 }finally{writeFileSync(planner,original);rmSync(dir,{recursive:true,force:true});assert.equal(git('hash-object',planner).trim(),oldBlob);assert.equal(git('status','--porcelain','--untracked-files=no').trim(),'');}
}
main();
