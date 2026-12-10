import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-rank-20261210.mjs');
assert.equal(sha(src),'b23b3c76565f92e16bcf460276d30441f33cbd5719588c9f2b70ef0fa6f6188a');
let s=src.toString();
const anchor='s=s.replace(anchor,extra+anchor);';
assert.equal(s.split(anchor).length,2);
const additions=[
["let prison=null; const rankChecks=[]; let startResearch=new Set();",`let prison=null; const rankChecks=[]; let startResearch=new Set(); const captureChecks=[];
const factions=yaml.load(readFileSync(rawRoot+'/Piratez_Factions.rul','utf8'));
const rawScript=factions.missionScripts.find(x=>x.type==='guildAngryAdvance'),rawMission=factions.alienMissions.find(x=>x.type==='STR_ALIEN_HARVEST'),rawRace=factions.alienRaces.find(x=>x.id==='STR_ETHEREAL'),rawDeploy=factions.alienDeployments.find(x=>x.type==='STR_VESSEL_SOTL');
assert(rawScript&&rawMission&&rawRace&&rawDeploy);
const bucket=(o,m)=>o[Object.keys(o).map(Number).filter(k=>k<=m).sort((a,b)=>b-a)[0]];
const ssEth=await import(root+'actual/public/soldiers/modern/specimen-supply.js');
const liveIndices=new Set([1816,1819,1821,1824]);`],
["if(a.type==='eventResearch'&&a.script.startsWith('STR_CAPTAINS_RANK_'))",`if(liveIndices.has(i)){
const w=trial.current(),e=a.mapLootEvidence,m=w.month;assert.equal(m,26);
assert(startResearch.has('STR_GUILD_ANGRY'));assert.equal(rawScript.executionOdds,40);assert.equal(bucket(rawScript.missionWeights,m).STR_ALIEN_HARVEST,20);assert.equal(bucket(rawMission.raceWeights,m).STR_ETHEREAL,20);assert.equal(rawMission.waves[e.wave-1].ufo,e.deployment);assert.equal(rawRace.members[e.captureRank],e.item);const row=rawDeploy.data[e.deploymentRow-1];assert.equal(row.alienRank,e.captureRank);assert(row.lowQty>=1);
const source=ssEth.mapSpecimenRoutes(recovery,e.item,1,m).find(x=>['placement','deployment','deploymentRow','mission','script','race','wave','captureUnit','captureRank'].every(k=>x.evidence[k]===e[k]));
if(!source){fail={index:i,phase:'source revalidation',reason:'no matching current-month indexed capture source'};break;}
const bad=ssEth.checkMapSpecimenAssumption(w,a,recovery);assert(!bad.ok);const corrected={...a,mapLootEvidence:source.evidence};const good=ssEth.checkMapSpecimenAssumption(w,corrected,recovery);assert(good.ok,good.reason);a.mapLootEvidence=source.evidence;captureChecks.push({index:i,item:e.item,oldMonth:e.month,month:m,rank:row.alienRank,lowQty:row.lowQty,highQty:row.highQty,scriptOdds:40,missionWeight:20,raceWeight:20,oldRejected:true,source:source.evidence});
} if(a.type==='eventResearch'&&a.script.startsWith('STR_CAPTAINS_RANK_'))`],
["schema:'ALT4_RANK_MONTH_REPAIR_V1',rankChecks,prison,accepted","schema:'ALT4_ETHEREAL_MONTH_REPAIR_V1',captureChecks,rankChecks,prison,accepted"],
["docs/ALT4_JACKASS_RANK_20261210.json","docs/ALT4_JACKASS_ETHEREAL_20261210.json"]
];
const code=additions.map(([a,b])=>'patch('+JSON.stringify(a)+','+JSON.stringify(b)+');').join(String.fromCharCode(10));
s=s.replace(anchor,"s=s.replace(anchor,extra+"+JSON.stringify(code)+"+anchor);");
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
