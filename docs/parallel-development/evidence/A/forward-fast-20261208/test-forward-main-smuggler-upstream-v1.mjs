import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-smuggler-chain-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'6ac1ff241eef9b14977396f654651543f1665219b8a646bab699bd614e4fe7c8');
assert.equal(sha(readFileSync(new URL('forward-main-smuggler-chain-v1-result.json',import.meta.url))),'ff6aef738f7750b6a2fe66df229b10fa97bf968064e5b8d99877794ccf578b09');
for(const n of ['forward-main-smuggler-upstream-v1-pending.json','forward-main-smuggler-upstream-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__upstreamTransform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...previousV3Result.route]});",String.raw`
const prevChainBytes=local('forward-main-smuggler-chain-v1-result.json'),prevChain=JSON.parse(prevChainBytes);
assert.equal(sha(prevChainBytes),'ff6aef738f7750b6a2fe66df229b10fa97bf968064e5b8d99877794ccf578b09');assert(prevChain.independentReplay);
assert.deepEqual(smugglerProofs,prevChain.freshProof.smugglerChain.sources);
const pd='STR_POLIS_DONE',citypass='STR_BOUNTY_HUNTING_PRIZE_CITY_PASS',battery='STR_NUCLEAR_BATT',procurement='STR_ILLEGAL_DATA_PROCUREMENT';
const polisDone=localMission('rajdNaMiasto','STR_LOC_POLIS','REGION_POLIS','STR_CIVILIANZ_CITY',[citypass],[],36);
assert(polisDone.dep.lines.includes('    unlockedResearch: '+pd)&&polisDone.dep.lines.includes('    startingCondition: STR_STARCON_CITY'));
const rawPolisSource={deployment:polisDone.path.deployment,reward:'mission-success',startingCondition:'STR_STARCON_CITY',scripts:[{...polisDone.path,mode:'fixed'}]};
pSpawn={...pSpawn,missionResearchSources:{...pSpawn.missionResearchSources,[pd]:[...(pSpawn.missionResearchSources[pd]??[]).filter(x=>x.deployment!==polisDone.path.deployment),rawPolisSource]}};
const vault='STR_LOC_UAC_VAULTS',vaultGate='STR_MISSION_UAC_VAULTS',vs=topBlocks(fl,'type','UACVaults')[0],vm=topBlocks(fl,'type',vault).find(x=>x.lines.includes('    raceWeights:')),vd=topBlocks(fl,'type',vault).find(x=>x.lines.includes('    data:')),vt=topBlocks(pl,'name','UAC_VAULTS')[0],vmap=topBlocks(ml,'type','UAC_VAULTS')[0];
assert(vs.lines.includes('    maxRuns: 5')&&vs.lines.includes('    avoidRepeats: 5')&&vs.lines.includes('    firstMonth: 0')&&vs.lines.includes('    executionOdds: 35')&&vs.lines.includes('        '+vault+': 100')&&vs.lines.includes('      '+vaultGate+': true'));
assert.deepEqual(vs.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      '+vaultGate+': true']);assert(vm.lines.includes('          STR_DOOM: 100')&&vm.lines.includes('    waves: *dummyWave')&&vd.lines.includes('      - UAC_VAULTS')&&vd.lines.includes('    startingCondition: STR_STARCON_UNDERGROUND'));
const vi=vt.lines.indexOf('      - name: UACVAULT_21'),vb=vt.lines.slice(vi,vt.lines.findIndex((x,i)=>i>vi&&/^      - name: /.test(x))<0?vt.lines.length:vt.lines.findIndex((x,i)=>i>vi&&/^      - name: /.test(x)));
assert.deepEqual(vb.slice(0,5),['      - name: UACVAULT_21','        width: 20','        length: 20','        groups: 4','        items:']);assert.equal(vb[vb.indexOf('          '+battery+':')+1],'            - [12, 5, 0]');
assert.equal(vmap.lines.filter((x,i)=>x==='      groups: 4'&&vmap.lines[i+1]==='      size: 2'&&vmap.lines[i+2]==='      executionChances: 50').length,4);
assert(!topBlocks(rr,'type',battery)[0].lines.some(x=>/recover: false|recoverable: false/.test(x)));
const vaultSource={placement:'fixedOnBlock',count:1,terrain:'UAC_VAULTS',block:'UACVAULT_21',missionPaths:[{deployment:vault,mission:vault,script:'UACVaults',firstMonth:0,lastMonth:-1,executionOdds:35,monthWeights:[{month:57,weight:100}],researchPositive:[vaultGate],researchNegative:[],itemPositive:[],itemNegative:[]}]};
const oldBattery=pSpawn.itemSupply[battery]??{},mapBattery=oldBattery.mapLoot??{},batteryRows=mapBattery.sources??[];
pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[battery]:{...oldBattery,exists:true,mapLoot:{...mapBattery,sourceCount:batteryRows.length+1,sources:[...batteryRows,vaultSource]}}}};
const upstreamProof={polis:rawPolisSource,polisRaw:{script:polisDone.sc,mission:polisDone.m,deploymentLine:polisDone.dep.line},vault:{source:vaultSource,script:vs,mission:vm,block:vb,selector:vmap,limitPolicy:'One conditional claim only; no prior recorded UACVaults mission in modeled route; original cap 5, actual campaign mission counters not certified.'}};
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevChain.route]});
`);
 edit("plan('STR_TEC_052');\ndirectClaim('STR_TEC_053'",String.raw`
