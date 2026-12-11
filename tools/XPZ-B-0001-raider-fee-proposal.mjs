// followup-110: settle original raider event fee without inventing supplies.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const pin='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6';
export const raiderEvent='STR_DUMBASS_LALATINA',raiderScript='STR_CAPTAIN_DUMBLAZY_EVENTS_1',raiderFee=30000;
function rawEvidence(){
 const bytes=fs.readFileSync(path.join(process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset','Piratez_Events.rul'));assert.equal(createHash('sha256').update(bytes).digest('hex'),pin);
 const rows=bytes.toString('utf8').replace(/\r\n/g,'\n').split(/(?=^  - (?:type|name|id): )/m);
 const one=(tag,id)=>{const r=rows.filter(x=>x.startsWith('  - '+tag+': '+id+'\n'));assert.equal(r.length,1,id);return r[0];};
 const e=one('name',raiderEvent),sc=one('type',raiderScript);
 const research=e.match(/researchList: \[([^\]]+)\]/)[1].split(', ');
 assert.deepEqual(research,['STR_RAIDER_SCOUT','STR_RAIDER_THUG','STR_RAIDER_BUZZARD','STR_RAIDER_BOSS','STR_RAIDER_MISTRESS','STR_RAIDER_HUMONGOUS','STR_SLAVE_MAID','STR_SLAVE_BRUTE']);
 assert.match(e,/funds: -30000\s+everyMultiItemList:\s+STR_PORN: 5/);assert(!/\n    (randomItemList|everyItemList|fundsRandom|points):/.test(e));
 assert.match(sc,/STR_DUMBASS_LALATINA: 30/);assert.match(sc,/researchTriggers:\s+STR_CAPTAIN_DUMBLAZY: true\s+executionOdds: 20/);
 const scriptIds=[raiderScript];for(const [family,anchor,n,trigger,odds] of [['DUMBASS','DumbassEvents',4,'STR_CAPTAIN_DUMBASS',25],['DUMBLAZY','DumblazyEvents',3,'STR_CAPTAIN_DUMBLAZY',20]]){const first=one('type','STR_CAPTAIN_'+family+'_EVENTS_1');assert(first.includes('&'+anchor)&&first.includes(raiderEvent+':'));for(let i=1;i<=n;i++){const id='STR_CAPTAIN_'+family+'_EVENTS_'+i,b=one('type',id);assert(b.includes(trigger+': true')&&b.includes('executionOdds: '+odds));if(i>1)assert(b.includes('*'+anchor));if(!scriptIds.includes(id))scriptIds.push(id);}}
 return {pin,event:raiderEvent,script:raiderScript,scriptIds,fee:raiderFee,research,fixedBundle:{STR_PORN:5}};
}
export function applyRaiderFeeProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));const evidence=rawEvidence();
 const p=path.join(root,'public/research-v2/forward/forward-core.js');let src=fs.readFileSync(p,'utf8');
 const anchor='const after=result.world,trace=';assert.equal(src.split(anchor).length,2);
 src=src.replace(anchor,`if(step.type==="eventResearch"&&step.event==="${raiderEvent}"){
  if(!data.meta.source.rules.some(x=>x.file==="Piratez_Events.rul"&&x.sha256==="${pin}")||!Number.isSafeInteger(before.funds)||before.funds<${raiderFee}||result.world.funds!==before.funds)return {ok:false,reason:"original raider event fee context invalid or already charged"};
  result.world=structuredClone(result.world);result.world.funds-=${raiderFee};result.notes=[...(result.notes||[]),"Original event fee 30000 deducted exactly once; fixed item reward requires a distinct receipt."];
 }
 const after=result.world,trace=`);
 fs.writeFileSync(p,src);return evidence;
}
export function projectRaiderReceipt(data){
 const evidence=rawEvidence();assert(data.meta.source.rules.some(x=>x.file==='Piratez_Events.rul'&&x.sha256===pin));
 assert(data.sourceItemIds.has('STR_PORN'));
 const itemSupply={...data.itemSupply},old=itemSupply.STR_PORN??{},grants=old.eventGrants??[];
 const scriptIds=evidence.scriptIds;
 const found=grants.filter(g=>g.event===raiderEvent);
 for(const g of found){assert.equal(g.grants.filter(x=>['every','everyMulti'].includes(x.mode)).reduce((n,x)=>n+x.count,0),5);assert(g.scriptIds.every(x=>scriptIds.includes(x)));}
 for(const [id,u] of Object.entries(itemSupply))if(id!=='STR_PORN')assert(!(u.eventGrants??[]).some(g=>g.event===raiderEvent),id);
 itemSupply.STR_PORN={...old,exists:true,eventGrants:[...grants.filter(g=>g.event!==raiderEvent),{event:raiderEvent,scriptIds,grants:[{mode:'everyMulti',count:5}],directResearchAwards:evidence.research}]};
 return {...data,itemSupply};
}
