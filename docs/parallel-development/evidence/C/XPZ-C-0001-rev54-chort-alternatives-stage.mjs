import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-chort-alternatives-',old='ce5c9d3fa89851e9168cc544f0d728b2040d8685',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',chort='public/soldiers/modern/chort-readiness.js',chortHtml='public/soldiers/modern/chort-readiness.html',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-chort-alternatives-contract.mjs',reader='public/soldiers/modern/chort-archive-reference.js',token='xpz-c-whole-candidate-54-10-chort-alternatives1';
edit(entry,s=>{
 s=rep(s,"  $('originScoreReference').dataset.originScoreStatus='rejected';","  $('chortArchiveReference').dataset.chortArchiveStatus='rejected';$('chortArchiveReference').querySelector('[data-chort-archive-content]').textContent='출생 원본 검증 실패: 코르트 등록 경로 표시 차단';\n  $('originScoreReference').dataset.originScoreStatus='rejected';");
 s=rep(s," const scoreReference=$('originScoreReference');",` const chortReference=$('chortArchiveReference');
 const loadChortReference=async()=>{
  if(!chortReference.open||chortReference.dataset.chortArchiveStatus!=='idle')return;
  chortReference.dataset.chortArchiveStatus='loading';
  try{const m=await import('./chort-archive-reference.js?v=${token}');m.mountChortArchiveReference(chortReference,{modern,catalog,registry,archive,initialOrigin:params.get('origin'),initialCandidate:params.get('q'),openPruningEvidence});}
  catch(error){chortReference.dataset.chortArchiveStatus='rejected';chortReference.querySelector('[data-chort-archive-content]').textContent='코르트 등록 원장 표시 중단: '+error.message;}
 };
 chortReference.addEventListener('toggle',loadChortReference);
 if(location.hash==='#chortArchiveReference')chortReference.open=true;
 void loadChortReference();
 const scoreReference=$('originScoreReference');`);
 return s;
});
edit(html,s=>rep(rep(s,'<details class="card" id="educationReference"','<details class="card" id="chortArchiveReference" data-chort-archive-status="idle"><summary>코르트 별도 등록 육성 경로 · 12종 능력치와 대안 (과거 원장)</summary><div data-chort-archive-content aria-live="polite">펼치면 원본 지문이 검증된 코르트 등록 후보를 비교합니다.</div></details>\n<details class="card" id="educationReference"'),'comparison-main.js?v=xpz-c-whole-candidate-54-10-poltergeist1','comparison-main.js?v='+token));
edit('public/soldiers/modern/origin-score-reference.css',s=>s.trimEnd()+'\n#chortArchiveReference,#chortArchiveReference [data-chort-archive-content],#chortArchiveReference [data-chort-archive-detail]{min-width:0;max-width:100%;overflow-wrap:anywhere}\n#chortArchiveReference label{display:grid;gap:5px;margin:10px 0;min-width:0;max-width:100%}\n#chortArchiveReference select{box-sizing:border-box;min-width:0;width:100%;max-width:100%;text-overflow:ellipsis}\n#chortArchiveReference .origin-score-scroll{max-width:100%;overflow:auto;border:1px solid #405573;border-radius:5px}\n#chortArchiveReference .origin-score-scroll table{min-width:100%;width:max-content;table-layout:auto}\n#chortArchiveReference .origin-score-scroll th,#chortArchiveReference .origin-score-scroll td{display:table-cell;position:static;padding:6px 9px;white-space:nowrap;text-align:right}\n#chortArchiveReference .origin-score-scroll th:first-child{text-align:left}\n#chortArchiveReference .origin-score-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}\n#chortArchiveReference .origin-score-actions>*{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}\n');
changes.set(html,Buffer.from(rep(changes.get(html).toString(),'origin-score-reference.css?v=xpz-c-whole-candidate-54-10-score1','origin-score-reference.css?v='+token)));
edit(chort,s=>rep(s,"등록 훈련 생략 근거</a></li>').join('');","등록 훈련 생략 근거</a> · <a data-chort-alternatives-link=\"'+escape(s.id)+'\" href=\"'+escape('./?'+new URLSearchParams({routeStatus:'birth',origin:s.id,careerClass:'ordinary'})+'#chortArchiveReference')+'\">등록 코르트 대안 비교</a></li>').join('');"));
edit(chortHtml,s=>rep(s,'chort-readiness.js?v=xpz-c-whole-candidate-54-10-pruning-link1','chort-readiness.js?v='+token));
edit(wrapper,s=>{
 const calls=" const {checkChortAlternatives}=await import('./check-chort-alternatives-contract.mjs');\n await checkChortAlternatives(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--poltergeist-route-only')){"," }else if(process.argv.includes('--chort-alternatives-only')){\n"+calls+"\n  console.log('Focused historical Chort alternatives and scoped pruning navigation only; NOT full publication certification.');\n }else if(process.argv.includes('--poltergeist-route-only')){");
 s=rep(s," await checkPoltergeistRoute(browser,{base});\n const page=await browser.newPage"," await checkPoltergeistRoute(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 const a=s.indexOf(" await page.locator('#chortTarget [data-open-shared-candidate]').first().click();"),b=s.indexOf(" // Poltergeist exact archived",a);assert(a>0&&b>a);assert(s.slice(a,b).includes('data-dependency-proof')&&s.slice(a,b).includes('data-education-endgame')&&s.slice(a,b).includes('2131-point'));
 s=s.slice(0,a)+" // Independent Chort-only candidates, actual alternative navigation, ordinary scope and proof groups are mandatory in checkChortAlternatives; existing source and scoped pruning contracts remain mandatory.\n"+s.slice(b);
 const d=s.indexOf(" await page.locator('#search').fill('event:STR_MRSHAN_FIGHTER_EVENT');"),e=s.indexOf(" // Equal-total/different-vector",d);assert(d>0&&e>d);assert(s.slice(d,e).includes('data-iterative-proof')&&s.slice(d,e).includes('원래 시술 4 → 2단계'));
 s=s.slice(0,d)+" // Mrshan double-omission count, actual expanded proof and ordinary exclusion remain mandatory in checkSoldierPruning, checkChortPruningLink and checkChortAlternatives.\n"+s.slice(e);
 return s;
});
changes.set(reader,fs.readFileSync(prefix+'reader.js'));
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: expose independent archived Chort alternatives and exact scoped pruning links\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_CHORT_ALTERNATIVES_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
