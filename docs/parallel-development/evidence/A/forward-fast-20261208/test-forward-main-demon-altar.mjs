import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const previous=readFileSync(new URL('test-forward-main-pyramid-spawn.mjs',import.meta.url));
assert.equal(createHash('sha256').update(previous).digest('hex'),'09206ef4002f2d3e9e727500a5b5538579bf9e6b8b83fb8c891fc30341f4e7d1');
let code=previous.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-a60-event-gates.mjs',import.meta.url)","new URL('test-forward-main-a60-event-gates.mjs',"+here+")");
code=code.replaceAll('JSON.stringify(import.meta.url)','JSON.stringify('+here+')');
edit("const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:full});assert.equal(digest(q.current()),latest.summary.finalWorldDigest);",String.raw`
const priorNewBytes=local('forward-main-pyramid-spawn-result.json'),priorNew=JSON.parse(priorNewBytes);
assert.equal(sha(priorNewBytes),'b0f66441c60b303c4e701a4e7737813faa4ec6244e1077207caae88422194f06');
assert(priorNew.independentReplay);
assert.equal(priorNew.scope,digest({prior:latest.scope,projection:scope(pSpawn),proof,spawnSource:sha(Buffer.from(spawnSource))}));
const replaySteps=[...a.route.steps,...priorNew.route],restored=engine.restoreForwardSession(pSpawn,{...a.route,steps:replaySteps});
assert.equal(restored.actionCount(),3240);assert.equal(restored.current().researched.size,2299);assert.equal(digest(restored.current()),priorNew.summary.finalWorldDigest);
const angel='STR_ANG_001',maiden='STR_MAIDEN_VICTIM',altar='STR_LOC_DEMON_SACRIFICE',raid='STR_MISSION_HARASSMENT_DEMONS',flock='STR_VESSEL_BOGEYMAN_FLOCK';
const ds=topBlocks(fl,'type','DemonicSacrifice')[0],dm=topBlocks(fl,'type',altar).find(x=>x.lines.includes('    waves: *dummyWave')),du=topBlocks(fl,'type',altar).find(x=>x.lines.includes('    battlescapeTerrainData:')),dd=topBlocks(fl,'type',altar).find(x=>x.lines.includes('    script: DEMON_SACRIFICE')),dmap=topBlocks(ml,'type','DEMON_SACRIFICE')[0];
assert(ds.lines.includes('    executionOdds: 32')&&ds.lines.includes('        '+altar+': 100'));assert.deepEqual(ds.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      STR_ANG_002: true']);assert(dm.lines.includes('          STR_APOCALYPSE_CULT: 100'));assert(dd&&dmap.lines.includes('      UFOName: '+altar)&&du.lines.includes('        - name: DEMONALTAR01'));
const mi=du.lines.indexOf('            '+maiden+':'),ai=du.lines.indexOf('            '+angel+':');assert.equal(du.lines[mi+1],'              - [9, 7, 1]');assert.equal(du.lines[ai+1],'              - [9, 14, 1]');assert(topBlocks(fl,'type',maiden)[0].lines.includes('    recover: true'));
const hs2=topBlocks(fl,'type','HarassmentDemons')[0],hm2=topBlocks(fl,'type',raid).find(x=>x.lines.includes('      - ufo: '+flock)),hu2=topBlocks(fl,'type',flock).find(x=>x.lines.includes('    battlescapeTerrainData:')),hd2=topBlocks(fl,'type',flock).find(x=>x.lines.includes('    data:'));
assert(hs2.lines.includes('    firstMonth: 8')&&hs2.lines.includes('    executionOdds: 25')&&hs2.lines.includes('    targetBaseOdds: 100')&&hs2.lines.includes('        '+raid+': 100'));assert.deepEqual(hs2.lines.filter(x=>/^      STR_.*: (true|false)$/.test(x)),['      STR_ANG_012: false']);
assert(hm2.lines.includes('        STR_DOOM: 100')&&hm2.lines.includes('      - ufo: '+flock));assert(hu2.lines.includes('      name: BEASTMANTOTEM')&&hu2.lines.includes('        - name: BEASTMANALTAR03')&&hd2);const hi=hu2.lines.indexOf('            '+angel+':');assert.equal(hu2.lines[hi+1],'              - [4, 4, 0]');
const ar=rawBlock('STR_ANG_002');assert(ar.lines.includes('      - '+angel));
const newProof={altar:{script:ds,mission:dm,ufo:{line:du.line,lines:du.lines.slice(0,28)},deployment:{line:dd.line,script:'DEMON_SACRIFICE'},map:dmap},harassment:{script:hs2,mission:hm2,ufo:hu2,deployment:{line:hd2.line}},ang002:ar,policy:'Only a conditional victory/interception and recovery; no extra funds or fabricated specimens. Explicit months 51..60 are derived from the raw unbounded positive weight bucket at month 0.'};
const months=Array.from({length:10},(_,i)=>({month:51+i,weight:100}));
const dsPath={deployment:altar,mission:altar,script:'DemonicSacrifice',executionOdds:32,firstMonth:0,lastMonth:-1,monthWeights:months,researchPositive:['STR_ANG_002'],researchNegative:[],itemPositive:[],itemNegative:[]};
const hsPath={deployment:flock,mission:raid,script:'HarassmentDemons',executionOdds:25,firstMonth:8,lastMonth:-1,monthWeights:months,researchPositive:[],researchNegative:['STR_ANG_012'],itemPositive:[],itemNegative:[]};
const sources=[[angel,{placement:'fixedOnBlock',count:1,terrain:'BEASTMANTOTEM',block:'BEASTMANALTAR03',missionPaths:[hsPath]}],[maiden,{placement:'fixedOnBlock',count:1,terrain:'DEMONSACRIFICE',block:'DEMONALTAR01',missionPaths:[dsPath]}]];
for(const [id,s] of sources){assert(pSpawn.sourceItemIds.has(id));const old=pSpawn.itemSupply[id]??{},map=old.mapLoot??{};pSpawn.itemSupply[id]={...old,exists:true,mapLoot:{...map,sourceCount:(map.sources??[]).length+1,sources:[...(map.sources??[]),s]}};}
const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:replaySteps});assert.equal(digest(q.current()),priorNew.summary.finalWorldDigest);
console.log('SUPPLY '+JSON.stringify({captain:['STR_CAPTAIN_RED','STR_CAPTAIN_JACKSORE','STR_CAPTAIN_YESRED_NOGREEN','STR_CAPTAIN_PURE_UP','STR_CAPTAIN_GOLD','STR_CAPTAIN_GREEN','STR_CAPTAIN_GRAY'].map(id=>[id,active(q.current(),id)]),corpse:pSpawn.itemSupply.STR_CYBERDISC_CORPSE,lootStock:Object.entries(q.current().items).filter(([k,v])=>k.includes('LOOTBOX_SCAVENGING')&&v>0),ang12:active(q.current(),'STR_ANG_012')}));
`);
edit("const ids=['STR_ANG_003','STR_ANG_004',guardian,'STR_ANG_007','STR_ZOMBIE_BRAIN','STR_ZOMBIE_DREAMS','STR_ANG_010','STR_CYBERDISC_CORPSE','STR_GNOMEDISC','STR_SHADOWREALM','STR_GDX_113','STR_GDX_114','STR_GDX_115'];","const ids=[angel,'STR_ANG_002',maiden,'STR_ANG_003_PREQ','STR_ANG_003','STR_ANG_004',guardian,'STR_ANG_007','STR_ZOMBIE_DREAMS','STR_ANG_010'];");
edit("for(const id of ids)plan(id);",String.raw`
function apply(step,tag){const n=q.actionCount(),h=digest(q.current()),r=q.append(step);let ok=r.ok;if(ok&&q.current().pendingFree){const t=q.current().pendingFree;ok=false;for(const id of t.choices){const nn=q.actionCount(),f=q.append({type:'freeResearch',source:t.source,research:id,assumeOutcome:t.choices.length>1});if(f.ok&&safe(q.current())){ok=true;break;}while(q.actionCount()>nn)q.undo();}}if(ok&&!safe(q.current()))ok=false;if(!ok){while(q.actionCount()>n)q.undo();assert.equal(digest(q.current()),h);}probes.push({tag,ok,reason:r.reason??null,added:q.actionCount()-n});console.log('DIRECT '+JSON.stringify(probes.at(-1)));return ok;}
function claim(id,src){if(active(q.current(),id)||q.current().items[id]>0)return;const p=src.missionPaths[0];if(!p.researchPositive.every(x=>active(q.current(),x))||p.researchNegative.some(x=>active(q.current(),x)))return;const m=Math.max(51,q.current().month);if(m>q.current().month&&!apply({type:'advanceMonth',month:m},'month:'+m))return;const e={item:id,terrain:src.terrain,block:src.block,deployment:p.deployment,mission:p.mission,script:p.script,month:m};apply({type:'externalInputs',items:{[id]:1},assumption:true,mapLootEvidence:e},'claim:'+id);}
claim(angel,sources[0][1]);plan(angel);plan('STR_ANG_002');claim(maiden,sources[1][1]);plan(maiden);
for(const id of ids.slice(3))plan(id);
`);
edit("priorActions:3239,priorResearch:2298","priorActions:3240,priorResearch:2299");
edit("schema:'XPZ_A_MAIN_PYRAMID_SPAWN_V1',priorSha:sha(latestBytes),scope:digest({prior:latest.scope,projection:scope(pSpawn),proof,spawnSource:sha(Buffer.from(spawnSource))}),proof,source,validation:","schema:'XPZ_A_MAIN_DEMON_ALTAR_V1',priorSha:sha(priorNewBytes),scope:digest({prior:priorNew.scope,projection:scope(pSpawn),newProof,sources}),newProof,sources,validation:");
edit("newSuffix:route.slice(3239)","newSuffix:route.slice(3240)");
code=code.replaceAll('forward-main-pyramid-spawn-pending.json','forward-main-demon-altar-pending.json');
// Replace output name only, preserving the prior checkpoint input.
edit("new URL('forward-main-pyramid-spawn-result.json',import.meta.url)","new URL('forward-main-demon-altar-result.json',import.meta.url)");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
