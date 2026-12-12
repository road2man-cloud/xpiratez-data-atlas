import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const prefix='XPZ-C-0001-rev54-acquisition-graph-',old='bfaf4582c50f7e33a1058b64e4dc43719d6ac849',branch='worker/c-0001-cache-rollout-54-4',c='59a2291c970a02b970b0cf0e56088da81c8da0fb',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const git=(a,o={})=>execFileSync('git',a,{maxBuffer:192*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...o});
const txt=(...a)=>git(a).toString().trim(),input=(a,b)=>git(a,{input:b}).toString().trim(),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/'+branch).split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before={'refs/heads/gh-pages':pages,'refs/heads/main':main,'refs/heads/worker/c-0001':c,['refs/heads/'+branch]:old};assert.deepEqual(refs(),before);
function rep(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
const store=b=>{const h=input(['hash-object','-w','--stdin'],b);assert.equal(h,hash(b));return h};
const changes=new Map();function edit(p,f){const s=git(['show',old+':'+p]).toString(),e=s.includes('\r\n')?'\r\n':'\n';changes.set(p,Buffer.from(f(s.replaceAll('\r\n','\n')).replaceAll('\n',e)));}
const route='public/branch-soldier-atlas-career.js',css='public/branch-soldier-atlas-table.css',entry='public/soldiers/modern/comparison-main.js',html='public/soldiers/modern/index.html',wrapper='tools/check-soldier-modern-browser.mjs',gate='tools/check-acquisition-graph-contract.mjs',token='xpz-c-whole-candidate-54-10-graph1';
edit(route,s=>{
 s=rep(s,'import {mountProfileResearchChronology,mountTrainingResearchChronology}', 'import {mountProfileResearchChronology,mountTrainingResearchChronology,mountAcquisitionTechViewer}');
 s=rep(s,"function showTrainingResearch(id){",`let activeAcquisitionGraph=null;
function disposeAcquisitionGraph(){
 activeAcquisitionGraph?.dispose();activeAcquisitionGraph=null;
 const dialog=$('researchDialog');if(dialog.dataset.acquisitionGraphOpen==='true'){delete dialog.dataset.acquisitionGraphOpen;$('researchContent').replaceChildren();}
}
function showAcquisitionGraph(r){
 disposeAcquisitionGraph();++dialogToken;
 const dialog=$('researchDialog'),content=$('researchContent'),profile=profiles.get(r.origin);
 $('researchTitle').textContent=originName(r.origin)+' · 획득 테크뷰어';
 content.replaceChildren();dialog.dataset.acquisitionGraphOpen='true';if(!dialog.open)dialog.showModal();
 if(!profile){content.append(el('p','미해결: 출생 프로필 미연결'));return;}
 const host=el('section');content.append(host);
 try{activeAcquisitionGraph=mountAcquisitionTechViewer(host,{data:modern,catalog,profile,name,rootLabel:originName(r.origin)});}
 catch(e){host.replaceChildren(el('p','획득 그래프 미해결: '+e.message));}
}
function showTrainingResearch(id){
 disposeAcquisitionGraph();`);
 for(const anchor of ['function showBirthResearch(r){','async function showAcquisitionSource(r){','async function showResearch(r){'])s=rep(s,anchor,anchor+'\n disposeAcquisitionGraph();');
 s=rep(s,"   d.append(div);td.append(d);filled=true\n  }break;","   const graph=el('button','획득 테크뷰어');graph.type='button';graph.dataset.acquisitionGraphButton='';graph.onclick=()=>showAcquisitionGraph(r);div.append(graph);\n   d.append(div);td.append(d);filled=true\n  }break;");
 s=rep(s,"$('researchClose').onclick=()=>{dialogToken++;$('researchDialog').close()};","$('researchClose').onclick=()=>{dialogToken++;disposeAcquisitionGraph();$('researchDialog').close()};");
 s=rep(s,"$('researchDialog').addEventListener('cancel',()=>{dialogToken++});","$('researchDialog').addEventListener('cancel',()=>{dialogToken++;disposeAcquisitionGraph()});");
 return s;
});
edit(css,s=>rep(s,'#routeResearchDialog::backdrop{','#routeResearchDialog[data-acquisition-graph-open="true"]{box-sizing:border-box;max-width:min(1200px,96vw);overflow-x:hidden}\n#routeResearchDialog[data-acquisition-graph-open="true"] .dialog-head{z-index:10}\n#routeResearchDialog::backdrop{'));
edit(entry,s=>rep(s,'branch-soldier-atlas-career.js?v=xpz-c-whole-candidate-54-10-acquisition1','branch-soldier-atlas-career.js?v='+token));
edit(html,s=>rep(rep(s,'comparison-main.js?v=xpz-c-whole-candidate-54-10-route-reference1','comparison-main.js?v='+token),'branch-soldier-atlas-table.css?v=xpz-c-whole-candidate-54-10','branch-soldier-atlas-table.css?v='+token));
edit(wrapper,s=>{
 const calls=" const {checkAcquisitionGraph}=await import('./check-acquisition-graph-contract.mjs');\n await checkAcquisitionGraph(browser,{base});";
 s=rep(s," }else if(process.argv.includes('--clone-route-reference-only')){"," }else if(process.argv.includes('--acquisition-graph-only')){\n"+calls+"\n  console.log('Focused graph and training redirect contract only; NOT full publication certification.');\n }else if(process.argv.includes('--clone-route-reference-only')){");
 s=rep(s," await checkCloneRouteReference(browser,{base});\n const page=await browser.newPage"," await checkCloneRouteReference(browser,{base});\n"+calls+"\n const page=await browser.newPage");
 return s;
});
changes.set(gate,fs.readFileSync(prefix+'contract.mjs'));
for(const [p,b] of changes){if(/\.m?js$/.test(p))execFileSync(process.execPath,['--input-type=module','--check'],{input:b,stdio:['pipe','pipe','pipe'],timeout:15000});}
const blobs=new Map([...changes].map(([p,b])=>[p,store(b)]));
function updateTree(t,base,entries){const m=new Map(git(['ls-tree','-z',t]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of entries){const [name,...parts]=p.slice(base.length).split('/');if(!parts.length){assert(!m.has(name)||m.get(name).startsWith('100644 blob '));m.set(name,'100644 blob '+h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,g] of groups){const prior=m.get(name);assert(prior?.startsWith('040000 tree '));m.set(name,'040000 tree '+updateTree(prior.split(' ')[2],base+name+'/',g));}return input(['mktree','-z','--missing'],[...m].map(([n,h])=>h+'\t'+n+'\0').join(''))}
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',blobs);
assert.deepEqual(txt('diff-tree','--no-commit-id','--name-only','-r',old,tree).split(/\r?\n/).sort(),[...blobs.keys()].sort());
for(const [p,h] of blobs)assert.equal(pin(tree,p),h);
const candidate=input(['commit-tree',tree,'-p',old],'C: connect existing acquisition graph to current Soldier comparison dialog\n');
assert.deepEqual(refs(),before);
console.log(JSON.stringify({schema:'XPZ_C_REV54_ACQUISITION_GRAPH_STAGE_V1',old,candidate,tree,changes:Object.fromEntries(blobs),refs:before,syntaxPassed:true,browserPassed:false,fullGatePassed:false,productionPublished:false}));
