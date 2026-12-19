// followup-79: narrow raw-pinned projection of one early bounty trophy source.
// No inventory/score grants, no production file edits, no global indexing claim.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const trophyId='STR_TROPHY_TARGET_50_MUTANT_ALLIANCE';
export const deployment='STR_LOC_KKK_HOUSE',script='humanistHouse1',race='STR_MIXED_KKK';
const rawPins={'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'};
export function projectEarlyTrophy(data,rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset'){
 assert.equal(data.meta?.mod?.version,'v.o2');
 assert.equal(data.meta.source.metadataSha256,'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e');
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h,f);assert(data.meta.source.rules.some(r=>r.file===f&&r.sha256===h));return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 const blocks=(f,tag,id)=>{const t=raw[f],k='\n  - '+tag+': '+id+'\n';let i=-1;const out=[];while((i=t.indexOf(k,i+1))!==-1)out.push(t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0].trimEnd());return out;};
 const f='Piratez_Factions.rul',r='Piratez.rul',e='Piratez_Events.rul';
 const one=(file,tag,id)=>{const b=blocks(file,tag,id);assert.equal(b.length,1,id);return b[0];};
 const ms=one(f,'type',script);
 assert.match(ms,/missionWeights:\s+0:\s+STR_LOC_KKK_HOUSE: 100\s+regionWeights:\s+0:\s+REGION_KKK_HOUSE: 100/);
 assert.match(ms,/useTable: false\s+executionOdds: 16\s+researchTriggers:\s+STR_BOUNTY_HUNTING: true\s+STR_BOUNTY_HUNTING_C_PASS: false\s+startDelay:/);
 assert(!/firstMonth:|lastMonth:|itemTriggers:|minDifficulty:|maxDifficulty:|minScore:|maxScore:|maxRuns:/.test(ms));
 const d=blocks(f,'type',deployment),m=d.find(b=>b.includes('raceWeights:')&&b.includes('objective: 3')),dep=d.find(b=>b.includes('data:')&&b.includes('STR_ALERT_BOUNTY_HUNT_D'));
 assert(m&&dep);assert.match(m,/objective: 3\s+spawnZone: 0\s+raceWeights:\s+0:\s+STR_MIXED_KKK: 100\s+waves: \*dummyWave/);
 assert(!/startingCondition:/.test(dep));
 assert.match(raw[f],/waves: &dummyWave\s+- ufo: dummy\s+count: 1\s+trajectory: CA_SPAWN\s+timer: 1000\s+objective: true/);
 const members=one(f,'id',race).split('\n').filter(l=>/^      - /.test(l));assert.equal(members[5].trim(),'- STR_NAZI_KKK #fixed');
 const rows=dep.split(/\n      - alienRank: /).slice(1);assert.equal(rows.length,1);const row=rows[0];
 assert.match(row,/^5\n\s+lowQty: 2\n\s+highQty: 2\n\s+dQty: 4\n/);
 const sets=row.split(/\n          -\s*\n/).slice(1);assert.equal(sets.length,5);assert(sets.every(x=>(x.match(/^\s+- STR_TROPHY_TARGET_50_MUTANT_ALLIANCE\s*$/gm)||[]).length===1));
 const trophy=one(r,'name',trophyId);assert.match(trophy,/cost: 1\s+points: 25\s+needItem: true\s+unlocks:\s+- STR_ANY_BASIC_TROPHY_UNLOCKED/);
 const bounty=one(r,'name','STR_BOUNTY_HUNTING');assert.match(bounty,/cost: 5\s+points: 35\s+dependencies:\s+- STR_VIOLENCE\s+- STR_CAPTAINS_RANK_01/);
 const rank=blocks(e,'type','STR_CAPTAINS_RANK_01');assert.equal(rank.length,1);assert.match(rank[0],/firstMonth: 1\s+minScore: 2000\s+researchTriggers:\s+STR_CAPTAINS_RANK_01: false\s+executionOdds: 100/);
 assert(data.sourceItemIds?.has(trophyId));
 const rule=data.researchRules[trophyId];assert(rule?.cost===1&&rule.needItem===true&&rule.neededItem===trophyId&&rule.destroyItem===false&&rule.unlocks.includes('STR_ANY_BASIC_TROPHY_UNLOCKED'));
 const old=data.itemSupply[trophyId];assert(old?.exists);
 // Count 1 is a conservative recovery witness, not the deployment's unit count.
 // The actual script is recurring, so do not fabricate oncePerCampaign.
 const source={placement:'deploymentItemSet',count:1,deployment,deploymentRow:1,itemLevels:[0,1,2,3,4],missionPaths:[{deployment,mission:deployment,script,race,wave:1,firstMonth:0,lastMonth:null,executionOdds:16,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:['STR_BOUNTY_HUNTING'],researchNegative:['STR_BOUNTY_HUNTING_C_PASS'],itemPositive:[],itemNegative:[]}]};
 const existing=old.mapLoot?.sources??[];assert(!existing.some(s=>s.deployment===deployment&&s.deploymentRow===1));
 const next={...data,itemSupply:{...data.itemSupply,[trophyId]:{...old,mapLoot:{...(old.mapLoot??{}),sources:[...existing,source],sourceCount:Math.max(existing.length,Number(old.mapLoot?.sourceCount)||0)+1}}}};
 return {data:next,source,rawPins,scope:'one recovered item from a source-bound recurring deployment; no proof of generation, victory, recovery or actual campaign score'};
}
