import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-chort-pruning-link-',old='25e471fabdc226f2b8d4ec1f2bb64f7bd748f273',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const route='public/branch-soldier-atlas-career.js',entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',chort='public/soldiers/modern/chort-readiness.js',chortHtml='public/soldiers/modern/chort-readiness.html',chortTest='tools/check-soldier-chort-reference-contract.mjs',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-chort-pruning-link-contract.mjs',token='xpz-c-whole-candidate-54-10-pruning-link1';
edit(route,s=>{
 s=rep(s,'loadNormalized=null}){','loadNormalized=null,openPruningEvidence=null}){');
 s=rep(s,'function displayRow(r,f){',`function appendPruningEntry(host,r){
 if(!openPruningEvidence||!r.origin||!(r.birthOnly||r.originWitness))return;
 const b=el('button','등록 훈련 생략 근거','small');b.type='button';b.dataset.pruningEntry='';
 b.onclick=()=>void openPruningEvidence({origin:r.origin,target:r.body==='STR_SOLDIER_CHORT'?'chort':'origin',candidate:r.originWitness?.id||''});host.append(b);
}
function displayRow(r,f){`);
 s=rep(s,' tr.append(td);return tr;\n}\n;',' appendPruningEntry(td,r);tr.append(td);return tr;\n}\n;');
 s=rep(s,"td.append(b);td.title=r.id;filled=true;break;}if(r.birthOnly){td.textContent='출생 프로필 원본';filled=true;break;}","td.append(b);appendPruningEntry(td,r);td.title=r.id;filled=true;break;}if(r.birthOnly){td.textContent='출생 프로필 원본';appendPruningEntry(td,r);filled=true;break;}");
 return s;
});
edit(entry,s=>{
 s=rep(s,'branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-graph1','branch-soldier-atlas-career.js?v='+token);
 const a=s.indexOf(" const table=mountRouteTable("),b=s.indexOf(" // Historical body maxima",a);assert(a>0&&b>a);assert(s.slice(a,b).includes("const proofPanel="));
 s=s.slice(0,a)+` const proofPanel=$('routePruningEvidence');let proofPromise=null,focusGeneration=0;
 const loadProof=()=>{
  if(proofPromise)return proofPromise;
  if(!proofPanel.open||proofPanel.dataset.pruningStatus!=='idle')return Promise.resolve();
  proofPanel.dataset.pruningStatus='loading';
  proofPromise=(async()=>{try{const m=await import('./route-pruning-evidence.js?v=xpz-c-whole-candidate-54-10');await m.loadPruningEvidence(proofPanel,{modern,catalog,report:archive.pruningSource,rows:archive.rows});}catch(error){proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='훈련 생략 근거 표시 중단: '+error.message;}})();
  return proofPromise;
 };
 async function openPruningEvidence({origin,target,candidate=''}){
  const profile=modern.profiles.find(p=>p.id===origin);
  if(!profile||!['origin','chort'].includes(target))return;
  const generation=++focusGeneration;proofPanel.open=true;await loadProof();if(generation!==focusGeneration||proofPanel.dataset.pruningStatus!=='validated')return;
  const host=$('routePruningEvidenceContent'),groups=[...host.querySelectorAll('details[data-pruning-origin]')];
  const selected=groups.find(g=>g.dataset.pruningOrigin===origin&&g.dataset.pruningTarget===target);
  for(const g of groups)g.open=g===selected;
  let count=0;
  for(const li of host.querySelectorAll('[data-pruning-proof]')){
   const match=!!selected&&selected.contains(li)&&(!candidate||li.dataset.sourceCandidate===candidate);
   if(match){li.dataset.pruningMatch='true';count++;}else delete li.dataset.pruningMatch;
  }
  let focus=host.querySelector('[data-pruning-focus]');if(!focus){focus=document.createElement('p');focus.dataset.pruningFocus='true';focus.tabIndex=-1;host.prepend(focus);}
  focus.dataset.origin=origin;focus.dataset.target=target;focus.dataset.candidate=candidate;focus.dataset.matches=String(count);
  focus.textContent=(profile.sourceKoName||origin)+' · '+(target==='chort'?'코르트 별도 경로':'일반 출생 경로')+(candidate?' · 등록 후보 '+candidate:'')+' · '+(count?'해당 생략 근거 '+count+'건':'해당 범위에 등록 생략 근거 없음 (불가능 판정 아님)');
  focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest'});
 }
 if($('originMaxima').dataset.validation==='validated'&&archive.pruningSource){
  proofPanel.addEventListener('toggle',loadProof);
  if(location.hash==='#routePruningEvidence'){proofPanel.open=true;void openPruningEvidence({origin:params.get('pruningOrigin'),target:params.get('pruningTarget')});}
  void loadProof();
 }else{proofPanel.dataset.pruningStatus='rejected';$('routePruningEvidenceContent').textContent='출생 원본 검증 실패: 근거 표시 차단';}
 const table=mountRouteTable({modern,catalog,registry,isActive:()=>true,group:()=> 'routes',legacyRows:()=>archive.rows,initialErrors:archive.errors,loadNormalized,openPruningEvidence});
`+s.slice(b);
 return s;
});
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-graph1','comparison-main.js?v='+token));
edit(chort,s=>rep(s,"대표 경로 현재 재생 확인</a></li>').join('');","대표 경로 현재 재생 확인</a> · <a data-chort-pruning-link=\"'+escape(s.id)+'\" href=\"'+escape('./?'+new URLSearchParams({routeStatus:'birth',pruningOrigin:s.id,pruningTarget:'chort'})+'#routePruningEvidence')+'\">등록 훈련 생략 근거</a></li>').join('');"));
edit(chortHtml,s=>rep(s,'chort-readiness.js?v=xpz-c-whole-candidate-54-10-chort1','chort-readiness.js?v='+token));
edit(chortTest,s=>rep(s,'li[data-witness-origin="manufacture:STR_THEBAN_ASSAULT_CLONE"] a\').click();','li[data-witness-origin="manufacture:STR_THEBAN_ASSAULT_CLONE"] a[data-chort-witness]\').click();'));
edit(wrapper,s=>{
 const calls=" const {checkChortPruningLink}=await import('./check-chort-pruning-link-contract.mjs');\n await checkChortPruningLink(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--acquisition-graph-only')){"," }else if(process.argv.includes('--chort-pruning-link-only')){\n"+calls+"\n  console.log('Focused source-bound Chort pruning navigation only; NOT full publication certification.');\n }else if(process.argv.includes('--acquisition-graph-only')){");
 s=rep(s," await checkAcquisitionGraph(browser,{base});\n const page=await browser.newPage"," await checkAcquisitionGraph(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 return s;
});
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: connect source-scoped Chort pruning proof from readiness and comparison rows\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_CHORT_PRUNING_LINK_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
