import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as vm from 'node:vm';
const sha=b=>createHash('sha256').update(b).digest('hex');
const target=new URL('test-forward-main-shadow-tile-single-restore.mjs',import.meta.url);
assert.equal(sha(readFileSync(target)),'aa51664f8da2bca0a533baa56db0500378d73f2f2233da544e6bb62ac8e1ba3d');
const diagnostic=readFileSync(new URL('shadow-single-restore-preflight-result.json',import.meta.url));
assert.equal(sha(diagnostic),'8521971a2739d86c88fef9ff2752a4da8d5a4e4a71f9ac84cd8b7cf179681c95');
const prior=JSON.parse(diagnostic);
const run=process.argv.includes('--run');
assert(run||process.argv.includes('--preflight'),'Explicit --run or --preflight required');
if(run)for(const name of ['forward-main-shadow-tile-single-v2-pending.json','forward-main-shadow-tile-single-v2-result.json'])assert(!existsSync(new URL(name,import.meta.url)),name+' already exists');
let transformed=0;
globalThis.__xpzSingleV2=function(t){
 assert.equal(++transformed,1);assert.equal(sha(Buffer.from(t)),prior.generatedSha);
 const log=prior.refs.find(x=>x.source.startsWith("console.log('SUPPLY '"));assert(log);
 function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit(log.source,'// Obsolete intermediate-world diagnostic removed; no mutation or proof check removed.');
 edit('const status=()=>ids.map(id=>','const status=()=>[...new Set([...ids,"STR_SHADOW_COMMUNICATOR","STR_TEC_006","STR_TEC_007","STR_DARK_STAR","STR_SCHOOLING_2_B","STR_SOULSENSE","STR_SMUGGLER_NEGOTIATOR","STR_TANNHAUSER_GATES","STR_GRAVITY_PHYSICS"])].map(id=>');
 t=t.replaceAll('forward-main-shadow-tile-single-pending.json','forward-main-shadow-tile-single-v2-pending.json').replaceAll('forward-main-shadow-tile-single-result.json','forward-main-shadow-tile-single-v2-result.json');
 edit('XPZ_A_MAIN_SHADOW_TILE_SINGLE_V1','XPZ_A_MAIN_SHADOW_TILE_SINGLE_V2');
 const lines=t.split('\n'),init=lines.findIndex(x=>x.startsWith('let q=engine.restoreForwardSession')&&x.includes('idxCheckpoint.route'));assert(init>0);
 const refs=lines.slice(0,init).flatMap((line,i)=>/\bq\.(current|actionCount|append|exportRoute)\(/.test(line)?[{line:i+1,source:line}]:[]);
 assert(refs.every(x=>x.source.startsWith('function ')||/^const \w+=\s*[^=]*=>/.test(x.source)),JSON.stringify(refs));
 const restores=lines.flatMap((line,i)=>/\brestoreForwardSession\(/.test(line)?[{line:i+1,source:line}]:[]);
 assert.equal(restores.length,3);assert(restores[0].source.includes('residence,a.route'));assert(restores[1].source.includes('idxCheckpoint.summary.finalWorldDigest'));assert(restores[2].source.includes('digest(verify.current()),digest(final)'));
 assert(!t.includes('SOTL-parts'));assert(t.includes("assert.equal(q.actionCount(),3299)"));assert(t.includes("assert(!q.append(receipt).ok)"));
 if(!run){
  assert(typeof vm.SourceTextModule==='function','Use --experimental-vm-modules for preflight');new vm.SourceTextModule(t);
  const result={schema:'XPZ_A_SHADOW_SINGLE_RESTORE_V2_PREFLIGHT',inputSha:prior.inputSha,priorDiagnosticSha:sha(diagnostic),generatedSha:sha(Buffer.from(t)),removedDiagnosticLine:log.line,initializationLine:init+1,remainingDeferredReferences:refs.map(x=>({line:x.line,kind:x.source.startsWith('function ')?'function':'arrow'})),restoreCount:restores.length,compilePassed:true,plasmaExcluded:true,campaignExecuted:false};
  writeFileSync(new URL('shadow-single-restore-v2-preflight-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));process.exit(0);
 }
 console.log('V2 GENERATED SOURCE '+sha(Buffer.from(t)));
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==target.href)return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const needle=' return t;';assert.equal(s.split(needle).length,2);return {...r,source:s.replace(needle,' return globalThis.__xpzSingleV2(t);')};}});
await import(target.href);assert.equal(transformed,1);
