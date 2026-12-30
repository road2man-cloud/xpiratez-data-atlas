import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-clone-route-',old='acf48345506f3842897070908b41866ea7189445',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const score='public/soldiers/modern/origin-score-reference.js',entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-clone-route-reference-contract.mjs',token='xpz-c-whole-candidate-54-10-route-reference1';
edit(score,s=>{
 s=rep(s,"import {preferredOriginCandidate} from './origin-route-tiebreak.js';","import {preferredOriginCandidate,routeTieEvidence} from './origin-route-tiebreak.js';");
 s=rep(s,"const byOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),keys=new Set();","const byOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),excludedByOrigin=new Map(modern.profiles.map(p=>[p.id,[]])),keys=new Set();");
 s=rep(s,"if(r.body==='STR_SOLDIER_CHORT')continue;","if(r.body==='STR_SOLDIER_CHORT'){excludedByOrigin.get(r.origin).push(r);continue;}");
 s=rep(s,"out.append(summary,el('p','잠정 최고와 성장캡 최고는 서로 다른 등록 경로일 수 있습니다. 아래 상세표는 반드시 하나의 선택 경로만 비교합니다.','fine'));",`out.append(summary,el('p','잠정 최고와 성장캡 최고는 서로 다른 등록 경로일 수 있습니다. 아래 상세표는 반드시 하나의 선택 경로만 비교합니다.','fine'));
   const excluded=excludedByOrigin.get(p.id),longestDepth=rows.length?Math.max(...rows.map(x=>x.r.order.length)):null,longest=rows.filter(x=>x.r.order.length===longestDepth);
   const excludedCaps=excluded.filter(x=>valid(x.cap)).map(x=>x.cap.reduce((a,b)=>a+b,0)),excludedCap=excludedCaps.length?Math.max(...excludedCaps):null;
   const coverage=el('section');coverage.dataset.archivedRouteCoverage='true';coverage.dataset.archiveCount=String(rows.length+excluded.length);coverage.dataset.chortExcluded=String(excluded.length);coverage.dataset.chortCap=excludedCap===null?'':String(excludedCap);coverage.dataset.longestDepth=longestDepth===null?'':String(longestDepth);
   coverage.append(el('p','등록 원장 '+fmt(rows.length+excluded.length)+'개 · 일반 '+fmt(rows.length)+'개 · 코르트 별도 '+fmt(excluded.length)+'개'+(excludedCap===null?'':' (이 출생처의 별도 등록 조건부 상한 '+fmt(excludedCap)+')')+' · 전체 탐색 및 전역 최대 미인증.','fine'));
   if(excluded.length){const link=el('a','이 출생처의 코르트 원장 별도 확인');link.href='./?'+new URLSearchParams({origin:p.id,body:'STR_SOLDIER_CHORT',careerClass:'chort',routeStatus:'all'})+'#originMaxima';coverage.append(link);}
   out.append(coverage);`);
 s=rep(s,"route.value=keyOf((grown||provisional)?.r);","route.value=keyOf((grown||provisional)?.r);let metric=grown?'growth':'provisional';");
 s=rep(s,"b.onclick=()=>{route.value=x.r.key;safeRenderPath()};","b.onclick=()=>{metric=id;route.value=x.r.key;safeRenderPath()};");
 s=rep(s,"const detail=el('div');detail.dataset.originScoreDetail='true';",`const detail=el('div');detail.dataset.originScoreDetail='true';
   if(longest.length){const label=el('p','등록 일반 경로 최장 '+fmt(longestDepth)+'회 · '+fmt(longest.length)+'개 후보 (현재 재생·전역 최대 미인증)','fine');coverage.append(label);for(const x of longest){const b=el('button','최장 등록 경로 '+x.candidate.id);b.type='button';b.dataset.pickLongest=x.r.key;b.onclick=()=>{metric=x.cap?'growth':'provisional';route.value=x.r.key;safeRenderPath()};coverage.append(b);}}
   const tie=el('details');tie.dataset.archiveRouteTie='true';`);
 s=rep(s,"   }\n   function safeRenderPath()",`    const use=metric==='growth'&&x?.cap?'growth':'provisional';
    const scoreOf=c=>use==='growth'?c.growth?.total:c.display?.total;
    const evidence=x?routeTieEvidence(rows.map(t=>t.candidate),x.candidate,scoreOf,use):{sameVector:[],differentVector:[],equalTotal:[]};
    tie.dataset.metric=use;tie.dataset.exactPeers=String(evidence.sameVector.length);tie.dataset.differentVector=String(evidence.differentVector.length);
    tie.replaceChildren(el('summary',(use==='growth'?'등록 조건부 상한':'등록 잠정 능력치')+' · 동일 최종 병종·12종 벡터 '+fmt(evidence.sameVector.length)+'개 · 합계만 동일 '+fmt(evidence.differentVector.length)+'개'),el('p','선택 경로를 포함한 과거 원장의 비교입니다. 연구·재료·성장 시간 최적화 및 실제 달성은 미인증입니다.','fine'));
    for(const c of evidence.sameVector){const peer=rows.find(t=>t.candidate===c);if(!peer||peer===x)continue;const b=el('button','등록 대안 '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회');b.type='button';b.dataset.archivePeer=peer.r.key;b.onclick=()=>{route.value=peer.r.key;safeRenderPath()};tie.append(b);}
    for(const c of evidence.differentVector){const peer=rows.find(t=>t.candidate===c);if(!peer)continue;const b=el('button','합계만 동일 · '+name(peer.r.body)+' · '+peer.candidate.id+' · 시술 '+peer.r.order.length+'회');b.type='button';b.dataset.archiveDifferentPeer=peer.r.key;b.onclick=()=>{route.value=peer.r.key;safeRenderPath()};tie.append(b);}
   }
   function safeRenderPath()`);
 s=rep(s,"route.onchange=safeRenderPath;\n   out.append(routeLabel,controls,detail);","route.onchange=()=>{metric=map.get(route.value)?.cap?'growth':'provisional';safeRenderPath()};\n   out.append(routeLabel,controls,detail,tie);");
 return s;
});
edit(entry,s=>rep(s,'origin-score-reference.js?v=xpz-c-whole-candidate-54-10-score1','origin-score-reference.js?v='+token));
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-acquisition1','comparison-main.js?v='+token));
edit(wrapper,s=>{
 const calls=" const {checkCloneRouteReference}=await import('./check-clone-route-reference-contract.mjs');\n await checkCloneRouteReference(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--assault-acquisition-only')){"," }else if(process.argv.includes('--clone-route-reference-only')){\n"+calls+"\n  console.log('Focused clone archived route contract only; NOT full publication certification.');\n }else if(process.argv.includes('--assault-acquisition-only')){");
 s=rep(s," await checkAssaultAcquisition(browser,{base});\n const page=await browser.newPage"," await checkAssaultAcquisition(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 const a=s.indexOf(" assert.equal(await page.locator('[data-assault-clone-link]').count(),1);"),b=s.indexOf(" // Direct acquisition, license sources",a);assert(a>0&&b>a);
 assert(s.slice(a,b).includes('data-replayed-max-depth')&&s.slice(a,b).includes('data-exact-peers')&&s.slice(a,b).includes('코르트'));
 s=s.slice(0,a)+" // Current clone filters, archived depth/score/equal-vector alternatives and exact route navigation are checked by checkCloneRouteReference.\n"+s.slice(b);
 return s;
});
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: expose archived clone longest routes and exact 12-stat alternatives in current score reader\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_CLONE_ROUTE_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
