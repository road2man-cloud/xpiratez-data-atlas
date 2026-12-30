import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-unresolved-origin-fast-',old='e7180f4cb80ccf35681d01c6161d35d58d4df69c',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const entry='public/soldiers/modern/comparison-main.js',reader='public/soldiers/modern/origin-score-reference.js',html='public/soldiers/modern/index.html',wrapper='tools/check-soldier-modern-browser.mjs',token='xpz-c-whole-candidate-54-10-unresolved1';
edit(entry,s=>{
 s=rep(s,'const errors=[],rows=evidenceOnly?', 'const unresolvedByOrigin=new Map();\n const errors=[],rows=evidenceOnly?');
 s=rep(s,"   const profile=profiles.get(record.profileId),growthByOrder=new Map();",`   const profile=profiles.get(record.profileId),growthByOrder=new Map();
   if(!(record.candidates||[]).length){
    const gates=record.researchBottlenecks;
    if(!Array.isArray(gates)||!gates.length||gates.some(g=>typeof g?.id!=='string'||!g.id||typeof g.kind!=='string'||!g.kind||typeof g.reason!=='string'||!g.reason))throw Error('미확보 출생처 병목 근거 누락: '+record.profileId);
    if(record.bottleneckHash!==await hashJSON({profileId:record.profileId,unresolved:record.unresolved,gates}))throw Error('미확보 출생처 병목 지문 불일치: '+record.profileId);
    unresolvedByOrigin.set(record.profileId,{unresolved:record.unresolved||null,gates,bottleneckHash:record.bottleneckHash});
   }`);
 s=rep(s,'return {rows,errors,sourceVerified,archiveIntegrityVerified,pruningSource,archiveCandidateCount,archiveStatVerified};','return {rows,errors,sourceVerified,archiveIntegrityVerified,pruningSource,archiveCandidateCount,archiveStatVerified,unresolvedByOrigin};');
 s=rep(s,'origin-score-reference.js?v=xpz-c-whole-candidate-54-10-poltergeist1','origin-score-reference.js?v='+token);
 return s;
});
edit(reader,s=>{
 s=rep(s,"   const heading=el('p',x?name(p.soldierType)+' → '+name(r.body)+' · 등록 시술 '+r.order.length+'회':'완결 연구 경로 미확보 — 영구 불가능 판정 아님');","   const heading=el('p',x?name(p.soldierType)+' → '+name(r.body)+' · 등록 시술 '+r.order.length+'회':excluded.length?'일반 등록 연구 경로 미확보 — 코르트 별도 원장 있음':'완결 연구 경로 미확보 — 영구 불가능 판정이 아닙니다');");
 s=rep(s,'table.append(thead,tbody);shell.append(table);detail.replaceChildren(heading,shell);',`table.append(thead,tbody);shell.append(table);detail.replaceChildren(heading,shell);
    if(!x&&!rows.length){
     const missing=el('section');missing.dataset.originUnresolved=p.id;
     const source=archive.unresolvedByOrigin?.get(p.id);
     missing.dataset.bottleneckStatus=source?'record-hash-verified':excluded.length?'chort-only':'not-recorded';
     missing.append(el('p','현재 확인된 출생 수치만 표시합니다. 등록 잠정·성장캡·실제 달성 값은 미확보 상태로 남습니다.','fine'));
     if(source){
      missing.dataset.bottleneckHash=source.bottleneckHash;
      missing.append(el('h3','추가 확인이 필요한 상위 연구·이벤트 근거'));
      const node=id=>{const a=el('a',name(id)+' ('+id+')');a.dataset.unresolvedSource=id;
       a.href=modern.researchRules?.[id]?'../../research-v2/?'+new URLSearchParams({id}):'../../search/?'+new URLSearchParams({q:id});return a;};
      if(typeof source.unresolved?.id==='string'&&source.unresolved.id){const first=el('p','최초 기록된 미해결 조건: ');first.append(node(source.unresolved.id));if(source.unresolved.reason)first.append(document.createTextNode(' · '+source.unresolved.reason));missing.append(first);}
      const list=el('ul');
      for(const g of source.gates){const li=el('li');li.dataset.unresolvedKind=g.kind;li.append(node(g.id),document.createTextNode(' · '+g.kind+' · '+g.reason));if(g.neededItem)li.append(document.createTextNode(' · 표본 '),node(g.neededItem));list.append(li);}
      missing.append(list,el('p','기록된 병목의 지문이 일치합니다. 실제 공급·이벤트 발생 또는 현재 재생에서 최초로 실패하는 조건임을 인증하지 않습니다. 미확보는 영구 불가능 판정이 아닙니다.','fine'));
     }else if(!excluded.length){missing.append(el('p','상위 연구·이벤트 병목 원장 미연결 — 확인되지 않은 원인을 추정하지 않습니다.','fine'));}
     detail.append(missing);
    }`);
 return s;
});
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-chort-alternatives1','comparison-main.js?v='+token));
edit(wrapper,s=>{
 const a=s.indexOf(' const pending=expectedReport.records.find(r=>!r.candidates.length);'),b=s.indexOf(" // Basic firearms redirect",a);assert(a>0&&b>a);
 s=s.slice(0,a)+` const pending=expectedReport.records.find(r=>!r.candidates.length);
 if(pending){
  const panel=page.locator('#originScoreReference');
  if(!await panel.evaluate(e=>e.open))await panel.locator(':scope > summary').click();
  await page.waitForFunction(()=>document.querySelector('#originScoreReference')?.dataset.originScoreStatus==='loaded',null,{timeout:90000});
  await panel.locator('#originScoreOrigin').selectOption(pending.profileId);
  const detail=panel.locator('[data-origin-score-detail]'),missing=detail.locator('[data-origin-unresolved]');
  assert.equal(await detail.getAttribute('data-provisional-total'),'');assert.equal(await detail.getAttribute('data-growth-total'),'');
  assert.equal(await detail.locator('[data-origin-score-route]').count(),0);
  assert.equal(await missing.getAttribute('data-bottleneck-status'),'record-hash-verified');
  assert.equal(await missing.getAttribute('data-bottleneck-hash'),pending.bottleneckHash);
  assert((await missing.innerText()).includes('영구 불가능 판정이 아닙니다'));
  assert((await missing.innerText()).includes('상위 연구·이벤트 근거'));
  assert.deepEqual(await missing.locator('li [data-unresolved-source]').evaluateAll(xs=>xs.map(x=>x.dataset.unresolvedSource)),pending.researchBottlenecks.flatMap(g=>[g.id,...(g.neededItem?[g.neededItem]:[])]));
 }else console.log('SKIP empty-origin conditional UI: no empty candidate records in this archive');
`+s.slice(b);
 return s;
});
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: retain unresolved origin bottleneck evidence in current score detail\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_UNRESOLVED_ORIGIN_FAST_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
