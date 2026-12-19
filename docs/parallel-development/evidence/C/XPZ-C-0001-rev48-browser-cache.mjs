// XPZ-C-0001 rev48 — real Chromium module and HTTP cache regression.
// Isolated loopback server; exact candidate bytes; no project checkout edits.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
const ref='e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b';
const pathOrigin='public/soldiers/modern/origin-witness.js';
const pathForward='public/research-v2/forward/forward-core.js';
const pathSupply='public/soldiers/modern/specimen-supply.js';
const pins={[pathOrigin]:'ec0c405197f3ecdf476c0b046d04297541a4ef43',[pathForward]:'229444f907104e9767b6c16a2f77a59d1f44e639',[pathSupply]:'09d50354f298399314a1948975908f3ba3ba3820'};
const git=(...a)=>execFileSync('git',a,{maxBuffer:128*1024*1024});
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const modules=new Map(),cache=new Map();
function objectBytes(h){
 try{return execFileSync('git',['-C','D:/xpiratez-data-atlas','cat-file','blob',h],{maxBuffer:128*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','pipe']})}
 catch{return git('cat-file','blob',h)}
}
function bytes(p){if(!cache.has(p)){const h=git('rev-parse',ref+':'+p).toString().trim(),b=objectBytes(h);assert.equal(hash(b),h);if(pins[p])assert.equal(h,pins[p]);modules.set(p,h);cache.set(p,b);}return cache.get(p)}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
const original=bytes(pathOrigin).toString('utf8');
let proposal=replaceOnce(original,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
const proposedBytes=Buffer.from(proposal);
assert.equal(hash(proposedBytes),'3236dac8e093d8e27f8e482c24dc6f77b5bb888c');

const main='74be2feef55da3bdafcc2f3f93237ee59eb54bdf';
const plannerPaths=[
 ['public/soldiers/modern/foundation-research-planner.js','createFoundationResearchPlanner'],
 ['public/soldiers/modern/foundation-research-planner-context-v2.js','createContextResearchPlanner'],
 ['public/soldiers/modern/foundation-research-planner-context-v3-branch.js','createBranchContextResearchPlanner']
];
const actualEdges=[
 ['public/soldiers/modern/index.html','comparison-main.js?v=20261202-alt4-forward-10'],
 ['public/soldiers/modern/comparison-main.js','../../branch-soldier-atlas-career.js?v=20261202-alt4-forward-10'],
 ['public/branch-soldier-atlas-career.js','./soldiers/modern/logical-research-route.js?v=20261202-primary-completion-2'],
 ['public/soldiers/modern/logical-research-route.js','../../research-v2/forward/forward-core.js?v=20261201-coproduct-1'],
 ['public/soldiers/modern/logical-research-route.js','./origin-witness.js?v=20261201-coproduct-1'],
 ['public/research-v2/forward/index.html','./forward-app.js?v=20261202-candidate-browser-1'],
 ['public/research-v2/forward/forward-app.js','./forward-core.js?v=20261201-map-condition-1'],
 ['public/research-v2/forward/forward-core.js','../../soldiers/modern/origin-witness.js?v=20261201-coproduct-1'],
 ['public/soldiers/modern/app.js','./origin-witness.js?v=20261105-campaign-context-1'],
 ...plannerPaths.map(([p])=>[p,'./origin-witness.js'])
];
const edges=actualEdges.map(([p,spec])=>{
 const blob=git('rev-parse',main+':'+p).toString().trim(),b=objectBytes(blob);assert.equal(hash(b),blob);
 const content=b.toString('utf8');assert(content.includes(spec),p+' '+spec);
 const target=new URL(spec,'http://local.invalid/'+p).pathname.slice(1);
 return {importer:p,spec,target,blob};
});
const require=createRequire('D:/xpiratez-data-atlas/package.json');
const {chromium}=require('playwright-core');
const executablePath='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
assert(fs.existsSync(executablePath));
const token='xpz-c-common-map-guard-1',parentOnly='xpz-c-parent-only-1';
let phase='old',requests=[],serverErrors=[];
function rewritten(p,source){
 if(p===pathForward){
  return replaceOnce(source,"../../soldiers/modern/origin-witness.js?v=20261201-coproduct-1","../../soldiers/modern/origin-witness.js?v="+token);
 }
 if(plannerPaths.some(([x])=>x===p))return replaceOnce(source,"'./origin-witness.js'","'./origin-witness.js?v="+token+"'");
 return source;
}
const server=http.createServer((req,res)=>{
 try{
  const u=new URL(req.url,'http://127.0.0.1'),p=decodeURIComponent(u.pathname.slice(1)),v=u.searchParams.get('v');
  if(p==='probe'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}).end('<!doctype html><meta charset=utf-8><title>Isolated receipt probe</title>');return;}
  if(p==='favicon.ico'){res.writeHead(204).end();return}
  assert(p.startsWith('public/')&&!p.split('/').includes('..')&&/\.(m?js)$/.test(p),'unsupported '+p);
  const source=p===pathOrigin&&phase==='proposal'?proposedBytes:bytes(p);
  const b=phase==='proposal'&&v===token?Buffer.from(rewritten(p,source.toString('utf8'))):source;
  requests.push({phase,path:p,query:u.search,blob:hash(b)});
  res.writeHead(200,{'content-type':'text/javascript; charset=utf-8','cache-control':'public, max-age=3600','content-length':b.length});res.end(b);
 }catch(e){serverErrors.push(String(e.message));res.writeHead(404).end('not found')}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const baseURL='http://127.0.0.1:'+server.address().port;
const originURLs=[pathOrigin+'?v=20261105-campaign-context-1',pathOrigin+'?v=20261201-coproduct-1',pathOrigin];
const forwardURLs=[pathForward+'?v=20261201-map-condition-1',pathForward+'?v=20261201-coproduct-1'];
const config={originURLs,forwardURLs,plannerPaths,token,parentOnly};
let browser;
const errors=[],results=[];
async function pageProbe(context,which){
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(baseURL+'/probe?phase='+which);
  return await page.evaluate(async ({which,c})=>{
   const load=p=>import(new URL('/'+p,location.origin).href);
   const mission={deployment:'MISSION',mission:'MISSION',script:'SCRIPT',race:'RACE',wave:1,executionOdds:100,firstMonth:0,lastMonth:null,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[],researchNegative:[],itemPositive:[],itemNegative:[]};
   const data={meta:{source:{rules:{fixture:'test-only'}}},researchRules:{},transformations:[],profiles:[],itemSupply:{ITEM:{exists:true,mapLoot:{sources:[{placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,count:1,itemLevels:[0,1,2,3,4],missionPaths:[mission]}]}}}};
   const e={item:'ITEM',placement:'deploymentItemSet',deployment:'MISSION',deploymentRow:1,mission:'MISSION',script:'SCRIPT',race:'RACE',wave:1,month:0};
   const step={type:'externalInputs',items:{ITEM:1},functions:[],funds:0,assumption:true,reason:'synthetic indexed receipt',mapLootEvidence:e};
   const rootOrigin=c.originURLs[2],rootForward=c.forwardURLs[0].split('?')[0];
   let origins=c.originURLs,forwards=c.forwardURLs,planners=c.plannerPaths;
   if(which==='coordinated'){origins=[rootOrigin+'?v='+c.token];forwards=[rootForward+'?v='+c.token];planners=planners.map(([p,n])=>[p+'?v='+c.token,n]);}
   if(which==='parent-only'){origins=[];forwards=[rootForward+'?v='+c.parentOnly];planners=[];}
   const out={which,origin:[],forward:[],planners:[]};
   for(const url of origins){
    const m=await load(url),r=m.replayOriginWitness([step,step],data);
    if(!r.world)throw Error('no result world for '+url+': '+r.reason);
    out.origin.push({url,accepted:r.ok,stock:r.world.items.ITEM,claims:r.world.mapClaimKeys?.length??0});
   }
   for(const url of forwards){
    const m=await load(url),s=m.newForwardSession(data);const a=s.append(step),b=s.append(step);
    if(!a.ok)throw Error(a.reason);
    out.forward.push({url,accepted:b.ok,stock:s.current().items.ITEM,claims:s.current().mapClaimKeys?.length??0});
   }
   for(const [url,name] of planners){
    const m=await load(url),planner=m[name](data),node=planner.newNode();
    planner.append(node,step);
    let accepted=true,reason=null;try{planner.append(node,step)}catch(e){accepted=false;reason=e.message}
    out.planners.push({url,name,accepted,stock:node.world.items.ITEM,claims:node.world.mapClaimKeys?.length??0,reason});
   }
   return out;
  },{which,c:config});
 }finally{await page.close()}
}
try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});
 const context=await browser.newContext();
 const old=await pageProbe(context,'old');results.push(old);console.log('BROWSER '+JSON.stringify(old));
 assert(old.origin.every(x=>x.accepted&&x.stock===2&&x.claims===0));
 assert(old.forward.every(x=>!x.accepted&&x.stock===1&&x.claims===0));
 assert(old.planners.every(x=>x.accepted&&x.stock===2&&x.claims===0));
 phase='proposal';
 const stale=await pageProbe(context,'unchanged-urls');results.push(stale);console.log('BROWSER '+JSON.stringify(stale));
 assert(stale.origin.every(x=>x.accepted&&x.stock===2&&x.claims===0));
 assert(stale.forward.every(x=>!x.accepted&&x.stock===1&&x.claims===0));
 assert(stale.planners.every(x=>x.accepted&&x.stock===2&&x.claims===0));
 const parent=await pageProbe(context,'parent-only');results.push(parent);console.log('BROWSER '+JSON.stringify(parent));
 assert.equal(parent.forward.length,1);assert(!parent.forward[0].accepted);assert.equal(parent.forward[0].claims,0);
 const fixed=await pageProbe(context,'coordinated');results.push(fixed);console.log('BROWSER '+JSON.stringify(fixed));
 assert(fixed.origin.every(x=>!x.accepted&&x.stock===1&&x.claims===1));
 assert(fixed.forward.every(x=>!x.accepted&&x.stock===1&&x.claims===1));
 assert(fixed.planners.every(x=>!x.accepted&&x.stock===1&&x.claims===1));
 assert.equal(fixed.planners.length,3);assert.equal(errors.length,0);assert.equal(serverErrors.length,0);
 assert(requests.some(r=>r.phase==='proposal'&&r.path===pathOrigin&&r.query==='?v='+token&&r.blob===hash(proposedBytes)));
 assert(!requests.some(r=>r.phase==='proposal'&&r.path===pathOrigin&&r.query!=='?v='+token));
 const revisedParents=[pathForward,...plannerPaths.map(([p])=>p)].map(p=>({path:p,blob:hash(Buffer.from(rewritten(p,bytes(p).toString('utf8'))))}));
 console.log('RESULT '+JSON.stringify({schema:'XPZ_C_REV48_BROWSER_CACHE_V1',ok:true,observedMain:main,base:ref,proposalBlob:hash(proposedBytes),browser:browser.version(),forcedCacheControl:'public, max-age=3600',edges,revisedParents,results,verifiedModuleBlobs:modules.size,requestCount:requests.length,proposalOriginRequests:requests.filter(r=>r.phase==='proposal'&&r.path===pathOrigin),pageErrors:errors,serverErrors,actualProductionCachePolicyTested:false,fullUiTested:false,actualGameCertified:false,productionChanged:false,finalAdmission:false}));
 await context.close();
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
