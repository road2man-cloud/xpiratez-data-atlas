import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-doll-catgirl-',old='65dc7a4c625dc173da992e0d1d4f5b15bfad7396',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const gate='tools/check-soldier-origin-score-reference-contract.mjs',wrapper='tools/check-soldier-modern-browser.mjs';
edit(gate,s=>{
 s=rep(s,"  await select.selectOption('manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT');await panel.locator('[data-origin-score-pick=\"provisional\"]').click();",`  const reportResponse=await fetch(new URL('data/soldier-origin-candidates.json',base));assert(reportResponse.ok);let report=await reportResponse.json();
  if(report.format==='xpz-origin-report-gzip-v2'){const {gunzipSync}=await import('node:zlib'),{createHash}=await import('node:crypto');const raw=gunzipSync(Buffer.from(report.payload,'base64'));assert.equal(raw.length,report.byteLength);assert.equal(createHash('sha256').update(raw).digest('hex'),report.sha256);report=JSON.parse(raw.toString());}
  const dollId='direct:STR_SOLDIER_DOLL',catId='manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT',doll=source.all[dollId],cat=source.all[catId],records=report.records.filter(r=>[dollId,catId].includes(r.profileId));
  const catRecord=records.find(r=>r.profileId===catId),catBest=catRecord.candidates.find(c=>c.id===catRecord.bestCandidateId);assert(catBest.total>=620&&catBest.researchCount>=627);
  const expectedPeers=await page.evaluate(async ({records,grown})=>{
   const urls=performance.getEntriesByType('resource').map(x=>x.name),url=n=>urls.find(x=>new URL(x).pathname.endsWith('/'+n));
   const {loadRuntime}=await import(url('db-runtime.js')),{DISPLAY_STATS,projectCandidateStats}=await import(url('score-12.js')),{projectCandidateGrowthLimit}=await import(url('score-growth-12.js'));
   const d=await loadRuntime('../../data/soldiers-modern-index.json'),record=records.find(r=>r.profileId==='direct:STR_SOLDIER_DOLL');
   return record.candidates.map(c=>{const p=projectCandidateStats(record,c,d),g=projectCandidateGrowthLimit(record,c,d);return {key:'origin-archive:'+record.profileId+':'+c.id,hash:c.resultHash,depth:c.transforms.length,current:p.total,growth:g.total,same:c.finalSoldierType===grown.body&&g.kind==='conditional-upper-envelope'&&DISPLAY_STATS.every(k=>g.stats[k]===grown.growth.stats[k])};});
  },{records,grown:doll.grown});
  const peers=expectedPeers.filter(x=>x.same);assert.equal(doll.grown.depth,1);assert(peers.some(x=>x.depth>1));assert.equal(Math.min(...peers.map(x=>x.depth)),1);assert.equal(doll.grown.growth.total,doll.provisional.growth.total);
  await select.selectOption(dollId);const detail=panel.locator('[data-origin-score-detail]'),tie=panel.locator('[data-archive-route-tie]');
  assert.equal(await detail.getAttribute('data-route-key'),doll.grown.key);assert.equal(await tie.getAttribute('data-exact-peers'),String(peers.length));assert.equal(await tie.getAttribute('data-metric'),'growth');await tie.locator(':scope > summary').click();
  const longer=peers.find(x=>x.key===doll.provisional.key);assert(longer&&longer.depth===2);const alt=tie.locator('[data-archive-peer="'+longer.key+'"]');assert.equal(await alt.getAttribute('data-depth'),'2');await alt.click();assert.equal(await detail.getAttribute('data-source-hash'),longer.hash);assert.equal(Number(await detail.getAttribute('data-provisional-total')),doll.provisional.current.total);assert.equal(Number(await detail.getAttribute('data-growth-total')),doll.grown.growth.total);
  await panel.locator('[data-origin-score-pick="growth"]').click();assert.equal(await detail.getAttribute('data-route-key'),doll.grown.key);
  await select.selectOption(catId);await panel.locator('[data-origin-score-pick="provisional"]').click();assert(cat.summary.growth>=cat.summary.provisional&&cat.summary.provisional>=660);
  assert.equal(Number(await detail.getAttribute('data-provisional-total')),cat.summary.provisional);assert((await detail.innerText()).includes('전역 최적성: 미증명'));
  const noWitness=report.records.filter(r=>!r.candidates.length).map(r=>r.profileId);assert.deepEqual(noWitness,Object.entries(source.all).filter(([id,r])=>r.count===0&&!report.records.find(x=>x.profileId===id).candidates.length).map(([id])=>id));
  const dollCat={doll:{growth:doll.summary.growth,provisional:doll.summary.provisional,shortCurrent:doll.grown.current.total,shortDepth:1,peers:peers.length,alternate:longer.key},catgirl:{growth:cat.summary.growth,provisional:cat.summary.provisional,mana:cat.provisional.current.stats.mana,rawArchiveTotal:catBest.total,rawResearch:catBest.researchCount},noWitnessOrigins:noWitness};
  `);
 s=rep(s,"poltergeist:source.all['manufacture:STR_POLTERGEIST_EMBODIMENT'].summary,mobile,negative,errors","poltergeist:source.all['manufacture:STR_POLTERGEIST_EMBODIMENT'].summary,dollCat,mobile,negative,errors");
 return s;
});
edit(wrapper,s=>{
 const a=s.indexOf(" const score12=async()=>{"),b=s.indexOf(" console.log('PASS 72 independent origins",a);assert(a>0&&b>a);s=s.slice(0,a)+s.slice(b);
 const d=s.indexOf(" await page.locator('#search').fill('direct:STR_SOLDIER_DOLL');"),e=s.indexOf(" const pending=expectedReport.records.find(r=>!r.candidates.length);",d);assert(d>0&&e>d);assert(s.slice(d,e).includes('시술 1단계')&&s.slice(d,e).includes('catgirlShown.mana,40'));
 s=s.slice(0,d)+" // Doll shorter same-vector and Nekomimi 12-stat/Mana thresholds are checked in the mandatory all-origin score reader contract above.\n"+s.slice(e);
 return s;
});
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: migrate Doll and Nekomimi score assertions into all-origin browser regression\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_DOLL_CATGIRL_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
