import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-clone-live-fast-',old='514454b3c40e9d0a00a3bc9a0aa5ba22ccd7c6c1',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const entry='public/soldiers/modern/comparison-main.js',reader='public/soldiers/modern/origin-score-reference.js',chort='public/soldiers/modern/chort-archive-reference.js',career='public/branch-soldier-atlas-career.js',html='public/soldiers/modern/index.html',token='xpz-c-whole-candidate-54-10-direct-replay1';
edit(entry,s=>{
 s=rep(s,"   if(!(record.candidates||[]).length){\n    const gates=record.researchBottlenecks;","   if(!(record.candidates||[]).length&&(record.unresolved!=null||record.bottleneckHash!=null||record.researchBottlenecks?.length)){\n    const gates=record.researchBottlenecks;");
 s=rep(s,'origin-score-reference.js?v=xpz-c-whole-candidate-54-10-unresolved1','origin-score-reference.js?v='+token);
 s=rep(s,'chort-archive-reference.js?v=xpz-c-whole-candidate-54-10-chort-alternatives1','chort-archive-reference.js?v='+token);
 s=rep(s,'branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-pruning-link1','branch-soldier-atlas-career.js?v='+token);
 return s;
});
edit(reader,s=>{
 s=rep(s,"     detail.append(el('p','시술 순서:", "     const openReplay=el('a','현재 시간순 상세 바로 열기');openReplay.dataset.originScoreDirectReplay=r.key;openReplay.href='./?'+new URLSearchParams({q:r.key,origin:r.origin,body:r.body,careerClass:'ordinary',routeStatus:'all',routeReplay:'1'})+'#originMaxima';\n     detail.append(el('p','시술 순서:");
 s=rep(s,"||'없음'),'fine'),a,el('p','사전 완료 연구 0개로", "||'없음'),'fine'),a,document.createTextNode(' · '),openReplay,el('p','사전 완료 연구 0개로");
 return s;
});
edit(chort,s=>{
 s=rep(s,"   const links=el('div');links.className='origin-score-actions';links.append(route,prune,groupPrune,ordinary);","   const direct=el('a','현재 시간순 상세 바로 열기');direct.dataset.chortArchiveDirectReplay=r.key;direct.href=url({q:r.key,origin:r.origin,body,careerClass:'chort',routeStatus:'all',routeReplay:'1'},'#originMaxima');\n   const links=el('div');links.className='origin-score-actions';links.append(route,direct,prune,groupPrune,ordinary);");
 return s;
});
edit(career,s=>{
 s=rep(s," const directTraining=params.get('trainingDetail');if(directTraining)showTrainingResearch(directTraining);",` const directTraining=params.get('trainingDetail');if(directTraining)showTrainingResearch(directTraining);
 else if(params.get('routeReplay')==='1'){
  // Explicit one-shot opt-in: only open an exact validated historical witness,
  // never a fuzzy match, another origin, a production hint or a birth row.
  const requested=params.get('q'),origin=params.get('origin'),body=params.get('body'),scope=params.get('careerClass');
  const exact=legacy.filter(r=>r.originWitness&&r.key===requested&&r.origin===origin&&r.body===body&&scope===(r.body===CHORT_BODY?'chort':'ordinary'));
  const consumed=new URL(location.href);consumed.searchParams.delete('routeReplay');history.replaceState(null,'',consumed.pathname+consumed.search+consumed.hash);
  if(exact.length===1&&params.get('routeStatus')==='all'&&$('q').value===requested&&!$('researchDialog').open)void showResearch(exact[0]);
  else $('status').append(document.createTextNode(' · 직접 재생 요청과 등록 원본 불일치: 자동 열기 생략'));
 }`);
 return s;
});
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-unresolved1','comparison-main.js?v='+token));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: open exact archived ordinary and Chort chronology directly from references\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_CLONE_LIVE_FAST_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
