import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const old='a10ba0ed45e119816e0b8928d185b5022d580c43',c='d1ec1a5eff9326447780bf3fe66bb5791ea4f13e',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',branch='worker/c-0001-cache-rollout-54-4',prefix='XPZ-C-0001-rev54-body-reference-';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const expected={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),expected);
const html='public/soldiers/modern/index.html',app='public/soldiers/modern/comparison-main.js',wrapper='tools/check-soldier-modern-browser.mjs',module='public/soldiers/modern/body-maxima-reference.js',css='public/soldiers/modern/body-maxima-reference.css',test='tools/check-soldier-body-reference-contract.mjs',token='xpz-c-whole-candidate-54-10-body1';
assert.equal(pin(old,html),'9ee47b2c60ec427796deaf575d5cf9a916e74a81');assert.equal(pin(old,app),'2cdfe6a95ef4bc4adfb930f59d204bd54eaddf3a');assert.equal(pin(old,wrapper),'a2da6d4a7c343e9b94ddc75ccfe3d7f46a5d128c');
function replace(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a);return s.replace(a,b)}
function edit(p,fn){const b=git(['show',old+':'+p]),s=b.toString(),eol=s.includes('\r\n')?'\r\n':'\n';return Buffer.from(fn(s.replaceAll('\r\n','\n')).replaceAll('\n',eol))}
const newHtml=edit(html,s=>{
 s=replace(s,'<link rel="stylesheet" href="../../branch-soldier-atlas-table.css?v=xpz-c-whole-candidate-54-10">','<link rel="stylesheet" href="../../branch-soldier-atlas-table.css?v=xpz-c-whole-candidate-54-10">\n<link rel="stylesheet" href="body-maxima-reference.css?v='+token+'">');
 s=replace(s,'<details class="card" id="integratedCaps">','<details class="card" id="historicalBodyMaxima" data-body-reference-status="idle"><summary>병종별 최고 등록 성장캡 · 과거 원장 (현재 재생·전역 최고 미인증)</summary><p class="scope-note">아래 표는 과거 조건부 육성 경로의 기록입니다. 위의 현재 시간순 재생 비교와 독립적이며, 다른 경로의 상한을 합산하지 않습니다. 수치를 누르면 해당 경로의 현재 재생 비교로 이동합니다.</p><div data-historical-body-content aria-live="polite">펼치면 원본 지문 및 등록 능력치 형식을 확인합니다.</div></details>\n<details class="card" id="integratedCaps">');
 return replace(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-resource2','comparison-main.js?v='+token);
});
const newApp=edit(app,s=>{
 s=replace(s,"  $('registeredResourceReader').dataset.resourceReaderStatus='rejected';","  $('historicalBodyMaxima').dataset.bodyReferenceStatus='rejected';$('historicalBodyMaxima').querySelector('[data-historical-body-content]').textContent='원본 지문 검증 실패: 과거 등록 수치 표시 차단';\n  $('registeredResourceReader').dataset.resourceReaderStatus='rejected';");
 s=replace(s," // Historical registry resource comparison is intentionally independent of"," // Historical body maxima use the same source-bound exploration cache as the live table,\n // but are explicitly not current replay projections. Load the reader only on demand.\n const historical=$('historicalBodyMaxima');\n const loadHistorical=async()=>{\n  if(!historical.open||historical.dataset.bodyReferenceStatus!=='idle')return;\n  historical.dataset.bodyReferenceStatus='loading';\n  try{const m=await import('./body-maxima-reference.js?v="+token+"');await m.mountHistoricalBodyMaxima(historical,{modern,registry,catalog});}\n  catch(error){historical.dataset.bodyReferenceStatus='rejected';historical.querySelector('[data-historical-body-content]').textContent='과거 등록 수치 표시 중단: '+error.message;}\n };\n historical.addEventListener('toggle',loadHistorical);\n if(location.hash==='#historicalBodyMaxima'||params.get('scope')==='reference'&&params.get('group')==='body')historical.open=true;\n void loadHistorical();\n // Historical registry resource comparison is intentionally independent of");
 return s;
});
const newWrapper=edit(wrapper,s=>{
 s=replace(s," }else if(process.argv.includes('--scope-only')){"," }else if(process.argv.includes('--body-reference-only')){\n  const {checkHistoricalBodyMaxima}=await import('./check-soldier-body-reference-contract.mjs');\n  await checkHistoricalBodyMaxima(browser,{base});\n  console.log('Focused historical body reference only; NOT full publication certification.');\n }else if(process.argv.includes('--scope-only')){");
 s=replace(s," await checkSoldierScope(browser,{base});\n const page=await browser.newPage"," await checkSoldierScope(browser,{base});\n const {checkHistoricalBodyMaxima}=await import('./check-soldier-body-reference-contract.mjs');\n await checkHistoricalBodyMaxima(browser,{base});\n const page=await browser.newPage");
 const from=s.indexOf(" await page.goto(url('soldiers/modern/?scope=reference&group=body'));"),to=s.indexOf(" await page.locator('#catalogGrouping').selectOption('routes');",from);assert(from>0&&to>from);const removed=s.slice(from,to);
 assert(removed.includes('bodyCoverage.calculated>=20')&&removed.includes('data-route-total')&&removed.includes('data-body-sort="firing"')&&removed.includes('count(),19'));
 s=s.slice(0,from)+" // Historical body maxima, coherent vectors, 29 bodies and >=20 numerical bodies are now tested against their full source population above.\n await page.goto(url('soldiers/modern/?routeStatus=all'));\n"+s.slice(to);
 assert(s.includes('#fixedOptimumOnly')&&s.includes('#registryCoverage')&&s.includes('wrongBranch'));
 return s;
});
const mod=fs.readFileSync(prefix+'module.js'),style=fs.readFileSync(prefix+'style.css'),gate=fs.readFileSync(prefix+'contract.mjs');
for(const b of [newApp,newWrapper,mod,gate])execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
function updateTree(t,prefix,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');const [mode,type,sha]=h.split(' ');return [n,{mode,type,sha}]})),groups=new Map();for(const [p,h] of entries){const parts=p.slice(prefix.length).split('/'),n=parts[0];if(parts.length===1){assert(!m.has(n)||m.get(n).type==='blob');m.set(n,{mode:m.get(n)?.mode||'100644',type:'blob',sha:h})}else{if(!groups.has(n))groups.set(n,[]);groups.get(n).push([p,h])}}for(const [n,g] of groups){const prior=m.get(n);assert(prior?.type==='tree');m.set(n,{mode:'040000',type:'tree',sha:updateTree(prior.sha,prefix+n+'/',g)})}return input(['mktree','-z','--missing'],[...m].map(([n,e])=>e.mode+' '+e.type+' '+e.sha+'\t'+n+'\0').join(''))}
const changes=new Map([[html,store(newHtml)],[app,store(newApp)],[wrapper,store(newWrapper)],[module,store(mod)],[css,store(style)],[test,store(gate)]]);
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',changes);
assert.deepEqual(git(['diff-tree','--no-commit-id','--name-only','-r','-z',old,tree]).toString().split('\0').filter(Boolean).sort(),[...changes.keys()].sort());
for(const [p,h] of changes)assert.equal(pin(tree,p),h);
for(const p of ['docs/parallel-development/ledger.json','.github/workflows/pages.yml','public/data/branch-soldier-results.json.gz','public/branch-soldier-atlas-career.js','public/branch-soldier-atlas-career-core.js','public/branch-soldier-atlas-table-core.js','tools/check-soldier-scope-contract.mjs','tools/check-soldier-pruning-contract.mjs'])assert.equal(pin(tree,p),pin(old,p));
const candidate=input(['commit-tree',tree,'-p',old],'C: restore explicitly historical body maxima with single-route provenance and mandatory browser gate\n');
assert.equal(txt('rev-parse',candidate+'^'),old);assert.deepEqual(refs(),expected);
const stage={schema:'XPZ_C_REV54_BODY_REFERENCE_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(changes),token,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false,refs:expected};
fs.writeFileSync(prefix+'stage-result.json',JSON.stringify(stage,null,2)+'\n');console.log(JSON.stringify(stage));