freshProof.upstream=upstreamProof;
const recipeEligible=r=>(r.requires??[]).every(id=>active(q.current(),id))&&(r.requiresBaseFunc??[]).every(id=>q.current().baseFunctions.has(id))&&Object.entries(r.requiredItems??{}).every(([id,n])=>stock(id)>=n)&&q.current().funds>=(r.cost??0);
const batRecipes=(pSpawn.itemSupply[battery]?.manufacture??[]),batRandom=(pSpawn.itemSupply[battery]?.randomManufacture??[]);
console.log('UPSTREAM STATE '+JSON.stringify({citypass:active(q.current(),citypass),vault:active(q.current(),vaultGate),polisSources:pSpawn.missionResearchSources[pd],batteryStock:stock(battery),batteryRecipes:[...batRecipes,...batRandom].map(r=>({id:r.id,eligible:recipeEligible(r),requiredItems:r.requiredItems,stock:Object.fromEntries(Object.keys(r.requiredItems??{}).map(k=>[k,stock(k)]))})),procMissing:missing(procurement)}));
if(!active(q.current(),pd)&&active(q.current(),citypass))apply({type:'missionResearch',research:pd,deployment:'STR_LOC_POLIS',script:'rajdNaMiasto',assumeOutcome:true},'polis-mission');
if(!active(q.current(),battery)){
 for(const r of batRecipes.filter(recipeEligible)){if(stock(battery))break;apply({type:'manufacture',item:battery,recipe:r.id,count:1},'battery-disassembly:'+r.id);}
 for(const r of batRandom.filter(recipeEligible)){if(stock(battery))break;apply({type:'manufacture',item:battery,recipe:r.id,count:1,assumeOutcome:true},'battery-random:'+r.id);}
 if(!stock(battery)&&active(q.current(),vaultGate)){
  assert(!q.exportRoute().steps.some(x=>x.script==='UACVaults'||x.mapLootEvidence?.script==='UACVaults'));
  const c=mod.mapSpecimenRoutes(pSpawn,battery,1,q.current().month).find(x=>x.evidence.terrain==='UAC_VAULTS'&&x.evidence.block==='UACVAULT_21'&&x.evidence.script==='UACVaults');
  if(c){const r={type:'externalInputs',items:{[battery]:1},functions:[],funds:0,assumption:true,reason:'Conditional UAC vault group4 block selection and successful intact recovery; one claim in modeled campaign',mapLootEvidence:c.evidence};assert(mod.checkMapSpecimenAssumption(q.current(),r,pSpawn).ok);if(apply(r,'vault-battery')){const n=q.actionCount();assert(!q.append(r).ok);assert.equal(q.actionCount(),n);}}
 }
 study(battery);
}
if(active(q.current(),battery))plan(procurement);
if(active(q.current(),pd)&&active(q.current(),procurement))plan('STR_TEC_052');
directClaim('STR_TEC_053'`);
 edit('priorSha:sha(previousV3),scope:digest({prior:previousV3Result.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevChainBytes),scope:digest({prior:prevChain.scope,projection:scope(pSpawn),freshProof})');
 t=t.replaceAll('forward-main-smuggler-chain-v1-pending.json','forward-main-smuggler-upstream-v1-pending.json').replaceAll("new URL('forward-main-smuggler-chain-v1-result.json'","new URL('forward-main-smuggler-upstream-v1-result.json'").replace('XPZ_A_MAIN_SMUGGLER_CHAIN_V1','XPZ_A_MAIN_SMUGGLER_UPSTREAM_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-smuggler-chain-v1-pending.json','forward-main-smuggler-chain-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__upstreamTransform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
