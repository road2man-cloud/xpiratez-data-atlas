import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-ethereal-20261210.mjs');
assert.equal(sha(src),'55c5fec7c5c27a49890eab08efc53ed8acfd2ab2177482eb379fac3608504d9d');
let s=src.toString();
const anchor="const code=additions.map";
assert.equal(s.split(anchor).length,2);
const block=`if(i===1872){
const w=trial.current(),e=a.mapLootEvidence;assert.equal(w.month,28);
assert(w.researched.has('STR_CAPTAINS_RANK_10')&&!w.disabled.has('STR_CAPTAINS_RANK_10'));
const script=factions.missionScripts.find(x=>x.type===e.script),mission=factions.alienMissions.find(x=>x.type===e.mission),deploy=factions.alienDeployments.find(x=>x.type===e.deployment);
assert.equal(script.type,'ExtraSupervisions1');assert.equal(script.executionOdds,40);assert.equal(script.researchTriggers.STR_CAPTAINS_RANK_10,true);assert.equal(bucket(script.missionWeights,29)[e.mission],100);assert.equal(bucket(mission.raceWeights,29)[e.race],100);assert.equal(mission.waves[e.wave-1].ufo,e.deployment);assert.equal(deploy.data[e.deploymentRow-1].alienRank,e.captureRank);assert(deploy.data[e.deploymentRow-1].lowQty>=1);assert.equal(rawRace.members[e.captureRank],e.item);
const before=trial.current();startResearch=new Set([...before.researched].filter(id=>!before.disabled.has(id)));const advance=trial.append({type:'advanceMonth',month:29});assert(advance.ok,advance.reason);edits.push({beforeOriginalIndex:i,insert:{type:'advanceMonth',month:29}});
const current=trial.current();const source=ssEth.mapSpecimenRoutes(recovery,e.item,1,29).find(x=>['placement','deployment','deploymentRow','mission','script','race','wave','captureUnit','captureRank'].every(k=>x.evidence[k]===e[k]));
if(!source){fail={index:i,phase:'supervision source revalidation',reason:'no indexed month 29 source'};break;}
assert(!ssEth.checkMapSpecimenAssumption(current,a,recovery).ok);
const corrected={...a,mapLootEvidence:source.evidence};const good=ssEth.checkMapSpecimenAssumption(current,corrected,recovery);assert(good.ok,good.reason);
a.mapLootEvidence=source.evidence;captureChecks.push({index:i,month:29,source:source.evidence,combatSuccessAssumed:true,scriptOdds:40});
} `;
const extra='additions[1][1]=additions[1][1].replace("if(liveIndices.has(i)){",'+JSON.stringify(block+'if(liveIndices.has(i)){')+');\nadditions[2][1]=additions[2][1].replace("ALT4_ETHEREAL_MONTH_REPAIR_V1","ALT4_SUPERVISION_MONTH_REPAIR_V1");\nadditions[3][1]="docs/ALT4_JACKASS_SUPERVISION_20261210.json";\n';
s=s.replace(anchor,extra+anchor);
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
