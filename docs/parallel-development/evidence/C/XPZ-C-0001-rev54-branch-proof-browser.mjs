import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
const candidate='3d79be6a3187350010b0b39ba74c83676bb91e73',main='0a5887a7ad6b916b9d3964a45c4db37245a8fb03',local='D:/xpiratez-data-atlas';
const opts={maxBuffer:192*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=(a,o={})=>execFileSync('git',a,{...opts,...o});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const tree=new Map(git(['ls-tree','-r','-z',candidate]).toString().split('\0').filter(Boolean).map(x=>{const [h,p]=x.split('\t');return [p,h.split(' ')[2]]}));
const cache=new Map(),pending=new Map(),asyncExec=promisify(execFile),requests=[],serverErrors=[],httpErrors=[],consoleErrors=[],messages=[],diagnostics=[];
const result={schema:'XPZ_C_REV54_BRANCH_PROOF_BROWSER_V1',candidate,main,gate:tree.get('tools/check-atlas-completion-browser.mjs'),ok:false,scopeOnly:false,productionPublished:false};
async function exact(p){const h=tree.get(p);assert(h,p);if(cache.has(h))return cache.get(h);if(pending.has(h))return pending.get(h);
 const task=(async()=>{let b;try{const x=fs.readFileSync(local+'/'+p);if(hash(x)===h)b=x}catch{}for(const l of [true,false]){if(b)break;try{const x=git([...(l?['-C',local]:[]),'cat-file','blob',h]);if(hash(x)===h)b=x}catch{}}
 if(!b){try{const {stdout}=await asyncExec('git',['cat-file','blob',h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'buffer',env:{...process.env,GIT_NO_LAZY_FETCH:'0'}});if(hash(stdout)===h)b=stdout}catch{}}
 if(!b){const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});const j=JSON.parse(stdout);assert.equal(j.sha,h);assert.equal(j.encoding,'base64');b=Buffer.from(j.content,'base64');assert.equal(b.length,j.size)}
 assert.equal(hash(b),h,p);cache.set(h,b);return b;})();pending.set(h,task);try{return await task}finally{pending.delete(h)}
}
const codec=async p=>import('data:text/javascript;base64,'+(await exact(p)).toString('base64'));
const mime=p=>p.endsWith('.html')?'text/html; charset=utf-8':/\.(m?js|cjs)$/.test(p)?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.png')?'image/png':'application/octet-stream';
let server,synthetic;
const require=createRequire(local+'/package.json'),{chromium}=require('playwright-core');
const part=process.argv[2]||'genuine';result.part=part;
const sha=b=>createHash('sha256').update(b).digest('hex');
const farm='direct:STR_SOLDIER_PEASANT',farmId='1a3b122f27b82bd2b4b8',mrshan='event:STR_MRSHAN_FIGHTER_EVENT',mrshanId='37e5e109f6dec5e4017f';
let override=null;
try{
 assert(['genuine','rehash','link'].includes(part));result.module=tree.get('public/soldiers/modern/archived-branch-proof.js');assert.equal(result.module,'eb036eb182246e55ec7ca423a5fce77cf6a51977');
 const archivePath='public/data/soldier-origin-candidates.json',envelope=JSON.parse(await exact(archivePath)),original=gunzipSync(Buffer.from(envelope.payload,'base64'));assert.equal(sha(original),envelope.sha256);assert.equal(original.length,envelope.byteLength);
 const report=JSON.parse(original),selected=part==='link'?mrshan:farm,id=part==='link'?mrshanId:farmId,key='origin-archive:'+selected+':'+id;
 const witness=report.records.find(x=>x.profileId===selected).candidates.find(x=>x.id===id);assert(witness);
 const hashWitness=w=>sha(Buffer.from(JSON.stringify({steps:w.steps,raw:w.raw,stats:w.stats,total:w.total,branches:w.branchChoices})));
 assert.equal(hashWitness(witness),witness.resultHash);
 result.witness={id,profile:selected,actions:witness.steps.length,originalHash:witness.resultHash,originalActionHash:sha(Buffer.from(JSON.stringify(witness.steps)))};
 if(part!=='link'){
  const choice=witness.branchChoices.find(x=>x.id==='STR_CAPTAIN_PUSSY'),edge=choice.excludes.find(x=>x.id==='STR_CAPTAIN_JACKASS');assert.equal(choice.at,4);assert.equal(edge.firstClosedAt,4);
  if(part==='rehash'){edge.firstClosedAt=3;witness.resultHash=hashWitness(witness);assert.notEqual(witness.resultHash,result.witness.originalHash);}
  result.witness.storedFirstClosure=edge.firstClosedAt+1;result.witness.fixtureHash=witness.resultHash;assert.equal(sha(Buffer.from(JSON.stringify(witness.steps))),result.witness.originalActionHash);
  // Keep all sourceProof records and sourceHash; replace only the candidate population.
  // Both genuine and altered fixtures use the same single real archive candidate.
  for(const rec of report.records){rec.candidates=rec.profileId===selected?[witness]:[];rec.rejectedCandidates=[];}
  const bytes=Buffer.from(JSON.stringify(report));override=Buffer.from(JSON.stringify({...envelope,byteLength:bytes.length,sha256:sha(bytes),payload:gzipSync(bytes).toString('base64')}));
  result.fixture={sourceHash:report.sourceHash,profiles:report.records.length,candidateCount:1,envelopeSha256:sha(override),modifiedClosure:part==='rehash'};
 }
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/favicon.ico'){res.writeHead(204).end();return}
  let p='public'+decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';assert(!p.split('/').includes('..'));
  let b,generated=false,fixture=false;if(p===archivePath&&override){b=override;fixture=true;}else if(tree.has(p))b=await exact(p);else if(p==='public/data/soldier-source-catalog.json.gz'){synthetic??=gzipSync(await exact(p.slice(0,-3)),{level:9});b=synthetic;generated=true;}else{httpErrors.push({p,status:404});res.writeHead(404).end('missing');return}
  requests.push({p,query:u.search,blob:hash(b),generated,fixture});res.writeHead(200,{'content-type':mime(p),'cache-control':'no-store','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.stack??e));res.writeHead(500).end('source error')}});
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--no-sandbox','--disable-gpu','--js-flags=--max-old-space-size=6144']});
 result.browser=browser.version();
 const checkpoint=(name,obj)=>{result[name]=obj;fs.writeFileSync('XPZ-C-0001-rev54-branch-proof-'+part+'-checkpoint.json',JSON.stringify(result,null,2)+'\n');console.log(name+' '+JSON.stringify(obj));};
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ready=async()=>{await page.waitForSelector('#rowCount[data-route-status="loaded"]',{timeout:90000});assert.equal(await page.locator('#originMaxima').getAttribute('data-validation'),'validated')};
  if(part==='link'){
   await page.goto(base+'soldiers/modern/?routeStatus=birth',{waitUntil:'commit',timeout:90000});await ready();
   const panel=page.locator('#routePruningEvidence');await panel.locator(':scope > summary').click();
   await page.waitForFunction(()=>document.querySelector('#routePruningEvidence')?.dataset.pruningStatus==='validated',null,{timeout:90000});
   const group=panel.locator('details[data-pruning-origin="'+selected+'"]');await group.locator(':scope > summary').click();
   const link=group.locator('a[data-pruning-source="'+key+'"]').first();assert.equal(await link.getAttribute('data-pruning-source'),key);
   await link.click({timeout:30000,noWaitAfter:true});await page.waitForURL(u=>u.searchParams.get('q')===key,{waitUntil:'commit',timeout:90000});await ready();
   assert.equal(await page.locator('#careerClass').inputValue(),'chort');assert.equal(await page.locator('#origin').inputValue(),selected);
  }else{
   await page.goto(base+'soldiers/modern/?'+new URLSearchParams({routeStatus:'all',q:key,origin:selected,careerClass:'ordinary',metric:'birthMin'}),{waitUntil:'commit',timeout:90000});await ready();
  }
  const row=page.locator('#originTable tbody tr[data-route-key="'+key+'"]');await row.waitFor({timeout:90000});assert.equal(await row.count(),1);
  assert.equal(await row.getAttribute('data-origin-id'),selected);assert.notEqual(await row.getAttribute('data-career-status'),'complete');
  checkpoint('ROW_REACHED',{key,url:page.url(),status:await row.getAttribute('data-career-status'),body:await row.getAttribute('data-body-id'),class:await page.locator('#careerClass').inputValue()});
  await row.getByRole('button',{name:'이 경로 상세',exact:true}).click({timeout:30000});
  const host=page.locator('#routeResearchContent section[data-logical-research-status]');await host.waitFor({timeout:90000});
  const liveStatus=await host.getAttribute('data-logical-research-status'),actions=await host.locator('ol.dialog-list > li').count();
  const lines=await host.locator('ol.dialog-list > li').allTextContents();
  checkpoint('LIVE_REPLAY',{status:liveStatus,actions,hash:sha(Buffer.from(JSON.stringify(lines))),line5:lines[4]?.slice(0,500)});
  if(part!=='link'){assert.equal(liveStatus,'conditional-replayed');assert.equal(actions,17);}
  const proof=page.locator('#routeResearchContent details[data-branch-proof-status]');assert.equal(await proof.count(),1);
  assert.equal(await proof.getAttribute('data-branch-proof-status'),'idle');assert.equal(requests.filter(x=>x.p.endsWith('/archived-branch-proof.js')).length,0);
  await proof.locator(':scope > summary').click({timeout:30000});
  await page.waitForFunction(()=>['matched','rejected','unresolved'].includes(document.querySelector('#routeResearchContent details[data-branch-proof-status]')?.dataset.branchProofStatus),null,{timeout:90000});
  const status=await proof.getAttribute('data-branch-proof-status'),message=await proof.innerText(),choices=await proof.locator('[data-archived-branch]').count();
  checkpoint('ARCHIVE_PROOF',{status,choices,message:message.slice(0,600)});
  if(part==='genuine'){
   assert.equal(status,'matched',message);const edge=proof.locator('[data-archived-branch="STR_CAPTAIN_PUSSY"] [data-closed-research="STR_CAPTAIN_JACKASS"]');assert.equal(await edge.getAttribute('data-first-closed-at'),'5');assert.equal(await edge.getAttribute('data-closure-timing'),'new-in-step');
  }else if(part==='rehash'){
   assert.equal(status,'rejected',message);assert.equal(choices,0);assert(message.includes('표시 차단'));assert.equal(await host.getAttribute('data-logical-research-status'),'conditional-replayed');
  }else{
   assert.equal(status,'matched',message);assert.equal(choices,witness.branchChoices.length);
   assert.equal(await row.getAttribute('data-body-id'),'STR_SOLDIER_CHORT');
  }
  assert(requests.some(x=>x.p==='public/soldiers/modern/archived-branch-proof.js'&&x.blob===result.module&&x.query==='?v=xpz-c-whole-candidate-54-8'));
  assert.deepEqual(errors,[]);assert.deepEqual(serverErrors,[]);assert.deepEqual(httpErrors,[]);
  result.uiErrors=errors;result.ok=true;
 }finally{await browser.close()}
}catch(e){result.error=String(e.message??e).slice(0,4000)}finally{if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok))}result.serverErrors=serverErrors;result.httpErrors=httpErrors;result.requests=requests;result.verifiedAssets=cache.size;result.finishedAt=new Date().toISOString();fs.writeFileSync('XPZ-C-0001-rev54-branch-proof-'+part+'-result.json',JSON.stringify(result,null,2)+'\n');console.log('RESULT '+JSON.stringify({ok:result.ok,part,witness:result.witness,row:result.ROW_REACHED,live:result.LIVE_REPLAY,proof:result.ARCHIVE_PROOF,requests:requests.length,assets:cache.size,error:result.error}));}
if(!result.ok)process.exitCode=1;
