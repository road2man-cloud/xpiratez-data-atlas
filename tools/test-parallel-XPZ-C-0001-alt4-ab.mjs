// XPZ-C-0001: read-only, bounded A/B of the existing ALT4 production body.
// Run on an isolated cloud checkout of exact main, with both planner blobs fetched.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,openSync,closeSync,readSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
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
 body=replaceOnce(body,base,base+'\nif(canonicalCount!=='+expected+')throw Error("unexpected ALT4 checkpoint: "+canonicalCount);');
 body=replaceOnce(body,plan,plan.replace('const plan=opts=>','const __plan=opts=>')+'\nconst plan=opts=>{const r=__plan(opts);if(!Number.isSafeInteger(r?.attempts)||!Number.isSafeInteger(r?.visits)){__instrumentationErrors.push("missing planner counters: "+targetKey);throw Error("missing planner counters");}__plans.push({target:targetKey,kind:r.kind,attempts:r.attempts,visits:r.visits,cachedActionFailures:r.cachedActionFailures??0,deadline:!!r.deadlineStopped||Date.now()>=opts.deadlineMs});return r;};');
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
 console.log(${JSON.stringify(marker)}+JSON.stringify({metadata,key,baseActions:canonicalCount,baseHistory:__digest(row.actions.slice(0,canonicalCount)),finalActions:session.actionCount(),history:__digest(session.history().map(x=>x.step)),state:__digest(stable(session.current())),processed,attemptLedger:__digest(stable(currentRow.extensionReplay.cloudAttempts)),plannerAliases:[...__loads].sort(),plans:__plans,deadline:__plans.some(p=>p.deadline)||Date.now()-started>=maxBatchMs,wallMs:performance.now()-__start,peakRssKiB:process.resourceUsage().maxRSS}));\n`;
}
function run(cwd,source,blob,dir,evidenceDir=dir){
 mkdirSync(join(dir,'recovery'),{recursive:true});
 mkdirSync(evidenceDir,{recursive:true});
 const stdoutPath=join(evidenceDir,'stdout.log'),stderrPath=join(evidenceDir,'stderr.log'),processPath=join(evidenceDir,'process.json');
 const fds=[];let out;
 try{
  // Reserve every evidence file before launch. Child writes directly to disk, not a bounded pipe.
  for(const path of [stdoutPath,stderrPath,processPath])fds.push(openSync(path,'wx'));
  out=spawnSync(process.execPath,['--max-old-space-size=6144','--input-type=module','-',join(dir,'candidate.js')],{cwd,input:source,encoding:'utf8',env:{...process.env,ALT4_RECOVERY_DIR:join(dir,'recovery'),XPZ_AB_PLANNER:blob},timeout:900000,stdio:['pipe',fds[0],fds[1]]});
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
function main(){
 const [sha,n,t='4',s='3']=process.argv.slice(2),expected=Number(n),targets=Number(t),samples=Number(s);
 assert(/^[a-f0-9]{40}$/.test(sha||''),'usage: node test...mjs MAIN_SHA EXPECTED_ACTIONS [TARGETS=4] [SAMPLES=3]');
 assert(Number.isSafeInteger(expected)&&expected>128);assert(Number.isSafeInteger(targets)&&targets>=1&&targets<=10);assert(Number.isSafeInteger(samples)&&samples>=2&&samples<=5);
 assert.equal(git('rev-parse','HEAD').trim(),sha);assert.equal(git('status','--porcelain','--untracked-files=no').trim(),'');
 assert.equal(git('hash-object',planner).trim(),oldBlob,'main planner changed; rebase comparison first');
 const body=instrument(readFileSync(workflow,'utf8'),targets,expected),dir=mkdtempSync(join(tmpdir(),'xpz-c-alt4-ab-'));
 try{
  const paths=[oldBlob,newBlob].map((b,i)=>{const p=join(dir,'planner-'+i+'.js');writeFileSync(p,git('cat-file','blob',b));assert.equal(git('hash-object',p).trim(),b);return p;});
  const evidenceRoot=process.env.XPZ_AB_LOG_DIR||null;
  const pairs=[];for(let i=0;i<samples;i++){
   const pair=[];for(const v of i%2?[1,0]:[0,1]){pair[v]=run(process.cwd(),body,paths[v],join(dir,i+'-'+v),join(evidenceRoot||dir,i+'-'+v));console.log(JSON.stringify({sample:i,variant:v,...pair[v]}));}
   compare(...pair);if(pairs.length)compare(pairs[0][0],pair[0]);pairs.push(pair);
  }
  console.log(JSON.stringify({status:'matched-bounded-replay',sha,oldBlob,newBlob,expected,targets,samples,measurements:pairs.map(p=>p.map(({wallMs,peakRssKiB})=>({wallMs,peakRssKiB}))),production:false,actualGameCertified:false}));
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[2]==='--self-test'){
 const fixture=[begin,`const {produceLogicalResearchRoute,produceLogicalStockRoute,identity}=await import('./${planner}');`, `const {alias}=await import('./public/consumer.js'); const repeat=await import('./${planner}?v=20261202-primary-completion-2'); if(alias.identity!==repeat.identity||identity===alias.identity||alias.produceLogicalResearchRoute().attempts!==2)throw Error('planner alias identity or source mismatch');`, 'const metadata="fixture",key="ALT4-fixture",row={actions:Array(129).fill("a")},session={actionCount:()=>129,current:()=>({x:new Set([1])}),history:()=>row.actions.map(step=>({step}))};',base,budget,'const stable=v=>v instanceof Set?[...v]:Array.isArray(v)?v.map(stable):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v,data={},target="R",targetKey=target,task={},protectedGoals=[],processed=1; const currentRow={extensionReplay:{cloudAttempts:{targets:{R:{choiceFrontiers:{strict:{tried:["a"]}}}},pendingCascadeTasks:[]}}};',plan,'plan({deadlineMs:Infinity});','JS'].join('\n');
 const dir=mkdtempSync(join(tmpdir(),'xpz-c-ab-fixture-'));
 try{
  mkdirSync(join(dir,'public/soldiers/modern'),{recursive:true});writeFileSync(join(dir,planner),'throw Error("override missing");');
  writeFileSync(join(dir,'public/consumer.js'),"import * as alias from './soldiers/modern/logical-research-route.js?v=20261202-primary-completion-2';export {alias};");
  const mod=join(dir,'package.json');writeFileSync(mod,'{"type":"module"}');
  const b=join(dir,'variant.js');writeFileSync(b,'export const identity=Symbol();export const produceLogicalResearchRoute=()=>({kind:"blocked",attempts:2,visits:3});export const produceLogicalStockRoute=produceLogicalResearchRoute;');
  const source=instrument(fixture,2,129),a=run(dir,source,b,join(dir,'a')),c=run(dir,source,b,join(dir,'c'));compare(a,c);assert.equal(a.plannerAliases.length,2);assert(a.plannerAliases.some(u=>u.endsWith('?v=20261202-primary-completion-2')));
  assert.throws(()=>compare(a,{...c,history:'different'}));assert.throws(()=>compare(a,{...c,attemptLedger:'different'}));
  const changed=run(dir,instrument(fixture.replace('tried:["a"]','tried:["b"]'),2,129),b,join(dir,'changed'));assert.notEqual(a.attemptLedger,changed.attemptLedger);assert.throws(()=>compare(a,changed));
  const badFixture=fixture.replace('plan({deadlineMs:Infinity});','try{plan({deadlineMs:Infinity});}catch{};').replace('alias.produceLogicalResearchRoute().attempts!==2','false');
  const bad=join(dir,'bad.js');writeFileSync(bad,'export const identity=Symbol();export const produceLogicalResearchRoute=()=>({kind:"blocked"});export const produceLogicalStockRoute=produceLogicalResearchRoute;');assert.throws(()=>run(dir,instrument(badFixture,2,129),bad,join(dir,'bad')),/missing planner counters/);assert.throws(()=>compare(a,{...c,deadline:true}));assert.throws(()=>instrument(fixture.replace(budget,''),2,129));assert.throws(()=>run(dir,instrument(fixture,2,130),b,join(dir,'wrong')));
  const saved=mkdtempSync(join(tmpdir(),'xpz-c-log-fixture-'));
  try{
   const scratch=join(dir,'failed-scratch'),evidence=join(saved,'failed');
   assert.throws(()=>run(dir,'console.log("BEFORE_FAILURE");console.error("EXPECTED_FAILURE");process.exit(7);',b,scratch,evidence),/EXPECTED_FAILURE/);
   rmSync(scratch,{recursive:true,force:true});
   assert.match(readFileSync(join(evidence,'stdout.log'),'utf8'),/BEFORE_FAILURE/);
   assert.match(readFileSync(join(evidence,'stderr.log'),'utf8'),/EXPECTED_FAILURE/);
   assert.equal(JSON.parse(readFileSync(join(evidence,'process.json'),'utf8')).status,7);
   const missing=join(saved,'missing-report');
   assert.throws(()=>run(dir,'console.log("NO_REPORT");',b,join(dir,'missing-scratch'),missing));
   assert.match(readFileSync(join(missing,'stdout.log'),'utf8'),/NO_REPORT/);
   assert.equal(JSON.parse(readFileSync(join(missing,'process.json'),'utf8')).status,0);
   assert.throws(()=>run(dir,'console.log("MUST_NOT_OVERWRITE");',b,join(dir,'duplicate-scratch'),evidence),/EEXIST/);
   assert.match(readFileSync(join(evidence,'stdout.log'),'utf8'),/BEFORE_FAILURE/);
   const report='console.log(\'XPZ_C_AB {"plans":[{"attempts":1}],"deadline":false}\');console.log(\'{"target":"R","status":"ok"}\');';
   const oversized=join(saved,'oversized');
   assert.throws(()=>run(dir,'import {writeFileSync} from "node:fs";writeFileSync(1,Buffer.alloc(34*1024*1024,65));console.log("\\nCOMPLETE");',b,join(saved,'oversized-scratch'),oversized),/stdout exceeds report parsing limit/);
   assert.equal(statSync(join(oversized,'stdout.log')).size,34*1024*1024+10);
   const fd=openSync(join(oversized,'stdout.log'),'r');try{const buf=Buffer.alloc(10);readSync(fd,buf,0,10,34*1024*1024);assert.equal(buf.toString(),'\nCOMPLETE\n');}finally{closeSync(fd);}
   assert.deepEqual(JSON.parse(readFileSync(join(oversized,'process.json'),'utf8')),{status:0,signal:null,error:null});
   const stderr=join(saved,'large-stderr');const result=run(dir,'import {writeFileSync} from "node:fs";writeFileSync(2,Buffer.alloc(34*1024*1024,66));'+report,b,join(saved,'stderr-scratch'),stderr);
   assert.equal(statSync(join(stderr,'stderr.log')).size,34*1024*1024);assert.equal(result.targets[0].target,'R');
  }finally{rmSync(saved,{recursive:true,force:true});}
  console.log('PASS: 34 MiB stdout preserved with exit 0; 34 MiB stderr with valid report');
  console.log('PASS: failed and missing-report sample diagnostics survive scratch cleanup; evidence cannot be overwritten');
  console.log('PASS: direct and transitive versioned planner overrides, distinct cached module identity, matched reports, divergence, attempt ledger, swallowed instrumentation errors, deadline, anchor and checkpoint rejection (fixture only)');
 }finally{rmSync(dir,{recursive:true,force:true});}
}else main();
