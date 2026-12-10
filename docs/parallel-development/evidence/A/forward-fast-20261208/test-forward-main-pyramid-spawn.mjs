import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const priorURL=new URL('test-forward-main-a60-event-gates.mjs',import.meta.url);
const prior=readFileSync(priorURL);
assert.equal(createHash('sha256').update(prior).digest('hex'),'5446a07fe9bdc00284733468d11356e4dfdfc61c9a006b891ab05629d988078d');
let prefix=prior.toString('utf8');
const cut=prefix.indexOf('const full=[...a.route.steps,...prev.route]');
assert(cut>0);
prefix=prefix.slice(0,cut);
function replaceOnce(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b);}
prefix=replaceOnce(prefix,"const modes=['old','new','actual'];","let spawnSource;const modes=['old','new','actual','spawn'];");
prefix=replaceOnce(prefix,"source:mode!=='old'&&p===corePath?","source:mode==='spawn'&&p==='public/soldiers/modern/specimen-supply.js'?spawnSource:mode!=='old'&&p===corePath?");
prefix=prefix.replaceAll('import.meta.url',JSON.stringify(import.meta.url));
const suffix=String.raw`
const latestBytes=local('forward-main-a60-event-gates-result.json'),latest=JSON.parse(latestBytes);
assert.equal(sha(latestBytes),'91929ec08aba5f2bbb89bc484429f2936f41f53e080cf4550eb3d699a94646eb');
assert(latest.independentReplay);
const full=[...a.route.steps,...latest.route],baseQ=fast.restoreForwardSession(pA60,{...a.route,steps:full});
assert.equal(baseQ.actionCount(),3239);assert.equal(baseQ.current().researched.size,2298);assert.equal(baseQ.current().month,50);assert.equal(baseQ.current().funds,2828900);assert.equal(digest(baseQ.current()),latest.summary.finalWorldDigest);
const guardian='STR_TOMB_GUARDIAN',spawnItem='STR_SPAWN_ENEMY_TOMB_GUARDIAN',mission='STR_LOC_ZOMBIE_PYRAMID',script='ZombiePyramids',mapScript='ZOMBIE_PYRAMID',block='PYRAMID_PORTAL';
const ms=topBlocks(fl,'type',script)[0],missions=topBlocks(fl,'type',mission),m=missions.find(x=>x.lines.includes('    waves: *dummyWave')),ufo=missions.find(x=>x.lines.includes('    battlescapeTerrainData:')),dep=missions.find(x=>x.lines.includes('    script: '+mapScript)),maps=topBlocks(ml,'type',mapScript)[0],sp=topBlocks(rr,'type',spawnItem)[0],live=topBlocks(fl,'type',guardian).find(x=>x.lines.includes('    liveAlien: true')),unit=topBlocks(fl,'type',guardian).find(x=>x.lines.includes('    race: STR_ZOMBIE')),gr=rawBlock(guardian);
assert(ms.lines.includes('    executionOdds: 36')&&ms.lines.includes('        '+mission+': 100'));assert.deepEqual(ms.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      STR_ANG_004: true','      STR_ANG_010: false']);assert(!ms.lines.some(x=>/^    (firstMonth|lastMonth|maxRuns|itemTriggers):/.test(x)));
assert(m.lines.includes('          STR_ZOMBIE: 100'));assert(dep.lines.includes('    unlockedResearch: STR_ZOMBIE_PYRAMID_DONE'));assert(ufo.lines.includes('        - name: '+block));assert(ufo.lines.includes('            '+spawnItem+': [9, 23]'));const bi=ufo.lines.indexOf('            '+spawnItem+':');assert(bi>0&&ufo.lines[bi+1]==='              - [4, 4, 0]');assert(maps.lines.includes('      UFOName: '+mission)&&maps.lines.includes('      executions: 3'));
assert(sp.lines.includes('    spawnUnit: '+guardian)&&sp.lines.includes('    spawnUnitFaction: 1')&&sp.lines.includes('    recover: false'));
assert(live.lines.includes('    recover: true')&&unit.lines.includes('    armor: TOMB_GUARDIAN_ARMOR'));assert(gr.lines.includes('    needItem: true')&&gr.lines.includes('    destroyItem: true'));
const proof={script:ms,mission:m,map:{line:ufo.line,block,spawnItem,fuse:[9,23],placement:ufo.lines[bi+1]},deployment:{line:dep.line,script:mapScript},mapSelector:maps.lines.slice(0,5),spawn:sp,live,unit:{line:unit.line,lines:unit.lines.slice(0,5)},research:gr,rawHashes:{factions:sha(factionRaw),rules:sha(readFileSync(rawRoot+'/Piratez.rul')),maps:sha(mapRaw)}};
const source={placement:'spawnedLiveCapture',count:1,oncePerCampaign:true,captureUnit:guardian,spawnItem,terrain:mission,block,mapScript,deployment:mission,missionPaths:[{deployment:mission,mission,script,race:'STR_ZOMBIE',wave:1,firstMonth:0,lastMonth:-1,executionOdds:36,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:['STR_ANG_004'],researchNegative:['STR_ANG_010'],itemPositive:[],itemNegative:[]}]};
const pSpawn={...pA60,itemSupply:{...pA60.itemSupply}};
assert(pA60.sourceItemIds.has(guardian));const gs=pSpawn.itemSupply[guardian]??{},gm=gs.mapLoot??{};
assert(!(gm.sources??[]).some(x=>x.placement==='spawnedLiveCapture'));
pSpawn.itemSupply[guardian]={...gs,exists:true,mapLoot:{...gm,sourceCount:(gm.sources??[]).length+1,sources:[...(gm.sources??[]),source]}};
function patch(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b);}
spawnSource=effective('public/soldiers/modern/specimen-supply.js').toString('utf8');
spawnSource=patch(spawnSource,"p==='deploymentItemSet'||p==='deploymentLiveCapture'","p==='deploymentItemSet'||p==='deploymentLiveCapture'||p==='spawnedLiveCapture'");
spawnSource=patch(spawnSource,"  if(deploymentPlacement(source.placement)){",\`  if(source.placement==='spawnedLiveCapture'){
   // Narrow v.o2 proof: one conditional live capture per campaign, not a loot item or fabricated rank.
   if(item!=='STR_TOMB_GUARDIAN'||source.captureUnit!==item||source.count!==1||(!allowPartial&&count!==1)||source.oncePerCampaign!==true||
      source.spawnItem!=='STR_SPAWN_ENEMY_TOMB_GUARDIAN'||source.terrain!=='STR_LOC_ZOMBIE_PYRAMID'||source.deployment!==source.terrain||
      source.block!=='PYRAMID_PORTAL'||source.mapScript!=='ZOMBIE_PYRAMID')continue;
   for(const path of list(source.missionPaths)){
    if(path.deployment!==source.deployment||path.mission!==source.deployment||path.script!=='ZombiePyramids'||path.race!=='STR_ZOMBIE'||path.wave!==1||
       path.executionOdds!==36||path.firstMonth!==0||path.lastMonth!==-1||
       JSON.stringify(path.monthWeights)!=='[{"month":0,"weight":100}]'||JSON.stringify(path.raceWeights)!=='[{"month":0,"weight":100}]'||
       JSON.stringify(path.researchPositive)!=='["STR_ANG_004"]'||JSON.stringify(path.researchNegative)!=='["STR_ANG_010"]'||
       JSON.stringify(path.itemPositive)!=='[]'||JSON.stringify(path.itemNegative)!=='[]')continue;
    const evidence={item,placement:source.placement,deployment:source.deployment,mission:path.mission,script:path.script,race:path.race,wave:path.wave,oncePerCampaign:true,captureUnit:item,spawnItem:source.spawnItem,terrain:source.terrain,block:source.block,mapScript:source.mapScript};
    const month=deploymentRecoveryMonth(path,currentMonth,m=>excludeEvidence({...evidence,month:m}));
    if(month!==null)out.push({evidence:{...evidence,month},researchPositive:path.researchPositive,researchNegative:path.researchNegative,itemPositive:[],itemNegative:[],...(allowPartial?{quantity:1}:{})});
   }continue;
  }
  if(deploymentPlacement(source.placement)){\`);
spawnSource=patch(spawnSource," if(deploymentPlacement(a?.placement)||deploymentPlacement(b?.placement))",\` if(a?.placement==='spawnedLiveCapture'||b?.placement==='spawnedLiveCapture')
  return !!a&&!!b&&a.placement===b.placement&&a.oncePerCampaign===true&&b.oncePerCampaign===true&&['item','deployment','mission','script','race','wave','captureUnit','spawnItem','terrain','block','mapScript'].every(k=>a[k]===b[k]);
 if(deploymentPlacement(a?.placement)||deploymentPlacement(b?.placement))\`);
spawnSource=patch(spawnSource," if(e.placement==='deploymentLiveCapture')return",\` if(e.placement==='spawnedLiveCapture')return {ok:true,notes:['Conditional map-spawn live capture: '+e.mission+' / '+e.spawnItem+' / '+e.block,'One bounded receipt, requires ANG004 active and ANG010 inactive; actual combat not certified']};
 if(e.placement==='deploymentLiveCapture')return\`);
const mod=await import(root+'spawn/public/soldiers/modern/specimen-supply.js');
const routes=mod.mapSpecimenRoutes(pSpawn,guardian,1,50).filter(x=>x.evidence.placement==='spawnedLiveCapture');assert.equal(routes.length,1);const e=routes[0].evidence;
assert.equal(mod.mapSpecimenRoutes(pSpawn,guardian,2,50).filter(x=>x.evidence.placement==='spawnedLiveCapture').length,0);
assert(!mod.sameMapSpecimenSource(e,{...e,spawnItem:'fake'}));
assert.equal(mod.mapSpecimenClaimKey(e),mod.mapSpecimenClaimKey({...e,month:51}));
const makeStep=e=>({type:'externalInputs',items:{[guardian]:1},assumption:true,mapLootEvidence:e});
const fixture={researched:new Set(['STR_ANG_004']),disabled:new Set(),month:50,items:{},otherItems:{}};
assert(mod.checkMapSpecimenAssumption(fixture,makeStep(e),pSpawn).ok);
assert(!mod.checkMapSpecimenAssumption({...fixture,researched:new Set()},makeStep(e),pSpawn).ok);
assert(!mod.checkMapSpecimenAssumption({...fixture,researched:new Set(['STR_ANG_004','STR_ANG_010'])},makeStep(e),pSpawn).ok);
assert(!mod.checkMapSpecimenAssumption(fixture,makeStep({...e,spawnItem:'fake'}),pSpawn).ok);
assert(!mod.checkMapSpecimenAssumption(fixture,{...makeStep(e),funds:1},pSpawn).ok);
const engine=await import(root+'spawn/'+corePath),planner=await import(root+'spawn/public/soldiers/modern/logical-research-route.js');
const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:full});assert.equal(digest(q.current()),latest.summary.finalWorldDigest);
const initial=q.current(),protectedIds=[...initial.researched].filter(id=>active(initial,id)),probes=[];
const safe=w=>!w.pendingFree&&protectedIds.every(id=>active(w,id))&&initial.mapClaimKeys.every(k=>w.mapClaimKeys.includes(k));
function issue(trial,mark){const route=trial.exportRoute().steps,seen=new Set();let month=0;for(let i=0;i<route.length;i++){const st=route[i];if(st.type==='advanceMonth')month=st.month;if(st.type==='eventResearch'||st.type==='eventItem'){const key=month+':'+st.script;if(i>=mark&&seen.has(key))return 'duplicate monthly script';seen.add(key);}}return !safe(trial.current())?'protected conflict':route.slice(mark).some(x=>x.type==='externalInputs'&&((Object.keys(x.items||{}).length&&!x.mapLootEvidence)||Number(x.funds||0)>0))?'unproven input':null;}
function plan(id){if(active(q.current(),id)||q.current().disabled.has(id))return;const mark=q.actionCount(),h=digest(q.current());const r=planner.produceLogicalResearchRoute(id,pSpawn,{newSession:()=>q,trustedForwardSession:true,requireAcquiredSpecimens:true,maxExternalUnits:0,preferMapLootEvidence:true,maxAttempts:240,maxVisits:1200,maxDepth:22,maxMethods:16,maxDependencyOrders:2,maxChoiceRetries:1,deadlineMs:Date.now()+7000,retainChoicePoints:true,preferOpen:protectedIds,preserveStockResearch:protectedIds,completionIssue:trial=>issue(trial,mark)});const ok=r.kind==='conditional-replayed'&&active(q.current(),id)&&!issue(q,mark);if(!ok){while(q.actionCount()>mark)q.undo();assert.equal(digest(q.current()),h);}probes.push({id,ok,kind:r.kind,reason:r.reason??null,added:q.actionCount()-mark});console.log('PROBE '+JSON.stringify(probes.at(-1)));}
const ids=['STR_ANG_003','STR_ANG_004',guardian,'STR_ANG_007','STR_ZOMBIE_BRAIN','STR_ZOMBIE_DREAMS','STR_ANG_010','STR_CYBERDISC_CORPSE','STR_GNOMEDISC','STR_SHADOWREALM','STR_GDX_113','STR_GDX_114','STR_GDX_115'];
const status=()=>ids.map(id=>({id,active:active(q.current(),id),disabled:q.current().disabled.has(id),stock:q.current().items[id]||0,missing:(rules[id]?.dependencies??[]).filter(k=>!active(q.current(),k))}));
const before=status();console.log('RESTORED '+JSON.stringify({actions:q.actionCount(),before}));
for(const id of ids)plan(id);
const final=q.current(),route=q.exportRoute().steps;assert(safe(final));const summary={priorActions:3239,priorResearch:2298,actions:q.actionCount(),research:final.researched.size,added:[...final.researched].filter(id=>!initial.researched.has(id)).sort(),lost:protectedIds.filter(id=>!active(final,id)),goals:goals.filter(id=>active(final,id)),month:final.month,funds:final.funds,finalWorldDigest:digest(final),actualGameCertified:false,productionChanged:false,finalAdmission:false};
const report={schema:'XPZ_A_MAIN_PYRAMID_SPAWN_V1',priorSha:sha(latestBytes),scope:digest({prior:latest.scope,projection:scope(pSpawn),proof,spawnSource:sha(Buffer.from(spawnSource))}),proof,source,validation:{positiveFixture:true,negativeGate:true,forgedSpawnRejected:true,quantityBound:true,duplicateReceiptKey:true,fundsRejected:true},summary,before,after:status(),probes,route:route.slice(a.route.steps.length),newSuffix:route.slice(3239),sourceBlobs:Object.fromEntries(pins),independentReplay:false};
writeFileSync(new URL('forward-main-pyramid-spawn-pending.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('EXECUTED '+JSON.stringify(summary));
const verify=engine.restoreForwardSession(pSpawn,{...a.route,steps:route});assert.equal(digest(verify.current()),digest(final));report.independentReplay=true;writeFileSync(new URL('forward-main-pyramid-spawn-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log('RESULT '+JSON.stringify({summary,probes,after:status(),independentReplay:true}));
}
}
}
}
`;
try{await import('data:text/javascript;base64,'+Buffer.from(prefix+suffix.replaceAll(String.fromCharCode(92,96),String.fromCharCode(96)).replaceAll('import.meta.url',JSON.stringify(import.meta.url))).toString('base64'));}catch(e){console.error(String(e?.message??e));process.exitCode=1;}
