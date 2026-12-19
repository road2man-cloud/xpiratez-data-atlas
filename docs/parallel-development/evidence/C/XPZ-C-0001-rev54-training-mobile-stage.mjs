import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-training-mobile-',old='6dcb83e0545459e8388cf1420f0151ec443245ea',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const css='public/branch-soldier-atlas-table.css',html='public/soldiers/modern/index.html',gate='tools/check-soldier-modern-comparison-contract.mjs',wrapper='tools/check-soldier-modern-browser.mjs';
edit(css,s=>rep(s,'.route-table-active #originTable th.sticky-body{left:auto;z-index:4}', '.route-table-active #originTable th.sticky-body{left:auto;z-index:4;min-width:85px;width:85px;max-width:85px}'));
edit(html,s=>rep(s,'branch-soldier-atlas-table.css?v=xpz-c-whole-candidate-54-10-graph1','branch-soldier-atlas-table.css?v=xpz-c-whole-candidate-54-10-mobile1'));
edit(gate,s=>{
 const a=s.indexOf('async function verifyMobile(page){'),b=s.indexOf('export async function checkSoldierComparison',a);assert(a>=0&&b>a);
 s=s.slice(0,a)+`async function verifyMobile(page){
 const mobile=[],shell=page.locator('#originTableScroll');
 const stable=()=>page.locator('#originTable tbody tr[data-career-status="birth"]').evaluateAll(rs=>rs.map(r=>({key:r.dataset.routeKey,stats:[...r.querySelectorAll('td.num')].map(x=>x.textContent)})));
 const original=await stable();assert(original.length>0);
 for(const width of [320,390,620,640,641,1000]){
  await page.setViewportSize({width,height:844});
  await page.locator('#scrollStatsRight').scrollIntoViewIfNeeded();await shell.evaluate(e=>e.scrollTo({left:0,top:0,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('#originTableScroll').scrollLeft<=2);
  const measure=()=>page.evaluate(()=>{
   const t=document.querySelector('#originTable'),s=document.querySelector('#originTableScroll'),row=t.querySelector('tbody tr[data-career-status="birth"]');
   const cell=(e)=>({width:e.getBoundingClientRect().width,left:e.getBoundingClientRect().left,position:getComputedStyle(e).position,display:getComputedStyle(e).display});
   return {viewport:innerWidth,pageWidth:document.documentElement.scrollWidth,table:t.getBoundingClientRect().width,tableDisplay:getComputedStyle(t).display,panel:s.clientWidth,scroll:s.scrollLeft,select:cell(row.querySelector('.sticky-select')),origin:cell(row.querySelector('.sticky-origin')),originHead:cell(t.querySelector('th.sticky-origin')),body:cell(row.querySelector('.sticky-body')),bodyHead:cell(t.querySelector('th.sticky-body')),bodyWidths:[...t.querySelectorAll('tbody td.sticky-body')].map(e=>e.getBoundingClientRect().width),status:cell(row.querySelector('td:nth-child(4)')),statCount:row.querySelectorAll('td.num').length};
  });
  const before=await measure(),small=width<=640,expectedOrigin=small?110:150,expectedBody=small?85:102;
  assert.equal(before.viewport,width);assert(before.pageWidth<=width+1&&before.table>before.panel&&before.tableDisplay==='table',JSON.stringify(before));
  assert.equal(before.origin.position,'sticky');assert.equal(before.originHead.position,'sticky');assert.equal(before.origin.display,'table-cell');assert.equal(before.originHead.display,'table-cell');
  assert(Math.abs(before.origin.width-expectedOrigin)<=1,JSON.stringify(before));assert(Math.abs(before.body.width-expectedBody)<=1&&Math.abs(before.bodyHead.width-expectedBody)<=1&&before.bodyWidths.every(n=>Math.abs(n-expectedBody)<=1),JSON.stringify(before));assert.equal(before.body.position,small?'static':'sticky');assert.equal(before.select.position,'sticky');assert.equal(before.status.display,'table-cell');assert(before.statCount>=13);
  await page.locator('#scrollStatsRight').click();await page.waitForFunction(()=>document.querySelector('#originTableScroll').scrollLeft>=200,null,{timeout:8000});const after=await measure();
  assert(Math.abs(after.origin.left-before.origin.left)<=2&&Math.abs(after.originHead.left-before.originHead.left)<=2&&Math.abs(after.select.left-before.select.left)<=2,JSON.stringify({before,after}));
  if(small)assert(after.body.left<before.body.left-100);else assert(Math.abs(after.body.left-before.body.left)<=2);
  await page.locator('#scrollStatsLeft').click();await page.waitForFunction(()=>document.querySelector('#originTableScroll').scrollLeft<=2,null,{timeout:8000});const returned=await measure();
  assert(Math.abs(returned.origin.left-before.origin.left)<=2&&Math.abs(returned.body.left-before.body.left)<=2);assert.deepEqual(await stable(),original);
  mobile.push({width,before,after,returned});
 }
 return mobile;
}
`+s.slice(b);
 s=s.replaceAll('620px/390px actual sticky header and origin, horizontal scroll confined to table, read-only UI','Six viewport widths: exact header/body sizing, sticky origin, bidirectional scroll, immutable stats').replaceAll('620px and 390px scroll button delta and sticky origin/header','Six viewport widths: exact header/body sizing, sticky origin, bidirectional scroll, immutable stats');
 return s;
});
edit(wrapper,s=>{
 const a=s.indexOf(" await page.goto(url('trainings/?training=STR_BASIC_FIREARMS_TRAINING'));"),b=s.indexOf(" await page.goto(url('captains/'));",a);assert(a>0&&b>a);assert(s.slice(a,b).includes('closeResearchDialog')&&s.slice(a,b).includes('stickySum')&&s.slice(a,b).includes('scrollStatsRight'));
 s=s.slice(0,a)+" // Basic firearms redirect and joint chronology are mandatory in checkAcquisitionGraph. Current real comparison mobile layout is mandatory below.\n const {checkSoldierComparison}=await import('./check-soldier-modern-comparison-contract.mjs');\n const mobile=await checkSoldierComparison(browser,{base,part:'mobile'});assert.equal(mobile.cases.mobile.length,6);\n"+s.slice(b);
 return s;
});
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: apply verified mobile body header width and migrate legacy training/mobile selectors\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_TRAINING_MOBILE_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
