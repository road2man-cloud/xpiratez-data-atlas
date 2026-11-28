// V153: quest supply and ordered mission research.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {continueDreamlinkOrder} from './campaign-forward-dreamlink-order-v155.mjs';
import {createTrophySupply} from './campaign-forward-trophy-supply-v154.mjs';
import {createQuestSupply} from './campaign-forward-quest-supply-v153.mjs';
import {createMedicalSupply} from './campaign-forward-medical-supply-v152.mjs';
import {createAdvancedSupply} from './campaign-forward-advanced-supply-v151.mjs';
import {createMapSupply} from './campaign-forward-map-supply-v150.mjs';
import {createResearchSupply} from './campaign-forward-research-supply-v148.mjs';
import {createWarriorSupplyGate} from './campaign-forward-warrior-supply-v147.mjs';
import {createPrimalGate} from './campaign-forward-primal-gate-v146.mjs';
import {createRejectPowerGate} from './campaign-forward-reject-power-gate-v145.mjs';
import {createOccultGate} from './campaign-forward-occult-gate-v144.mjs';
import {createPriestSupplyGate} from './campaign-forward-priest-supplies-v143.mjs';
import {createExpeditionGate} from './campaign-forward-expedition-gate-v142.mjs';
import {produceGraph} from './campaign-forward-graph-core-v132.mjs';
import {createSourceFunctionGate} from './campaign-forward-source-functions-v140.mjs';
import {createBookGate} from './campaign-forward-book-gate-v139.mjs';
import {createOfficerGate} from './campaign-forward-officer-gate-v138.mjs';
import {createDiskGate} from './campaign-forward-disk-gate-v136.mjs';
import {createBountyGate} from './campaign-forward-bounty-gate-v135.mjs';
import {createFoodEventGate} from './campaign-forward-food-events-v134.mjs';
import {createEncounterGate} from './campaign-forward-encounter-gate-v124.mjs';
import {createEventGate} from './campaign-forward-event-gate-v123.mjs';
import {createSupplyActions} from './campaign-forward-supply-v121.mjs';
import {eligibleTransformation} from '../public/soldiers/modern/eligibility.js';
import {convergeResearch} from './campaign-forward-convergence-v131.mjs';
import {createGoalPlanner} from './campaign-forward-goal-planner-v130.mjs';
import {facilityMaterials} from '../public/soldiers/modern/campaign-start-construction-v1.js';
import {purchaseVerdict} from '../public/soldiers/modern/campaign-start-reachability-v1.js';
import {careerStatVectors} from '../public/soldiers/modern/campaign-start-career-actions-v1.js';
import {START_RESEARCH,campaignStartWorld,labVerdict} from '../public/soldiers/modern/campaign-start-gate-v1.js';
const opts=Object.fromEntries(process.argv.slice(2).map(s=>{const m=/^--([a-z-]+)=(.+)$/.exec(s);assert(m,'invalid option '+s);return [m[1],m[2]]}));
const req=k=>{assert(opts[k],'missing --'+k);return opts[k]};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=path.resolve(opts.root||'.'),game=req('game'),out=path.resolve(req('out'));
const prefix=read(path.join(root,'public/data/campaign-start-gold-v3.json'));
const data=read(path.join(root,'public/data/soldiers-modern-index.json'));
const source=data.meta.source.metadataSha256;
assert.equal(data.meta.mod.version,'v.o2');
assert.equal(prefix.sourceMetadataSha256,source);
assert.equal(prefix.snapshot.sourceFingerprint,source);
assert.deepEqual([...prefix.initialResearch].sort(),Object.keys(START_RESEARCH).sort());
assert(!prefix.snapshot.researched.length&&!prefix.snapshot.disabled.length);
const yaml=createRequire(path.join(root,'package.json'))('js-yaml');
const files={},research={},items={},facilities={},events={},eventScripts={},manufacture={},alienDeployments={},alienMissions={},missionScripts={},ufos={},alienRaces={},regions={},textures={},units={},armors={},crafts={},startingConditions={},terrains={},mapScripts={};
let saleCoefficients=null;
function load(file,expected){
 const bytes=fs.readFileSync(file),name=path.basename(file),digest=sha(bytes);
 assert.equal(digest,expected||prefix.sourceFiles[name],'source hash mismatch '+name);
 files[name]=digest;
 const doc=yaml.load(bytes.toString('utf8'),{json:true})||{};
 if(doc.sellPriceCoefficient)saleCoefficients=doc.sellPriceCoefficient;
 for(const t of doc.globe?.textures||[])textures[t.id]={...textures[t.id],...t};
 for(const [k,dst] of Object.entries({research,items,facilities,events,eventScripts,manufacture,alienDeployments,alienMissions,missionScripts,ufos,alienRaces,regions,units,armors,crafts,startingConditions,terrains,mapScripts}))for(const row of doc[k]||[]){
  if(row.delete){delete dst[row.delete];continue;}
  const id=row.type||row.name||row.id;if(id)dst[id]={...dst[id],...row};
 }
}
for(const n of ['vars','startingBase','facilities','items','research'])load(path.join(game,'standard/xcom1',n+'.rul'));
for(const e of [...data.meta.source.rules].sort((a,b)=>a.file.localeCompare(b.file,'en')))load(path.join(game,'user/mods/Piratez/Ruleset',e.file),e.sha256);
for(const [n,h] of Object.entries(prefix.sourceFiles))assert.equal(files[n],h,'prefix source mismatch '+n);
const researchGrants={};
for(const [id,r] of Object.entries(research)){
 const grants={};if(r.spawnedItem&&items[r.spawnedItem])grants[r.spawnedItem]=r.spawnedItemCount??1;
 for(const k of r.spawnedItemList||[])if(items[k])grants[k]=(grants[k]||0)+1;
 if(Object.keys(grants).length)researchGrants[id]=grants;
}
data.campaignAssets={sourceFingerprint:source,facilities,items,researchGrants};
data.originRows=read(path.join(root,'public/data/soldier-acquisition-progression-20261102.json')).rows;
data.sourceItemIds=new Set(read(path.join(root,'public/data/soldier-source-catalog.json')).itemIds);
const gate=createEventGate(data,{events,eventScripts,files});
const snapshot=structuredClone(prefix.snapshot);
const encounter=createEncounterGate(data,snapshot,{files,facilities,items,research,events,eventScripts,alienDeployments,alienMissions,missionScripts,ufos,alienRaces,regions,textures,units,armors},gate,root);
const medical=createFoodEventGate(data,snapshot,{files,events,eventScripts,items},encounter,root);
const bounty=createBountyGate(data,snapshot,{files,events,eventScripts,items,manufacture},medical,root);
const disk=createDiskGate(data,snapshot,{files,events,eventScripts,items,facilities,research},bounty,root);
const officer=createOfficerGate(data,snapshot,{files,items,facilities,events,eventScripts,saleCoefficients},disk,root);
const book=createBookGate(data,snapshot,{files,events,eventScripts,items,research},officer,root);
const sourceFunctions=createSourceFunctionGate(data,snapshot,{facilities},book,root,game);
const expedition=createExpeditionGate(data,snapshot,{files,items,manufacture,events,eventScripts,facilities},sourceFunctions,root);
const priestSupply=createPriestSupplyGate(data,snapshot,{files,events,eventScripts,items,facilities,research},expedition,root);
const occult=createOccultGate(data,snapshot,{files,events,eventScripts,items,research},priestSupply,root);
const rejectGate=createRejectPowerGate(data,snapshot,{files,items,events,eventScripts,facilities,manufacture},occult,root);
const primal=createPrimalGate(data,snapshot,{files,items,research,manufacture,crafts,startingConditions,missionScripts,alienMissions,alienDeployments,regions},rejectGate,root);
const warrior=createWarriorSupplyGate(data,snapshot,{files,items,manufacture,alienRaces,alienMissions,alienDeployments,units,armors},primal,root);
const researchSupply=createResearchSupply(data,snapshot,{files,items,manufacture,events,eventScripts,alienRaces,alienMissions,alienDeployments,missionScripts,units,armors,ufos},warrior);
const mapSupply=createMapSupply(data,snapshot,{items,manufacture,missionScripts,alienMissions,alienDeployments,ufos,terrains},researchSupply);
const advancedSupply=createAdvancedSupply(data,snapshot,{events,eventScripts,items,research,missionScripts,alienMissions,alienDeployments,ufos,alienRaces,units,armors},mapSupply);
const medicalSupply=createMedicalSupply(data,snapshot,{files,items,manufacture,events,eventScripts,alienRaces,alienMissions,alienDeployments,missionScripts,units,armors,ufos},advancedSupply,root);
const questSupply=createQuestSupply(data,snapshot,{files,items,research,events,eventScripts,manufacture,missionScripts,alienMissions,alienDeployments,ufos,terrains,mapScripts,crafts,startingConditions},medicalSupply,root);
const trophySupply=createTrophySupply(data,snapshot,{files,items,manufacture,missionScripts,alienMissions,alienDeployments,alienRaces,units,startingConditions},questSupply);
// Focused, streaming replay. V154 graph is immutable; only route receipts
// are emitted, not a purported merged graph or complete training ledger.
const priorBytes=fs.readFileSync(path.resolve(req('prior'))),index=read(path.resolve(req('prior-index')));
assert.equal(index.graphSha256,sha(priorBytes));assert.equal(index.sourceFingerprint,source);
const priorGraph=JSON.parse(gunzipSync(priorBytes));assert.equal(priorGraph.version,154);assert.equal(priorGraph.sourceFingerprint,source);
const byId=new Map(priorGraph.nodes.map(n=>[n.id,n])),chain=[];
let n=byId.get(priorGraph.convergence.end);assert(n);
while(n.parent){chain.push(n);n=byId.get(n.parent);assert(n);}
chain.reverse();assert.equal(n.id,priorGraph.initial);
const rootNode=n,goal=chain.at(-1),originalActions=chain.map(n=>n.parentAction);
const gi=originalActions.findIndex(a=>a.type==='conditionalCapGrowth'),ti=originalActions.findIndex(a=>a.type==='transform');
assert(gi>0&&ti>gi&&originalActions.at(-1).transform==='STR_DREAMLINK_TRAINING');
const checkpoints=new Set([chain[gi-1].id,chain[ti-1].id,chain.at(-2).id,goal.id]),entries=[],newNodes=new Map();
function stats(w){const m=w.soldiers.find(s=>s.id==='origin'&&s.state.exactStats&&!s.state.retired);assert(m);return careerStatVectors(m,data);}
function apply(w,a){
 if(['externalInputs','campaignContext'].includes(a.type))return {ok:false,reason:'external state forbidden'};
 if(['research','repeatResearch'].includes(a.type)){
  const v=labVerdict(w,a.id,data,{repeat:a.type==='repeatResearch'});if(!v.ok)return {ok:false,reason:v.reason};
 }
 try{return trophySupply.apply(structuredClone(w),a,data);}catch(e){return {ok:false,reason:String(e.message||e)};}
}
let w=campaignStartWorld(data,snapshot);
for(let i=0;i<chain.length;i++){
 const node=chain[i],a=node.parentAction,r=apply(w,a);
 assert(r.ok,'baseline replay '+i+': '+r.reason);w=r.world;
 assert.deepEqual([...w.researched].sort(),node.researched,'research drift at '+i);
 assert.deepEqual([...w.disabled].sort(),node.disabled,'disabled drift at '+i);
 if(checkpoints.has(node.id))entries.push({w:structuredClone(w),n:node});
}
assert.deepEqual(stats(w).permanentStats,priorGraph.convergence.finalVector);
const receipts=new Map();
function step(w,n,a){
 const id='v155-'+sha(JSON.stringify([n.id,a]));
 if(receipts.has(id)){const r=receipts.get(id);return {ok:true,w:structuredClone(r.w),n:r.n};}
 const r=apply(w,a);if(!r.ok)return r;
 const z=r.world;
 if(a.type==='transform'){
  const m=z.soldiers.find(s=>s.id==='origin');if(!m?.state.history.has(a.transform))return {ok:false,reason:'missing training history after transform'};
 }
 // IDs are action-chain hashes, not canonical V154 world hashes.
 const next={id,parent:n.id,parentAction:a,researched:[...z.researched].sort(),disabled:[...z.disabled].sort()};
 newNodes.set(id,next);
 // Store only the action receipt, not every complete world.
 return {ok:true,w:z,n:next};
}
const c=continueDreamlinkOrder({entries,step,priorGraph,supply:trophySupply,data,stats});
function route(id){
 const a=[];let n=newNodes.get(id)||byId.get(id);assert(n);
 while(n.parent){a.push(n.parentAction);n=newNodes.get(n.parent)||byId.get(n.parent);assert(n);}
 assert.equal(n.id,priorGraph.initial);return a.reverse();
}
const routes=c.lanes.filter(l=>l.complete).map(l=>{const actions=route(l.end);return {lane:l.lane,finalSum:l.finalSum,permanentStats:l.finalVector,raw:l.finalRaw,growthCount:l.growthCount,optionalSecondGrowth:l.optionalSecondGrowth,actionCount:actions.length,actionHash:sha(JSON.stringify(actions)),actions,history:l.history,gameCertified:false};});
const record={version:155,mode:'focused-replay',sourceFingerprint:source,priorGraphSha256:sha(priorBytes),scope:c.scope,baseline:{actionCount:originalActions.length,actionHash:sha(JSON.stringify(originalActions)),stats:stats(w).permanentStats},convergence:c,priorGraphUnchanged:true,routes:routes.map(({actions,...r})=>r),gameCertified:false,registered:false};
fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('v155-focused-order-report.json',record);
write('v155-focused-order-routes.json',{version:155,sourceFingerprint:source,priorGraphSha256:sha(priorBytes),routes,gameCertified:false,registered:false});
const best=routes.filter(x=>!x.optionalSecondGrowth).sort((a,b)=>b.finalSum-a.finalSum||b.permanentStats.tu-a.permanentStats.tu)[0];
if(best)write('v155-focused-best-route.json',{version:155,sourceFingerprint:source,priorGraphSha256:sha(priorBytes),conditionalModel:true,gameCertified:false,...best});
console.log(JSON.stringify({version:155,baseline:record.baseline,bestLane:c.bestLane,replays:c.replays.map(r=>({lane:r.lane,ok:r.ok,replayed:r.replayed,omitted:r.omitted.length,skipped:r.skippedSupply.length,replacements:r.replacement.length,failed:r.failed,missingResearch:r.missingResearch})),lanes:routes.map(({actions,...r})=>r),incomplete:c.lanes.filter(l=>!l.complete).map(l=>({lane:l.lane,missing:l.missingTraining,results:l.results.map(r=>[r.id,r.ok])})),rejected:c.rejected.slice(-5),files:fs.readdirSync(out).map(n=>[n,fs.statSync(path.join(out,n)).size])}));
