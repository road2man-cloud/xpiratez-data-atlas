// XPZ-B-0001 followup-67: source-bound Jacklazy runtime projection proposal.
// Only use on disposable verified A archive; do not apply to production in place.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
export const runtimeCode=String.raw`
export function restoreJacklazyResearchItemRoutes(data){
  const event='STR_JACKLAZY_RESEARCH',item='STR_DATA_DISK_B',gate='STR_CAPTAIN_JACKLAZY';
  const rawHash='00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6';
  if(data?.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||!data.meta.source.rules?.some(r=>r.file==='Piratez_Events.rul'&&r.sha256===rawHash)||!data.researchRules?.[gate])return false;
  for(const map of [data.eventResearchSources,data.researchEventSources])if(Object.values(map||{}).some(rows=>Array.isArray(rows)&&rows.some(r=>r.event===event)))return false;
  const all=[];
  for(const [id,s] of Object.entries(data.itemSupply||{}))for(const g of s?.eventGrants||[])if(g.event===event)all.push({id,s,g});
  if(all.length!==1||all[0].id!==item||all[0].s.exists!==true)return false;
  const g=all[0].g,ids=[1,2,3].map(n=>'STR_CAPTAIN_JACKLAZY_EVENTS_'+n);
  if(!Array.isArray(g.scriptIds)||g.scriptIds.length!==3||new Set(g.scriptIds).size!==3||!ids.every(id=>g.scriptIds.includes(id)))return false;
  if(!Array.isArray(g.grants)||g.grants.length!==1||g.grants[0].mode!=='every'||g.grants[0].count!==1||Object.keys(g.grants[0]).sort().join(',')!=='count,mode')return false;
  if(g.directResearchAwards!=null&&(!Array.isArray(g.directResearchAwards)||g.directResearchAwards.length))return false;
  if(g.scriptRoutes!=null&&!Array.isArray(g.scriptRoutes))return false;
  const routes=ids.map(script=>({script,mode:'weighted',monthWeights:[{month:0,weight:70,totalWeight:1490}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:20,researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}}));
  const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
  const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
  const old=g.scriptRoutes||[];
  if(new Set(old.map(r=>r?.script)).size!==old.length||old.some(r=>!routes.some(expected=>same(expected,r))))return false;
  if(old.length===routes.length&&Array.isArray(g.directResearchAwards))return false;
  g.directResearchAwards=[];
  g.scriptRoutes=[...old,...routes.filter(r=>!old.some(p=>p.script===r.script))];
  return true;
}
`;
export function applyJacklazyProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-jacklazy-'),'disposable archive required');
 const p=path.join(root,'public/db-runtime.js'),b=fs.readFileSync(p),expected='261d3b4cc2c368590d428d691b14da043372bfcf';
 assert.equal(blob(b),expected);
 let t=b.toString('utf8'); const edit=(a,z)=>{assert.equal(t.split(a).length,2,a);t=t.replace(a,z);};
 edit('function restoreBlockerItemEventRoutes(data){',runtimeCode+'\nfunction restoreBlockerItemEventRoutes(data){');
 edit('  restoreBlockerItemEventRoutes(data);','  restoreBlockerItemEventRoutes(data);\n  restoreJacklazyResearchItemRoutes(data);');
 const out=Buffer.from(t);fs.writeFileSync(p,out);
 return {path:'public/db-runtime.js',beforeBlob:expected,afterBlob:blob(out),afterSha256:sha(out)};
}
