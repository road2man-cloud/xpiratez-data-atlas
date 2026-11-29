// V10 branch library: preserve all previous packs, fork before real decisions.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {bindRegisteredPack,buildRegisteredCoverage,registeredRouteHash,shaJSON} from '../public/research-v2/forward/registered-routes.js';
import {baseRouteFingerprint,mergeForwardExtensions} from '../public/research-v2/forward/extension-core.js';
import {mergeResourceExtensions} from '../public/research-v2/forward/resource-extension-core.js';
import {mergeEventExtensions} from '../public/research-v2/forward/event-extension-core.js';
import {bindResearchGrantIndex} from '../public/research-v2/forward/research-grant-core.js';
import {mergeSpawnExtensions} from '../public/research-v2/forward/spawn-extension-core.js';
import {mergeManufactureExtensions} from '../public/research-v2/forward/manufacture-extension-core.js';
import {BRANCH_SCHEMA,selectBranchParents,branchOptionKey,collectBranchAlternatives,extendBranch,replayBranchPrefix,replayBranchSuffix,branchSourceHash,branchHash,mergeBranchExtensions} from '../public/research-v2/forward/branch-extension-core.js';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
const read=p=>JSON.parse(fs.existsSync(p)?fs.readFileSync(p):zlib.gunzipSync(fs.readFileSync(p+'.gz')));
const option=(name,fallback)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const num=(name,def,max)=>{const n=Number(option(name,String(def)));if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n;};
const dir='public/research-v2/forward/',catalog=read('public/data/soldier-source-catalog.json');
const raw=bindResearchGrantIndex(prepareForwardData(read('public/data/soldiers-modern-index.json'),catalog),read('public/data/research-v2-index.json'));
let base=await mergeForwardExtensions(read(dir+'registered-routes.json'),read(dir+'registered-expansions.json'));
base=await mergeResourceExtensions(base,read(dir+'resource-expansions.json'),raw);
base=await mergeEventExtensions(base,read(dir+'event-expansions.json'),raw);
base=await mergeSpawnExtensions(base,read(dir+'spawn-expansions.json'),raw);
base=await mergeManufactureExtensions(base,read(dir+'manufacture-expansions.json'),raw);
const data=await bindRegisteredPack(raw,catalog,base);
const seeds=num('seeds',32,199),checkpoints=num('checkpoints',12,50),rounds=num('rounds',10,30),maxRoutes=num('max-routes',48,150);
const covered=new Set(buildRegisteredCoverage(base).keys()),initial=covered.size,baseHash=await baseRouteFingerprint(base);
const seen=new Set(base.routes.map(r=>r.candidateId)),observedFree=new Set(base.routes.flatMap(r=>r.steps.map(branchOptionKey).filter(Boolean)));
const finalSeen=new Set(base.routes.flatMap(r=>r.finalActive)),branchKeys=new Set();
const result={schema:BRANCH_SCHEMA,sourceVersion:base.sourceVersion,sourceHash:base.sourceHash,baseHash,
 branchSourceHash:await branchSourceHash(data),policy:'Replay exact common prefix; alternate genuine free outcome or original disables relation; preserve old paths and record losses; bounded conditional campaigns',
 budget:{seeds,checkpoints,rounds,maxRoutes},routes:[],attempts:[],actualGameCertified:false};
