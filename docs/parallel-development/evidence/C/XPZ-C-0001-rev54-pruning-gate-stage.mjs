import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='a93989f34dc5dd9f84908f8471043eea9ce47765', c='cfff1487ff7c64ba5ffb03387c8ad8b0095f5a99', main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03', pages='28cfd2f026123f4915c057dd7b8726eb11aa221b', branch='worker/c-0001-cache-rollout-54-4', ep='docs/parallel-development/evidence/C/', prefix='XPZ-C-0001-rev54-pruning-gate-';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch,'refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208').split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before=refs();assert.equal(before['refs/heads/main'],main);assert.equal(before['refs/heads/gh-pages'],pages);assert.equal(before['refs/heads/worker/c-0001'],c);assert.equal(before['refs/heads/'+branch],old);
const test=fs.readFileSync(prefix+'contract.mjs'), raw=fs.readFileSync(prefix+'all-result.json'),fixture=fs.readFileSync(prefix+'fixture.mjs'),result=JSON.parse(raw);
assert.equal(hash(test),'8398e171dfed06c6c84cdec4915b036b103b30b8');assert.equal(hash(raw),'755fd362973ca76049043cb66a35cf64a0547bdc');assert.equal(hash(fixture),'64ecfd1f1b193554c9a6490beaf599785c529897');
assert.equal(result.candidate,old);assert.equal(result.testBlob,hash(test));assert.equal(result.module,pin(old,'public/soldiers/modern/route-pruning-evidence.js'));assert(result.ok);
assert.deepEqual(result.cases.map(x=>[x.id,x.status,x.tampered,x.births]),[['valid','validated',0,72],['dependency','rejected',1,72],['iterative','rejected',1,72]]);
assert.deepEqual(result.cases[0].counts,{single:28,research:25,inputs:28,double:4,triple:0});
assert.deepEqual(result.serverErrors,[]);assert.deepEqual(result.httpErrors,[]);
const wrapper='tools/check-soldier-modern-browser.mjs',newPath='tools/check-soldier-pruning-contract.mjs';
const previous=git(['show',old+':'+wrapper]),eol=previous.toString().includes('\r\n')?'\r\n':'\n';let code=previous.toString().replaceAll('\r\n','\n');
function replace(a,b){assert.equal(code.split(a).length,2,'anchor '+a);code=code.replace(a,b);}
replace(" }else if(process.argv.includes('--comparison-only')){"," }else if(process.argv.includes('--pruning-only')){\n  const {checkSoldierPruning}=await import('./check-soldier-pruning-contract.mjs');\n  await checkSoldierPruning(browser,{base,part:process.argv.find(x=>x.startsWith('--pruning-part='))?.split('=')[1]||'all'});\n  console.log('Focused current pruning contract only; NOT full publication certification.');\n }else if(process.argv.includes('--comparison-only')){");
replace(" await checkResourceReference(browser,{base});\n const page=await browser.newPage"," await checkResourceReference(browser,{base});\n const {checkSoldierPruning}=await import('./check-soldier-pruning-contract.mjs');\n await checkSoldierPruning(browser,{base});\n const page=await browser.newPage");
const begin=code.indexOf('   const corruptedDependency=await browser.newPage();'),end=code.indexOf('   // Cross-version source rejection',begin);assert(begin>0&&end>begin);
const removed=code.slice(begin,end);assert(removed.includes("body.findings[0].removedInputs[0].items.STR_GOVT_CORPSE+=1;")&&removed.includes("body.findings[0].secondTransformIndex+=1;")&&removed.includes('corruptedIterative.close()'));
code=code.slice(0,begin)+"   // Both omission mutations are exercised by the mandatory current pruning panel contract above.\n"+code.slice(end);
replace("console.log('PASS legacy branch and omission rejection contracts');","console.log('PASS retained legacy branch rejection contract');");
const bytes=Buffer.from(code.replaceAll('\n',eol));
for(const b of [test,bytes,fixture])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
const store=b=>{const h=txtWithInput(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
function txtWithInput(a,b){return git(a,{input:b}).toString().trim()}
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return txtWithInput(['mktree','-z','--missing'],[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join(''))}
const treeOf=r=>txt('rev-parse',r+'^{tree}'),diff=(a,b)=>git(['diff-tree','--no-commit-id','--name-only','-r','-z',a,b]).toString().split('\0').filter(Boolean).sort();
function prepare(parent,changes,message){const tree=updateTree(treeOf(parent),'',changes);assert.deepEqual(diff(treeOf(parent),tree),[...changes.keys()].sort());for(const [p,h] of changes)assert.equal(pin(tree,p),h);const commit=txtWithInput(['commit-tree',tree,'-p',parent],message+'\n');assert.equal(txt('rev-parse',commit+'^'),parent);return {tree,commit}}
const changes=new Map([[wrapper,store(bytes)],[newPath,store(test)]]);
const candidate=prepare(old,changes,'C: migrate mandatory pruning proof rejection to independent current panel');
assert.equal(pin(candidate.tree,'.github/workflows/pages.yml'),pin(old,'.github/workflows/pages.yml'));assert.equal(pin(candidate.tree,'docs/parallel-development/ledger.json'),pin(old,'docs/parallel-development/ledger.json'));
const meta={schema:'XPZ_C_REV54_PRUNING_GATE_STAGE_V1',parent:old,candidate:candidate.commit,tree:candidate.tree,changedPaths:Object.fromEntries(changes),previousWrapper:hash(previous),browserInput:old,browserResult:hash(raw),fixture:hash(fixture),test:hash(test),cases:result.cases,requests:result.requests.length,verifiedAssets:result.verifiedAssets,syntaxPassed:true,fullGatePassed:false,productionPublished:false,refsBefore:before,remaining:['default combined/original admission scope and body grouping','legacy branch tamper current panel','legacy positive pruning, education/acquisition/depth contracts','A adoption, full Pages gate and live verification']};
const report=[
 '# XPZ-C-0001 rev54 current pruning gate migration',
 '',
 '- Parent candidate: '+old,
 '- Candidate: '+candidate.commit+'; tree '+candidate.tree,
 '- Test module: '+hash(test)+'; wrapper: '+changes.get(wrapper),
 '- Browser input was the exact parent candidate; the only candidate edits are the new test module and wrapper, not game/UI sources. All three cases executed via the module with full production assets, 324 HTTP requests, 101 verified Git assets, zero server or HTTP errors, no page errors. No claim default full gate was run.',
 '- Valid: 28 single, 25 additional research, 28 input, 4 double, 0 triple; 28 source links, origin/Chort separation and mobile checked.',
 '- Dependency mutation: increased STR_GOVT_CORPSE requirement by one. Panel rejected and all 72 independent birth rows preserved.',
 '- Iterative mutation: increased secondTransformIndex by one. Panel rejected and all 72 independent birth rows preserved.',
 '- Default wrapper invokes new test. Focused --pruning-only --pruning-part=valid|dependency|iterative|all is not publication certification. Removed only the two obsolete global-table rejection blocks; old positive, branch, grouping, education, acquisition, and other gates retained pending actual equivalence.',
 '- Previous resource and source tests were not rerun. Existing performance CI 48448268264 completed failure; no duplicate dispatch. Main and Pages unchanged at check. Shared ledger and workflow unchanged.',
 '',
 '## Next',
 'Recheck remote heads and existing CI. Highest remaining blocker: replace old initial zero-completion/default grouping checks with the current source-admission vs live-replay contract; then migrate branch tamper to archived branch panel and remaining positive/education/acquisition/depth checks. Preserve historical assertions until equivalent tested. Do not rerun unchanged pruning cases independently. Full mandatory gate and A adoption required before operating deployment.',
 ''
].join('\n');
const ev=new Map([[ep+prefix+'contract.mjs',store(test)],[ep+prefix+'fixture.mjs',store(fixture)],[ep+prefix+'all-result.json',store(raw)],[ep+prefix+'stage-result.json',store(Buffer.from(JSON.stringify(meta,null,2)+'\n'))],[ep+prefix+'stage.md',store(Buffer.from(report))],[ep+prefix+'stage.mjs',store(fs.readFileSync(prefix+'stage.mjs'))]]);
const evidence=prepare(c,ev,'C: record actual current pruning gate migration and next mandatory contracts');
assert.equal(pin(evidence.tree,'docs/parallel-development/ledger.json'),pin(c,'docs/parallel-development/ledger.json'));assert.deepEqual(refs(),before);
console.log(JSON.stringify({ok:true,candidate:candidate.commit,tree:candidate.tree,evidence:evidence.commit,evidenceTree:evidence.tree,changedPaths:Object.fromEntries(changes),evidencePaths:Object.fromEntries(ev),syntaxPassed:true,fullGatePassed:false,productionPublished:false}));
