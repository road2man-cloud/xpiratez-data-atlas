// XPZ-C-0001 revision 34: read-only identity gate for preservation of the
// EXISTING canonical 2110-action ALT4 baseline. Not a general gate for a
// newly extended/reordered route. A owns candidate creation and admission.
// Usage in Git repo with pinned commits: node <this-script> --self-test
// or node <this-script> <full candidate commit SHA> (exit 2 if rejected).
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const main='9b4fdf1779b640990111a1d6b051d3ef7ff4414d';
const verified='297c616f42ad342b3d9e1ac196f8b440f16c2435';
const observed='bd6d0e3f3d1ef247786efe7b3caf70838abee98e';
const direct='public/data/soldier-career-normalized-v1-direct.js';
const seed='public/soldiers/modern/precomputed-research-seeds-v10.js';
const planner='public/soldiers/modern/logical-research-route.js';
const runtime='public/db-runtime.js';
const supply='public/soldiers/modern/specimen-supply.js';
const paths=[direct,seed,planner,runtime,supply,
 'public/data/soldiers-modern-index.json',
 'public/data/soldiers-modern-index.json.gz',
 'public/data/soldier-source-catalog.json',
 'public/research-v2/forward/registered-routes.json',
 'public/data/manufacture-v2-index.json',
 'public/data/items-v2-index.json',
 'public/data/research-v2-index.json',
 'public/research-v2/forward/forward-core.js',
 'public/research-v2/forward/registered-routes.js',
 'public/soldiers/modern/research-seed-priority-prefixes.js',
 'public/soldiers/modern/campaign-proof.js'];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
function tree(ref){
 assert.match(ref,/^[0-9a-f]{40}$/,'exact commit SHA required');
 assert.equal(git('rev-parse','--verify',ref+'^{commit}').trim(),ref);
 const result={};
 for(const line of git('ls-tree','-r',ref,'--',...paths).trim().split('\n')){
  const m=line.match(/^100(?:644|755) blob ([0-9a-f]{40})\t(.+)$/);
  if(m)result[m[2]]=m[1];
 }
 return result;
}
const base=tree(verified),latest=tree(main);
for(const p of paths)assert.match(base[p]||'',/^[0-9a-f]{40}$/,'missing baseline '+p);
assert.equal(base[direct],'a2b534fcefcae84626c7fd4eda1c73944af75ff1');
assert.equal(base[seed],'6247b26fd7a3f15b8c58d28df415bed588f65b1b');
assert.equal(base[planner],'7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7');
assert.equal(base[runtime],'ddb120b0c7def5a639116e9c085799013ae7a819');
assert.equal(base[supply],'09d50354f298399314a1948975908f3ba3ba3820');
assert.equal(latest[direct],'71f85d93e0228a9c0f36434e60fc47677962b049');
assert.equal(latest[seed],'caa2ce4890ee6d12b2812723d3d5455f5f68cf7f');
const expected={...base,[direct]:latest[direct],[seed]:latest[seed]};
function gate(actual){
 const mismatches=paths.filter(p=>actual[p]!==expected[p]).map(path=>({path,expected:expected[path],actual:actual[path]??null}));
 return {identityPass:mismatches.length===0,checked:paths.length,mismatches};
}
function fixture(label,actual,missing){
 const result=gate(actual);
 assert.deepEqual(result.mismatches.map(x=>x.path),missing,label);
 assert.equal(result.identityPass,!missing.length,label);
 return {label,identityPass:result.identityPass,mismatchPaths:missing};
}
const scope='exact identity of existing ALT4 canonical baseline; no runtime replay or certification';
if(process.argv[2]==='--self-test'){
 const stale=tree(observed);
 const real=gate(stale);
 assert.deepEqual(real.mismatches.map(x=>x.path),[direct,seed]);
 const both={...stale,[direct]:latest[direct],[seed]:latest[seed]};
 const missingSeed={...both};delete missingSeed[seed];
 const tests=[
  fixture('actual stale candidate',stale,[direct,seed]),
  fixture('virtual latest checkpoint only',{...stale,[direct]:latest[direct]},[seed]),
  fixture('virtual latest seed only',{...stale,[seed]:latest[seed]},[direct]),
  fixture('virtual both latest inputs',both,[]),
  fixture('virtual planner rollback',{...both,[planner]:latest[planner]},[planner]),
  fixture('virtual runtime rollback',{...both,[runtime]:latest[runtime]},[runtime]),
  fixture('virtual missing seed',missingSeed,[seed]),
  fixture('virtual supply rollback',{...both,[supply]:latest[supply]},[supply])
 ];
 // No actual refreshed candidate has been made by this self-test.
 console.log(JSON.stringify({status:'self-test-pass',scope,main,verified,observed,actualCandidate:real,tests,expected,actualGameCertified:false,productionChanged:false}));
}else{
 const ref=process.argv[2];
 assert.ok(ref,'use --self-test or a full candidate commit SHA');
 const result=gate(tree(ref));
 console.log(JSON.stringify({status:result.identityPass?'identity-pass':'identity-rejected',scope,main,verified,candidate:ref,...result,actualGameCertified:false,productionChanged:false}));
 if(!result.identityPass)process.exitCode=2;
}
