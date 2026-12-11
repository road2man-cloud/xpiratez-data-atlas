// followup-108: raw-pinned complete Intrepid Brainers recurring event projection.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6';
export const brainerEvent='STR_INTREPID_BRAINERS';
export const brainerBundle={STR_DATA_DISK_B:1,STR_OLD_BOOKS:1,STR_AMPHORE:3,STR_COINS:3};
export function projectBrainerSupply(data){
 const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const bytes=fs.readFileSync(path.join(root,'Piratez_Events.rul'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 assert(data.meta.source.rules.some(x=>x.file==='Piratez_Events.rul'&&x.sha256===pin));
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const one=tag=>{const a=rows.filter(x=>x.startsWith('  - '+tag+': '+brainerEvent+'\n'));assert.equal(a.length,1);return a[0];};
 const e=one('name'),s=one('type');
 const ids=e.match(/everyItemList: \[([^\]]+)\]/)[1].split(', ');
 const bundle={};for(const id of ids)bundle[id]=(bundle[id]??0)+1;
 assert.deepEqual(bundle,brainerBundle);
 assert(!/\n    (researchList|randomItemList|everyMultiItemList|funds|fundsRandom|points|spawnedPerson):/.test(e));
 assert.match(s,/eventWeights:\s+0:\s+STR_INTREPID_BRAINERS: 100\s+researchTriggers:\s+STR_SISTER_VICTIM_RECRUITMENT_BRAINER: true\s+firstMonth: 0\s+executionOdds: 23/);
 assert(!/\n    (lastMonth|minDifficulty|maxDifficulty|itemTriggers|baseFacilityTriggers|minScore|maxScore|maxRuns|fundsTriggers):/.test(s));
 const route={script:brainerEvent,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:100}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:23,researchPositive:['STR_SISTER_VICTIM_RECRUITMENT_BRAINER'],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}};
 const supply={...data.itemSupply};
 for(const [id,n] of Object.entries(bundle)){
  assert(data.sourceItemIds.has(id),id);
  const old=supply[id]??{},gs=old.eventGrants??[];
  for(const g of gs.filter(g=>g.event===brainerEvent)){
   assert.equal(g.grants.filter(x=>['every','everyMulti'].includes(x.mode)).reduce((a,x)=>a+x.count,0),n,id);
   assert(!(g.directResearchAwards??[]).length);
  }
  supply[id]={...old,exists:true,eventGrants:[...gs.filter(g=>g.event!==brainerEvent),{event:brainerEvent,grants:[{mode:'everyMulti',count:n}],scriptIds:[brainerEvent],directResearchAwards:[],scriptRoutes:[route]}]};
 }
 for(const [id,u] of Object.entries(supply))if(!(id in bundle))assert(!(u.eventGrants??[]).some(g=>g.event===brainerEvent),id);
 return {data:{...data,itemSupply:supply},evidence:{pin,event:brainerEvent,bundle,route}};
}
