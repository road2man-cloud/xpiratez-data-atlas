import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
const repo='D:/workspace/xpz-c-repro-67f89425.git',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',pins={};
const sha=b=>createHash('sha256').update(b).digest('hex');
function blob(p){const h=execFileSync('git',['-C',repo,'rev-parse',base+':'+p],{encoding:'utf8'}).trim(),b=execFileSync('git',['-C',repo,'cat-file','blob',h],{maxBuffer:192*1024*1024});assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h);pins[p]=h;return b;}
const progress=readFileSync(new URL('forward-tec190-progress-result.json',import.meta.url));assert.equal(sha(progress),'66049c6f1952f1360778d67ca7b9b2e46a3717d10930c8da4c3e4bd14e0462c0');
const d=JSON.parse(blob('public/data/soldiers-modern-index.json')),items=JSON.parse(blob('public/data/items-v2-index.json')),mfg=JSON.parse(blob('public/data/manufacture-v2-index.json')),support=JSON.parse(gunzipSync(blob('public/data/enemy-force-support.json.gz')));
const ids=['STR_TEC_001','STR_ZAN_01','STR_WIZ_081','STR_CORPSE_DOCTOR_X_KNIGHT_GEO','STR_TEC_183','STR_DREAM_SEED'];
const matches=Object.fromEntries(ids.map(id=>[id,[]]));
function walk(v,path,section){if(typeof v==='string'){if(matches[v])matches[v].push({section,path});return;}if(!v||typeof v!=='object')return;for(const [k,x] of Object.entries(v)){const p=[...path,k];if(matches[k])matches[k].push({section,path:p,key:true});walk(x,p,section);}}
for(const section of ['units','races','deployments'])walk(support[section],[],section);
const r=d.researchRules,choice=['STR_GDX_066','STR_TEC_081','STR_TEC_100X','STR_TEC_172','STR_TEC_173','STR_TEC_174','STR_TEC_176_PREQ','STR_TEC_176','STR_TEC_178','STR_GDX_018','STR_TEC_168'];
const graph=choice.map(id=>({id,rule:r[id],inbound:Object.entries(r).flatMap(([source,x])=>[...(x.reenables?.includes(id)?[{source,kind:'reenable'}]:[]),...(x.getOneFree?.includes(id)?[{source,kind:'free'}]:[]),...Object.entries(x.getOneFreeProtected||{}).filter(([g,a])=>a.includes(id)).map(([guard])=>({source,kind:'protected',guard})),...(x.lookup===id?[{source,kind:'lookup'}]:[]),...(x.unlocks?.includes(id)?[{source,kind:'unlock'}]:[])]),events:d.eventResearchSources?.[id]??[],missions:d.missionResearchSources?.[id]??[]}));
assert(r.STR_GDX_066.disables.includes('STR_TEC_081'));assert(r.STR_TEC_081.disables.includes('STR_GDX_066'));assert(graph.slice(0,2).every(x=>!x.inbound.some(a=>a.kind==='reenable')));
const manufactureRows=Object.values(mfg).find(v=>Array.isArray(v)&&v.some(x=>x?.id==='STR_KNIGHT_DR_X'))??[];
assert(manufactureRows.length>0,'manufacture array schema');
const evidence=ids.map(id=>({id,item:items.items.find(x=>x.id===id)??null,supply:d.itemSupply?.[id]??null,manufacture:manufactureRows.filter(x=>x.id===id||JSON.stringify(x.fields?.producedItems??x.producedItems??{}).includes('"'+id+'"')),supportMatches:matches[id]}));
const alternate=manufactureRows.filter(x=>['STR_KNIGHT_DR_X','STR_DOCTOR_X_KNIGHT_50_REVIVE'].includes(x.id));
const out={schema:'XPZ_A_TEC_ZAN_SOURCE_AUDIT_V1',priorReportSha256:sha(progress),sourceCommit:base,sourceBlobs:pins,graph,evidence,alternate,scope:'exact strings/keys in pinned enemy-force support only, not all tactical deployments, map files, enemy chunks or original rules',actualGameCertified:false};
writeFileSync(new URL('tec-zan-source-audit.json',import.meta.url),JSON.stringify(out,null,2)+'\n',{flag:'wx'});
console.log('AUDIT '+JSON.stringify({items:evidence.map(x=>({id:x.id,name:x.item?.koName,supply:!!x.supply,manufacture:x.manufacture.length,supportMatches:x.supportMatches.slice(0,20),matchCount:x.supportMatches.length})),alternate:alternate.map(x=>({id:x.id,fields:x.fields??x})),sourceBlobs:pins}));
