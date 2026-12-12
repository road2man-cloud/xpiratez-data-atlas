import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-assault-acquisition-',old='83a061cf0fd14bb89bdd145f498a43c5ecc94043',branch='worker/c-0001-cache-rollout-54-4',c='fb823f1a5fe572b9f942676ec50416ee86184cc4',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const route='public/branch-soldier-atlas-career.js',paths='public/soldiers/modern/acquisition-paths.js',entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-assault-acquisition-contract.mjs',token='xpz-c-whole-candidate-54-10-acquisition1';
edit(paths,s=>{
 s=rep(s,'  const tokens=(a)=>arr(a).map(ref).join(\' · \');',"  const tokens=(a)=>arr(a).map(ref).join(' · ');\n  const conditionNames=a=>arr(a).map(text).join(' · ');");
 // Preserve research links only for genuinely research-typed event conditions.
 s=s.replace(/\['(item|facility|country|region|soldierType|pact)(Positive|Negative)',([^,]+),tokens\]/g, "['$1$2',$3,conditionNames]");
 assert(!/\['facilityPositive',[^,]+,tokens\]/.test(s));
 return s;
});
edit(route,s=>{
 s=rep(s,'async function showResearch(r){',`async function showAcquisitionSource(r){
 const token=++dialogToken,dialog=$('researchDialog'),content=$('researchContent'),profile=profiles.get(r.origin);
 $('researchTitle').textContent=originName(r.origin)+' · 원본 획득 조건';
 content.replaceChildren(el('p','획득 원본 연결 중…'));if(!dialog.open)dialog.showModal();
 if(!profile){content.replaceChildren(el('p','미해결: 출생 프로필 미연결'));return;}
 try{
  const {renderAcquisitionPaths}=await import('./soldiers/modern/acquisition-paths.js?v=${token}');
  if(token!==dialogToken||!dialog.open)return;
  const host=el('section');host.innerHTML=renderAcquisitionPaths(profile,modern,{name,fmt});
  for(const button of host.querySelectorAll('button[data-open-origin],button[data-research-node],button[data-trace-research-root]')){
   const origin=button.dataset.openOrigin,id=button.dataset.researchNode||button.dataset.traceResearchRoot;
   if(origin){
    if(!profiles.has(origin)){button.disabled=true;continue;}
    const a=link(button.textContent,'soldiers/modern/?'+new URLSearchParams({routeStatus:'birth',origin,careerClass:'ordinary'}));
    a.dataset.openOrigin=origin;button.replaceWith(a);
   }else if(id){
    const a=link(button.textContent,'research-v2/?'+new URLSearchParams({id}));
    a.dataset.acquisitionResearch=id;button.replaceWith(a);
   }
  }
  content.replaceChildren(host);
 }catch(e){if(token===dialogToken&&dialog.open)content.replaceChildren(el('p','획득 원본 연결 중단: '+e.message));}
}
async function showResearch(r){`);
 // The template above must use the static cache token, never the local dialog counter.
 s=rep(s,'acquisition-paths.js?v='+token,'acquisition-paths.js?v='+token);
 s=rep(s,"   d.append(div);td.append(d);filled=true\n  }break;","   const source=el('button','원본 획득 조건 상세');source.type='button';source.dataset.acquisitionSourceButton='';source.onclick=()=>void showAcquisitionSource(r);div.append(source);\n   d.append(div);td.append(d);filled=true\n  }break;");
 return s;
});
edit(entry,s=>rep(s,'branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-chronology1','branch-soldier-atlas-career.js?v='+token));
edit(html,s=>rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-chronology1','comparison-main.js?v='+token));
edit(wrapper,s=>{
 const calls=" const {checkAssaultAcquisition}=await import('./check-assault-acquisition-contract.mjs');\n await checkAssaultAcquisition(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--ogre-recruitment-only')){"," }else if(process.argv.includes('--assault-acquisition-only')){\n"+calls+"\n  console.log('Focused assault acquisition source contract only; NOT full publication certification.');\n }else if(process.argv.includes('--ogre-recruitment-only')){");
 s=rep(s," await checkOgreRecruitment(browser,{base});\n const page=await browser.newPage"," await checkOgreRecruitment(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 const a=s.indexOf(" const provenance=page.locator('#originDetails .origin-source-expansion');"),b=s.indexOf(" await page.locator('#chortTarget [data-open-shared-candidate]')",a);assert(a>0&&b>a);
 assert(s.slice(a,b).includes('125,000')&&s.slice(a,b).includes('STR_PROPAGANDA_4')&&s.slice(a,b).includes('STR_ROGUE_CLONE_RECRUITMENT'));
 s=s.slice(0,a)+" // Direct acquisition, license sources, script conditions and actual sibling navigation are tested by checkAssaultAcquisition.\n"+s.slice(b);
 return s;
});
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: restore source-backed acquisition detail from current birth rows and verify assault license routes\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_ASSAULT_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