const traceOf=r=>r.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened}));
const active=w=>[...w.researched].filter(id=>!w.disabled.has(id)).sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const parent of selectBranchParents(base.routes,seeds)){
 if(result.routes.length>=maxRoutes)break;
 const receipt={parent:parent.candidateId,status:'NO_NEW_BRANCH_IN_BUDGET',attempted:0,checkpoints:0,produced:0};
 try{
  const original=replayOriginWitness(parent.steps,data,{requireCompatibleContext:true});
  if(!original.ok||!eq(active(original.world),parent.finalActive)||!eq([...original.world.disabled].sort(),parent.finalDisabled)||!eq(traceOf(original),parent.researchTrace))throw Error('Parent replay mismatch');
  const batch=collectBranchAlternatives(data,parent,covered,observedFree,{checkpoints,candidates:5});
  receipt.attempted=batch.attempted;receipt.checkpoints=batch.checkpoints;
  const score=p=>p.added.filter(id=>!covered.has(id)).length*100+Number(!finalSeen.has(p.target))*40+
    Number(!!branchOptionKey(p.alternativeStep)&&!observedFree.has(branchOptionKey(p.alternativeStep)))*30+p.checkpoint.priority-p.steps.length;
  batch.proposals.sort((a,b)=>score(b)-score(a)||a.checkpoint.at-b.checkpoint.at||a.target.localeCompare(b.target,'en'));
  for(const proposal of batch.proposals.slice(0,12)){
   if(receipt.produced>=2||result.routes.length>=maxRoutes)break;
   const forkKey=JSON.stringify([proposal.checkpoint.kind,proposal.originalStep,proposal.alternativeStep]);
   if(branchKeys.has(forkKey))continue;
   const out=extendBranch(data,parent,proposal,covered,{rounds,trials:8});
   const optionKey=branchOptionKey(out.alternativeStep);
   if(!out.newIds.length&&!(optionKey&&!observedFree.has(optionKey))&&finalSeen.has(out.target))continue;
   const prefixLength=out.checkpoint.at,prefix=parent.steps.slice(0,prefixLength),steps=[...prefix,...out.suffix];
   const candidateId=(await shaJSON({profile:parent.profileId,steps})).slice(0,20);
   if(seen.has(candidateId))continue;
   const prefixReplay=replayBranchPrefix(data,prefix),checked=prefixReplay.ok&&replayBranchSuffix(data,prefixReplay.world,out.suffix,prefix);
   const full=replayOriginWitness(steps,data,{requireCompatibleContext:true});
   if(!checked?.ok||!full.ok||!eq(active(full.world),active(out.world))||!eq(active(checked.world),active(full.world))||
     !eq([...full.world.disabled].sort(),[...out.world.disabled].sort())||!eq(full.world.items,checked.world.items))
     throw Error('Branch independent replay mismatch: '+(checked?.reason||full.reason||'state'));
   const researchTrace=traceOf(full),novelty=[...new Set(researchTrace.filter(t=>t.index>=prefixLength).flatMap(t=>t.added).filter(id=>!covered.has(id)))].sort();
   if(!eq(novelty,out.newIds))throw Error('Branch novelty mismatch');
   const finalActive=active(full.world);
   const route={profileId:parent.profileId,name:parent.name+' · 대체 분기 '+(out.target),candidateId,
     originalResultHash:parent.originalResultHash,allowedDifficulties:full.campaignContext.allowedDifficulties,steps,researchTrace,
     finalActive,finalDisabled:[...full.world.disabled].sort(),conditional:full.conditional,
     parentCandidateId:parent.candidateId,parentRouteHash:parent.routeHash,prefixLength,newDiscoveries:novelty,
     branchChoice:{kind:out.checkpoint.kind,decisionIndex:out.checkpoint.decision,originalStep:out.originalStep,
       alternativeIndex:prefixLength+out.alternativeOffset,alternativeStep:out.alternativeStep,target:out.target},
     parentActiveLost:parent.finalActive.filter(id=>!finalActive.includes(id)).sort(),
     prefixActiveLost:out.prefixActive.filter(id=>!finalActive.includes(id)).sort()};
   route.routeHash=await registeredRouteHash(base.sourceHash,route);route.branchHash=await branchHash(baseHash,route);
   result.routes.push(route);seen.add(candidateId);branchKeys.add(forkKey);receipt.produced++;receipt.status='PRODUCED';
   for(const id of novelty)covered.add(id);for(const id of finalActive)finalSeen.add(id);
   for(const s of steps){const k=branchOptionKey(s);if(k)observedFree.add(k);}
   console.log('BRANCH_PRODUCED '+parent.candidateId+' '+prefixLength+' -> '+out.target+' / '+novelty.length+' new topics');
  }
 }catch(e){receipt.status=receipt.produced?'PARTIAL_REPLAY_REJECTION':'REPLAY_OR_SOURCE_REJECTED';receipt.reason=e.message;}
 result.attempts.push(receipt);
}
result.summary={baseRoutes:base.routes.length,baseDiscovered:initial,extensionRoutes:result.routes.length,newDiscoveries:covered.size-initial,totalDiscovered:covered.size,
 freeBranches:result.routes.filter(r=>r.branchChoice.kind==='FREE_ALTERNATIVE').length,
 closureBranches:result.routes.filter(r=>r.branchChoice.kind==='CLOSURE_ALTERNATIVE').length,
 structuralOnly:result.routes.filter(r=>!r.newDiscoveries.length).length,
 suffixSteps:result.routes.reduce((n,r)=>n+r.steps.length-r.prefixLength,0),seedsExamined:result.attempts.length,
 checkpointsExamined:result.attempts.reduce((n,r)=>n+r.checkpoints,0),alternativeAttempts:result.attempts.reduce((n,r)=>n+r.attempted,0),
 rejected:result.attempts.filter(a=>a.reason).length};
await bindRegisteredPack(data,catalog,await mergeBranchExtensions(base,result,data));
const output=option('out','build/research-forward/branch-expansions.json');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');
console.log('FORWARD_BRANCH_SUMMARY '+JSON.stringify(result.summary));
