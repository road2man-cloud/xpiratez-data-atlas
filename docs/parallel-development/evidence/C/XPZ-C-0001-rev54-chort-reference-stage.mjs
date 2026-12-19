import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='f79a3a39fc0170f73bba9d8b0eb57970fc7a049c',c='5f6ad6d8f32e23de9b86de627586cb352b42132c',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',prefix='XPZ-C-0001-rev54-chort-reference-';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const expected={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),expected);
const html='public/soldiers/modern/chort-readiness.html',module='public/soldiers/modern/chort-readiness.js',standalone='tools/check-soldier-chort-readiness-browser.mjs',wrapper='tools/check-soldier-modern-browser.mjs',test='tools/check-soldier-chort-reference-contract.mjs',sourceTest='tools/check-soldier-chort-source-contract.mjs',builder='tools/build-soldier-chort-readiness.mjs',snapshot='public/data/soldier-chort-readiness.json',token='xpz-c-whole-candidate-54-10-chort1';
assert.equal(pin(old,html),'99aa34e13ffb2ca7e5b55fa4810b9361d9b3301d');assert.equal(pin(old,module),'9bff7fc4a4bf253a53ec29a4cb26fd3cca3ec265');assert.equal(pin(old,standalone),'7261aef5549e005a4c62fd9b216eebf82b46d91d');assert.equal(pin(old,wrapper),'31079c1a50137634aa9894bb48a6033b0371ca44');
function replace(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a);return s.replace(a,b)}
function edit(p,fn){const b=git(['show',old+':'+p]),s=b.toString(),eol=s.includes('\r\n')?'\r\n':'\n';return Buffer.from(fn(s.replaceAll('\r\n','\n')).replaceAll('\n',eol))}
const newHtml=edit(html,s=>{
 s=replace(s,'<strong>농부 → 코르트</strong>의 성장 상한 2,131은 이론적 비교로 남아 있으며 완전한 시간순 경로가 인증되지 않았습니다.','기존 농부 비교에서 언급된 2,131은 이론적 수치이며 농부의 검증된 경로가 아닙니다. 과거 원장에서는 테베 돌격 클론의 조건부 상한 2,131이 등록되어 있습니다. 현재 엔진의 성공 여부는 별도로 확인합니다.');
 s=replace(s,'<div id="transformGate" class="gate" aria-label="변신 규칙 조건"></div>','<div id="transformGate" class="gate" aria-label="변신 규칙 조건"></div>\n<details><summary>허용 출발 병종 16종</summary><div id="permittedBodies" class="gate" aria-label="허용 출발 병종"></div></details>');
 s=replace(s,'<h2>전체 42개 출생처</h2>','<h2>과거 원장의 코르트 대표 경로</h2>\n<p id="witnessSummary" class="note"></p><ul id="witnessOrigins" class="witness-list"></ul>\n<p class="note">링크는 원본 후보의 정확한 ID와 코르트 전용 필터를 유지합니다. 현재 엔진에서 재생이 미해결일 수 있으며 일반 육성 비교에는 포함하지 않습니다.</p>\n</section>\n<section class="section">\n<h2>전체 42개 출생처</h2>');
 s=replace(s,'.gate span{border:', '.witness-list{padding-left:22px;overflow-wrap:anywhere}.witness-list li{margin:9px 0}.gate span{border:');
 return replace(s,'chort-readiness.js?v=20261106-source-audit-1','chort-readiness.js?v='+token);
});
const newStandalone=edit(standalone,s=>{
 const from=s.indexOf('  const page=await browser.newPage'),to=s.indexOf('}finally{await browser?.close();',from);assert(from>0&&to>from);
 return s.slice(0,from)+"  const {checkChortReference}=await import('./check-soldier-chort-reference-contract.mjs');\n  const {checkChortSource}=await import('./check-soldier-chort-source-contract.mjs');\n  const source=checkChortSource();\n  await checkChortReference(browser,{base,source});\n  console.log('PASS source-backed Chort reference and scoped exact route navigation');\n"+s.slice(to);
});
const newWrapper=edit(wrapper,s=>{
 const from=s.indexOf(" await page.locator('#routePruningEvidence > summary').click();"),to=s.indexOf(' const score12=async()=>{',from);assert(from>0&&to>from);
 const removed=s.slice(from,to);assert(removed.includes('dependencyAudit')&&removed.includes('iterativeAudit')&&removed.includes('expectedSummary.profiles,72')&&removed.includes("const chort=page.locator('#chortTarget")&&removed.includes('2,131'));
 s=s.slice(0,from)+" // Positive/negative pruning checks above verify the same raw kinds and exact 28/25/28 and 4/0 counts.\n // The existing mandatory standalone Chort browser gate now checks source rules, all 61 archived candidates, 42 origins and exact route links.\n const expectedReport=decodeOriginReport(await (await page.request.get(url('data/soldier-origin-candidates.json'))).json());\n const expectedSummary=expectedReport.summary;\n assert.equal(expectedSummary.profiles,72);\n assert((await page.locator('#catalogStatus').innerText()).includes('완결 조합'));\n assert.equal(await page.locator('#originTable tbody tr[data-career-status=\"birth\"]').count(),72);\n assert.equal(await page.locator('#originTable thead th').count(),35);\n"+s.slice(to);
 assert(s.includes('#originDetails')&&s.includes('#catalogMetric')&&s.includes('wrongBranch')&&s.includes('#chortTarget [data-open-shared-candidate]'));
 return s;
});
const newBuilder=edit(builder,s=>replace(s,'  sources\n};','  permittedBodies:audit.types.map(b=>({...b,sourceOrigins:audit.origins.filter(o=>o.soldierType===b.id).length})),\n  sources\n};'));
const newSnapshot=fs.readFileSync('XPZ-C-0001-rev54-chort-permitted-snapshot.json');
const oldSnapshot=JSON.parse(git(['show',old+':'+snapshot])),derived=JSON.parse(newSnapshot);const {permittedBodies,...unchanged}=derived;assert.deepEqual(unchanged,oldSnapshot);assert.equal(permittedBodies.length,16);assert.equal(permittedBodies.filter(b=>b.sourceOrigins===0).length,4);assert.equal(permittedBodies.reduce((n,b)=>n+b.sourceOrigins,0),42);
const mod=fs.readFileSync(prefix+'module.js'),gate=fs.readFileSync(prefix+'contract.mjs'),sourceGate=fs.readFileSync('XPZ-C-0001-rev54-chort-source-contract.mjs');
for(const b of [mod,gate,sourceGate,newBuilder,newStandalone,newWrapper])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(prefix.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],prefix+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const changes=new Map([[html,store(newHtml)],[module,store(mod)],[standalone,store(newStandalone)],[wrapper,store(newWrapper)],[test,store(gate)],[sourceTest,store(sourceGate)],[builder,store(newBuilder)],[snapshot,store(newSnapshot)]]);
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',changes);
assert.deepEqual(git(['diff-tree','--no-commit-id','--name-only','-r','-z',old,tree]).toString().split('\0').filter(Boolean).sort(),[...changes.keys()].sort());for(const [p,h] of changes)assert.equal(pin(tree,p),h);
for(const p of ['docs/parallel-development/ledger.json','.github/workflows/pages.yml','public/data/soldier-origin-candidates.json','public/data/soldiers-modern-index.json','public/data/branch-soldier-results.json.gz','public/soldiers/modern/comparison-main.js','public/branch-soldier-atlas-career.js','public/branch-soldier-atlas-career-core.js','tools/check-soldier-scope-contract.mjs','tools/check-soldier-pruning-contract.mjs','tools/check-soldier-body-reference-contract.mjs','tools/check-soldier-origin-reference-contract.mjs'])assert.equal(pin(tree,p),pin(old,p));
const candidate=input(['commit-tree',tree,'-p',old],'C: connect Chort archived representative paths and migrate initial source eligibility gate\n');
assert.equal(txt('rev-parse',candidate+'^'),old);assert.deepEqual(refs(),expected);
const stage={schema:'XPZ_C_REV54_CHORT_REFERENCE_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(changes),token,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false,refs:expected};fs.writeFileSync(prefix+'stage-result.json',JSON.stringify(stage,null,2)+'\n');console.log(JSON.stringify(stage));
