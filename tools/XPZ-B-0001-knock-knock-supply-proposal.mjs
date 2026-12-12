// followup-117: original no-cost knock-knock event, fixed young-uber specimen.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6';
export const knockEvent='STR_KNOCK_KNOCK_YOUNG_UBER',knockItem='CIVILIAN_YOUNG_UBER';
function rawEvidence(){
 const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const bytes=fs.readFileSync(path.join(root,'Piratez_Events.rul'));assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const one=(tag,id)=>{const a=rows.filter(x=>x.startsWith('  - '+tag+': '+id+'\n'));assert.equal(a.length,1,id);return a[0];};
 const e=one('name',knockEvent);assert.match(e,/everyItemList: \[CIVILIAN_YOUNG_UBER\]/);assert(!/^    (funds|fundsRandom):/m.test(e));
 const base=one('type','STR_KNOCK_KNOCK_0'),m=base.match(/eventWeights: &EventWeightsKnockKnock\n([\s\S]*?)(?=\n    [A-Za-z_]+:|$)/)[1];
 const monthWeights=[...m.matchAll(/^      (\d+):\n((?:        STR_\w+: \d+\n)+)/gm)].map(x=>{const pairs=[...x[2].matchAll(/^        (STR_\w+): (\d+)$/gm)],weight=Number(pairs.find(y=>y[1]===knockEvent)?.[2]??0);return {month:Number(x[1]),weight,totalWeight:pairs.reduce((n,y)=>n+Number(y[2]),0)};});
 assert.deepEqual(monthWeights.map(x=>x.month),[0,4,12]);assert.deepEqual(monthWeights.map(x=>x.weight),[250,200,150]);
 const scripts=[];
 for(const script of ['STR_KNOCK_KNOCK_1','STR_KNOCK_KNOCK_2']){
  const b=one('type',script);assert.match(b,/firstMonth: 0\s+executionOdds: 23\s+researchTriggers:\s+STR_CAPTAIN_SOREASS: false/);
  scripts.push({script,mode:'weighted',monthWeights,oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:23,researchPositive:[],researchNegative:['STR_CAPTAIN_SOREASS'],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}});
 }
 return {pin,event:knockEvent,item:knockItem,monthWeights,scripts};
}
export function projectKnockKnockSupply(data){
 const evidence=rawEvidence();assert(data.meta.source.rules.some(x=>x.file==='Piratez_Events.rul'&&x.sha256===pin));assert(data.sourceItemIds.has(knockItem));
 const old=data.itemSupply[knockItem]??{},grants=old.eventGrants??[];
 for(const g of grants.filter(x=>x.event===knockEvent))assert.equal(g.grants.filter(x=>x.mode==='every').reduce((n,x)=>n+x.count,0),1);
 const itemSupply={...data.itemSupply,[knockItem]:{...old,exists:true,eventGrants:[...grants.filter(x=>x.event!==knockEvent),{event:knockEvent,grants:[{mode:'every',count:1}],scriptIds:evidence.scripts.map(x=>x.script),directResearchAwards:[],scriptRoutes:evidence.scripts}]}};
 return {data:{...data,itemSupply},evidence};
}
