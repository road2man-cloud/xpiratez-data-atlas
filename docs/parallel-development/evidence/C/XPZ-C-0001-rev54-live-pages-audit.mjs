// C rev54: read-only current Pages response identity/cache audit and deployment gate evidence.
import assert from 'node:assert/strict';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const repo='road2man-cloud/xpiratez-data-atlas',root='https://road2man-cloud.github.io/xpiratez-data-atlas/',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b',c='c3721e6d2178c8735a49e5483e415dd351789d53',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc';
const opts={maxBuffer:128*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=args=>execFileSync('git',args,opts);
const gh=args=>execFileSync('gh',args,opts);
const api=(path,query)=>JSON.parse(gh(['api','repos/'+repo+'/'+path,...(query?['--jq',query]:[])]));
const ae=promisify(execFile);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha256=b=>createHash('sha256').update(b).digest('hex');
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(x=>x.split(/\s+/).reverse()));
const before=refs();
for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':a,'worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
const configuration=api('pages','{html_url,status,build_type,source,https_enforced}');
const build=api('pages/builds/latest','{status,commit,created_at,updated_at,error}');
assert.equal(configuration.html_url,root);assert.equal(configuration.source.branch,'gh-pages');assert.equal(build.commit,pages);assert.equal(build.status,'built');
const publication=api('git/commits/'+pages,'{sha,message,tree:.tree.sha,parents:[.parents[].sha]}');
const deployTree=new Map();
async function directory(dir){
 const p='repos/'+repo+'/contents/'+dir+'?ref='+pages;
 const {stdout}=await ae('gh',['api',p,'--jq','.[]|{path,sha,size,type}'],{...opts,encoding:'utf8'});
 for(const line of stdout.trim().split(/\r?\n/).filter(Boolean)){const e=JSON.parse(line);deployTree.set(e.path,e)}
}
await Promise.all(['research-v2/forward','soldiers/modern','soldiers','trainings',''].map(directory));
const mainPins=new Map(git(['ls-tree','-r','-z',main,'public']).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p.slice(7),h.split(' ')[2]]}));
const records=[],checks=[];
const check=s=>{checks.push(s);console.log('PASS '+s)};
const headersWanted=['content-type','content-length','cache-control','etag','last-modified','age','date','expires','vary','x-cache','x-proxy-cache','x-github-edge-region','content-encoding','x-github-request-id'];
async function get(url,label,path,extra={}){
 const r=await fetch(url,{headers:{'accept-encoding':'identity',...extra},signal:AbortSignal.timeout(35000),redirect:'follow'});
 const b=Buffer.from(await r.arrayBuffer()),h=Object.fromEntries(headersWanted.map(k=>[k,r.headers.get(k)]).filter(([,v])=>v!==null));
 const expected=deployTree.get(path)?.type==='file'?deployTree.get(path).sha:null;
 const entry={label,url:r.url,path,status:r.status,headers:h,bytes:b.length,blob:r.status===200?hash(b):null,sha256:r.status===200?sha256(b):null,expectedDeployBlob:expected,mainBlob:mainPins.get(path)||null,requestedHeaders:extra};
 entry.matchesDeploy=r.status===200?entry.blob===expected:null;entry.matchesMain=r.status===200?entry.blob===entry.mainBlob:null;records.push(entry);
 return {entry,text:b.toString('utf8')};
}
function scriptURL(body,baseURL,name){const matches=[...body.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(x=>x[1]);const src=matches.find(x=>x.includes(name));assert(src,name);return new URL(src,baseURL).href;}
function importURL(body,baseURL,name){const matches=[...body.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)].map(x=>x[1]);const src=matches.find(x=>x.includes(name));assert(src,name);return new URL(src,baseURL).href;}
const result={schema:'XPZ_C_REV54_LIVE_PAGES_AUDIT_V1',main,pages,c,a,fast,root,configuration,build,publication,refsBefore:before,checks,records,productionChanged:false,deployedCandidateTested:false,actualGameCertified:false,fullRouteRepeated:false};
const at=p=>new URL(p,root).href;
try{
 const [f,s,t,legacy]=await Promise.all([get(at('research-v2/forward/'),'forward-html','research-v2/forward/index.html'),get(at('soldiers/modern/'),'soldiers-modern-html','soldiers/modern/index.html'),get(at('trainings/'),'trainings-html','trainings/index.html'),get(at('soldiers/'),'soldiers-redirect-html','soldiers/index.html')]);
 const appURL=scriptURL(f.text,f.entry.url,'forward-app.js'),comparisonURL=scriptURL(s.text,s.entry.url,'comparison-main.js');
 const cssSpec=[...s.text.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["']/gi)].map(x=>x[1]).find(x=>x.includes('branch-soldier-atlas-table.css'));assert(cssSpec);
 const [app,comparison,css]=await Promise.all([get(appURL,'actual-forward-app','research-v2/forward/forward-app.js'),get(comparisonURL,'actual-comparison-main','soldiers/modern/comparison-main.js'),get(new URL(cssSpec,s.entry.url).href,'actual-table-css','branch-soldier-atlas-table.css')]);
 const corePath='research-v2/forward/forward-core.js',coreURL=importURL(app.text,appURL,'forward-core.js');
 const rootMjsURL=importURL(app.text,appURL,'root-route-browser.mjs'),geoURL=importURL(app.text,appURL,'start-geography.mjs'),runtimeURL=importURL(app.text,appURL,'db-runtime.js'),registeredURL=importURL(app.text,appURL,'registered-routes.js');
 const [core,mjs,geo,runtime,registered]=await Promise.all([get(coreURL,'actual-forward-core',corePath),get(rootMjsURL,'actual-root-route-mjs','research-v2/forward/root-route-browser.mjs'),get(geoURL,'actual-start-geography-mjs','soldiers/modern/start-geography.mjs'),get(runtimeURL,'actual-db-runtime','db-runtime.js'),get(registeredURL,'actual-registered-routes','research-v2/forward/registered-routes.js')]);
 const assets=records.slice();for(const e of assets){assert.equal(e.status,200,e.label);assert.equal(e.matchesDeploy,true,e.label);const mime=e.headers['content-type'];assert(e.path.endsWith('.html')?/text\/html/.test(mime):e.path.endsWith('.css')?/text\/css/.test(mime):/javascript|ecmascript/.test(mime),e.label+' MIME '+mime)}
 check('12 actual published HTML/JS/MJS/CSS responses match exact pinned gh-pages Git blobs and correct MIME');
 result.assetSummary={count:assets.length,mainMatches:assets.filter(x=>x.matchesMain).length,mainDifferent:assets.filter(x=>!x.matchesMain).map(x=>({path:x.path,deployed:x.blob,main:x.mainBlob})),cacheControl:[...new Set(assets.map(x=>x.headers['cache-control']))]};
 assert(assets.some(x=>!x.matchesMain));assert(assets.every(x=>/max-age=600(?:\b|$)/.test(x.headers['cache-control']||'')));
 check('live documents and modules advertise max-age=600, deployed vs main bytes distinguished');
 const secondCoreURL=importURL(registered.text,registeredURL,'forward-core.js');assert.notEqual(secondCoreURL,coreURL);
 const variant=await get(secondCoreURL,'second-production-core-url',corePath);assert.equal(variant.entry.blob,core.entry.blob);
 result.coreAliases=[coreURL,secondCoreURL];check('two actual published core query variants return identical pinned bytes but distinct URL identities');
 const conditional=[];
 for(const x of [f,core,mjs]){const etag=x.entry.headers.etag;assert(etag);const probe=await get(x.entry.url,'if-none-match-'+x.entry.label,x.entry.path,{'if-none-match':etag,'cache-control':'no-cache'});assert([200,304].includes(probe.entry.status));if(probe.entry.status===304)assert.equal(probe.entry.bytes,0);else assert.equal(probe.entry.blob,x.entry.blob);conditional.push({label:x.entry.label,status:probe.entry.status,etag,returnedETag:probe.entry.headers.etag||null,cacheControl:probe.entry.headers['cache-control']||null});}
 result.conditional=conditional;check('live ETag conditional requests verified (304 or byte-identical 200)');
 const candidateOnly=['research-v2/forward/incremental-lab-frontier.mjs','soldiers/modern/research-root-tree.mjs'];
 for(const p of candidateOnly){assert(!deployTree.has(p),'unexpected published candidate '+p);const x=await get(at(p),'absent-on-published-tree',p);assert.equal(x.entry.status,404,p);}
 check('unpublished candidate modules absent in pinned gh-pages tree and return actual 404, not incorrect MJS MIME');
 const runs=JSON.parse(gh(['run','list','--repo',repo,'--workflow','pages.yml','--branch','main','--limit','6','--json','databaseId,headSha,status,conclusion,createdAt,updatedAt']));
 assert.equal(runs[0].databaseId,47969342802);assert(runs.every(x=>x.conclusion==='failure'));result.recentRuns=runs;
 const jobs=[];
 for(const id of [47969342802,47779068855]){
 const j=JSON.parse(gh(['run','view',String(id),'--repo',repo,'--json','headSha,conclusion,jobs']));
 const log=gh(['run','view',String(id),'--repo',repo,'--log-failed']).toString().replace(/\x1b\[[0-9;]*m/g,'');
 const selected=log.split(/\r?\n/).filter(l=>/SITE SMOKE 13\/13 passed|page.waitForSelector: Timeout 60000ms exceeded|waiting for locator\('#rowCount\[data-route-status="loaded"\]'\)|tools\/check-atlas-completion-browser\.mjs:20:13|Process completed with exit code 1/.test(l));
 assert(selected.some(l=>l.includes('SITE SMOKE 13/13 passed')));assert(selected.some(l=>l.includes('check-atlas-completion-browser.mjs:20:13')));assert(selected.some(l=>l.includes('Timeout 60000ms')));
 jobs.push({runId:id,headSha:j.headSha,conclusion:j.conclusion,jobs:j.jobs.map(k=>({id:k.databaseId,name:k.name,conclusion:k.conclusion,steps:k.steps.map(s=>({name:s.name,conclusion:s.conclusion}))})),selectedLog: selected});
 }
 result.failedJobs=jobs;
 const first=jobs[0].jobs[0].steps;assert.equal(first.find(x=>x.name==='Verify atlas data and frontend').conclusion,'success');assert.equal(first.find(x=>x.name.startsWith('Browser smoke')).conclusion,'failure');assert.equal(first.find(x=>x.name.startsWith('Publish public tree')).conclusion,'skipped');
 check('latest two failures reproduce same completion-test timeout after 13/13 smoke; publish skipped, static verification passed');
 const paths=['tools/check-atlas-completion-browser.mjs','public/soldiers/modern/comparison-main.js','public/branch-soldier-atlas-career.js','public/soldiers/modern/logical-research-route.js'];
 const snippets=paths.map((p,i)=>{const b=git(['show',main+':'+p]);const txt=b.toString();const lines=txt.split(/\r?\n/);return {path:p,blob:hash(b),relevant:lines.map((text,n)=>({line:n+1,text})).filter(x=>i===0?x.text.includes('Content-Type')||x.text.includes('waitForSelector'):i===1?x.text.includes('mountRouteTable')&&x.text.startsWith('import'):i===2?x.text.includes('logical-research-route.js')&&x.text.startsWith('import'):x.text.includes('research-root-tree.mjs')&&x.text.startsWith('import'))}});
 assert(snippets[0].relevant[0].text.includes("'application/octet-stream'"));assert(!snippets[0].relevant[0].text.includes("'.mjs'"));assert(snippets[3].relevant.length>0);
 result.mainMIMEFixtureDiagnosis={status:'STATIC_CAUSAL_HYPOTHESIS_NOT_INDEPENDENT_BROWSER_REPRODUCTION',chain:snippets,explanation:'main completion test HTTP fixture lacks .mjs MIME; real module graph statically imports research-root-tree.mjs. CI timeout alone does not prove this is sole cause; A owns gate integration. Actual Pages existing .mjs MIME is correct.'};
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(result.refsBefore)===JSON.stringify(result.refsAfter);result.latestBuildAfter=api('pages/builds/latest','{status,commit,updated_at}');console.log('RESULT '+JSON.stringify(result));}
