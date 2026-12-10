import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-gdx002-20261210.mjs');
assert.equal(sha(src),'202a0d9f9123b8c4964e235da9ecf4405e5aef19b6ce3b531dedc5df991d0f23');
let s=src.toString();
function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
patch("const trial=newFast.newForwardSession(recovery",`const item='STR_GDX_005',script='gdxPrisonMission',prisonStage='STR_LOC_GDX_PRISON',terrain='GDX_PRISON',blockName='ABASE_03';
const proof=JSON.parse(JSON.stringify(recovery.itemSupply[item]));
const map=proof.mapLoot.sources.find(x=>x.terrain===terrain&&x.block===blockName&&x.placement==='fixedOnBlock');
assert(map&&map.count===1);
const path=map.missionPaths.find(x=>x.script===script&&x.deployment===prisonStage);assert(path);
const f=rawLines['Piratez_Factions.rul'],p=rawLines['Piratez_Planet.rul'],ms=rawLines['Piratez_Mapscripts.rul'];
const check=(lines,from,to,parts)=>{const t=lines.slice(from-1,to).join(String.fromCharCode(10));for(const x of parts)assert(t.includes(x),x);return {from,to};};
const rawEvidence={script:check(f,32964,32977,['STR_LOC_GDX_PRISON: 100','STR_GDX_004: true','STR_LOC_GDX_PRISON_DONE: false','executionOdds: 100','startDelay: 1000','randomDelay: 40000']),deployment:check(f,60386,60408,['startingCondition: STR_STARCON_PRISON','unlockedResearch: STR_LOC_GDX_PRISON_DONE','- GDX_PRISON']),terrain:check(p,18551,18562,['name: GDX_PRISON','script: GDX_PRISON']),block:check(p,18640,18648,['name: ABASE_03','groups: 7','STR_GDX_005:','[15, 2, 1]']),selector:check(ms,3010,3015,['groups: 7','size: 2','executions: 1'])};
const nativeGeo=readFileSync('D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Geoscape/GeoscapeState.cpp');assert.equal(sha(nativeGeo),'1a2f7181917954c750c1cd6b54b3f55ffd55e8a025c120133cb84b8887ff3027');assert(nativeGeo.toString().includes('isNewMonth ? mod->getMissionScriptList() : mod->getAdhocScriptList()'));
const priorWeights=structuredClone(path.monthWeights);
assert.equal(path.executionOdds,100);assert(path.researchPositive.includes('STR_GDX_004'));assert(path.researchNegative.includes('STR_LOC_GDX_PRISON_DONE'));
path.monthWeights=[...path.monthWeights.filter(x=>x.month!==11),{month:11,weight:100}].sort((a,b)=>a.month-b.month);
recovery.itemSupply[item]=proof;
let prison=null;
const trial=newFast.newForwardSession(recovery`);
patch("if(a.type==='advanceMonth'&&a.month===trial.current().month)",`if(i===267){
 const w=trial.current();assert.equal(w.month,10);assert(w.researched.has('STR_GDX_004')&&!w.disabled.has('STR_GDX_004'));assert(!w.researched.has('STR_LOC_GDX_PRISON_DONE'));
 const next=trial.append({type:'advanceMonth',month:11});assert(next.ok,next.reason);
 edits.push({beforeOriginalIndex:i,insert:{type:'advanceMonth',month:11}});
 const bad=trial.append(a);assert(!bad.ok);a.mapLootEvidence.month=11;
 prison={month:11,preMonth:10,gateGDX004:true,gatePrisonDone:false,priorWeights,projectedWeights:path.monthWeights,negativeOldMonth:bad.reason,rawEvidence};
 }
 if(a.type==='advanceMonth'&&a.month<=trial.current().month)`);
patch("const r=trial.append(a);if(!r.ok)", "const r=trial.append(a);if(i===267)prison.accepted=r.ok;if(!r.ok)");
patch("schema:'ALT4_GDX002_MONTH_REPAIR_V1',accepted","schema:'ALT4_GDX005_MONTH_REPAIR_V1',prison,accepted");
patch("docs/ALT4_JACKASS_GDX002_20261210.json","docs/ALT4_JACKASS_GDX005_20261210.json");
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
