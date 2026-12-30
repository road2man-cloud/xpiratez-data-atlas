import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-poltergeist-route-',old='6e2a88a9d0def540ddea753379d59741deb52de8',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const score='public/soldiers/modern/origin-score-reference.js',entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-poltergeist-route-contract.mjs',token='xpz-c-whole-candidate-54-10-poltergeist1';
edit(score,s=>{
 s=rep(s,"     detail.append(el('p','시술 순서: '+(r.order.map(name).join(' → ')||'없음'),'fine'),a,el('p','사전 완료 연구 0개로 기록된 과거 경로 · 전역 최적성: 미증명','fine'));",`     detail.append(el('p','시술 순서: '+(r.order.map(name).join(' → ')||'없음'),'fine'),a,el('p','사전 완료 연구 0개로 기록된 과거 경로 · 전역 최적성: 미증명','fine'));
     const context=c.campaignContext,free=c.steps.filter(s=>s.type==='freeResearch'&&s.assumeOutcome===true).length;
     const audit=el('details');audit.dataset.archiveCampaign='true';audit.dataset.allowedDifficulties=context.allowedDifficulties.join(',');audit.dataset.sourceHash=c.resultHash;audit.dataset.freeAssumptions=String(free);audit.dataset.contextKind=context.kind;
     audit.append(el('summary','등록 캠페인 조건 · 난이도 '+context.allowedDifficulties.join(', ')+' · 무료 지급 가정 '+fmt(free)+'건'),el('p','과거 원본과 독립 대조된 난이도 공동 조건입니다. 무료 지급 추첨 결과를 가정한 '+fmt(free)+'건은 확정 획득이 아닙니다. 실제 이벤트 발생, 날짜, 자금, 물품 및 전체 재생은 별도입니다.','fine'));
     const list=el('ol');
     for(const e of context.evidence){const li=el('li','행동 #'+(e.at+1)+' · '+name(e.source)+' ('+e.source+')'+(e.script?' · '+e.script:'')+' · 난이도 '+e.minDifficulty+'~'+e.maxDifficulty);li.dataset.campaignStep=String(e.at+1);li.dataset.source=e.source;li.dataset.script=e.script||'';li.dataset.minDifficulty=String(e.minDifficulty);li.dataset.maxDifficulty=String(e.maxDifficulty);list.append(li);}
     audit.append(list);detail.append(audit);`);
 s=rep(s,"선택 경로를 포함한 과거 원장의 비교입니다. 연구·재료·성장 시간 최적화 및 실제 달성은 미인증입니다.","선택 경로를 포함한 과거 원장의 비교입니다. 동일 상한이라도 연구·시술 잠정 합계가 다를 수 있습니다. 연구·재료·시간과 성장에 필요한 시간의 최적화 및 실제 달성은 미인증입니다.");
 s=rep(s,"'등록 대안 '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회'","'등록 대안 '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회 · 잠정 '+fmt(peer.current.total)+' / 상한 '+fmt(peer.cap?.total)");
 s=rep(s,"b.dataset.archivePeer=peer.r.key;b.onclick","b.dataset.archivePeer=peer.r.key;b.dataset.depth=String(peer.r.order.length);b.dataset.provisionalTotal=String(peer.current.total);b.dataset.growthTotal=peer.cap?String(peer.cap.total):'';b.onclick");
 return s;
});
edit(entry,s=>rep(s,'origin-score-reference.js?v=xpz-c-whole-candidate-54-10-route-reference1','origin-score-reference.js?v='+token));
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-pruning-link1','comparison-main.js?v='+token));
edit(wrapper,s=>{
 const calls=" const {checkPoltergeistRoute}=await import('./check-poltergeist-route-contract.mjs');\n await checkPoltergeistRoute(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--chort-pruning-link-only')){"," }else if(process.argv.includes('--poltergeist-route-only')){\n"+calls+"\n  console.log('Focused archived Poltergeist vector and campaign contract only; NOT full publication certification.');\n }else if(process.argv.includes('--chort-pruning-link-only')){");
 s=rep(s," await checkChortPruningLink(browser,{base});\n const page=await browser.newPage"," await checkChortPruningLink(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 const a=s.indexOf(" const poltergeist=expectedReport.records.find("),b=s.indexOf(" await page.locator('#search').fill('event:STR_MRSHAN_FIGHTER_EVENT');",a);assert(a>0&&b>a);assert(s.slice(a,b).includes("STR_ENJOYING_THE_DREAM")&&s.slice(a,b).includes("50,000")&&s.slice(a,b).includes("data-equal-vector-count"));
 s=s.slice(0,a)+" // Poltergeist exact archived 12-stat alternatives, difficulty and current replay: checkPoltergeistRoute; source-scoped omission and dependency costs: checkSoldierPruning.\n"+s.slice(b);
 return s;
});
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: expose selected archive campaign assumptions and equal-growth immediate scores\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_POLTERGEIST_ROUTE_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
