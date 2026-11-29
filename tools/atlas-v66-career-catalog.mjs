// Conditional career comparison across selected published witness indexes.
// Deduplicate route identity only inside a graph; never merge campaign states.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [jsonOut,htmlOut,revision='66']=process.argv.slice(2);
if(!['66','67','68','69','70'].includes(revision))throw Error('unsupported-catalog-revision');
if(!jsonOut||!htmlOut)throw Error('usage: catalog.json catalog.html');
const ref='a7e64ad8b071c557a0194f26e811dcfc460a1b50';
const data=JSON.parse(execFileSync('git',['show',ref+':public/data/soldiers-modern-index.json'],{maxBuffer:64e6}));
const specs=[
 ['career-growth-v60-combined-witness-index.json',null,'campaign-forward-tree-v16-revolution-supply.json'],
 ['career-growth-v61-brawler-index.json','career-growth-v61-brawler.json.gz','campaign-forward-tree-v16-revolution-supply.json'],
 ['career-growth-v61-hard-knocks-index.json','career-growth-v61-hard-knocks.json.gz','campaign-forward-tree-v17-hard-knocks.json'],
 ['career-growth-v62-lamia-index.json','career-growth-v62-lamia.json.gz','campaign-forward-tree-v18-lamia.json'],
 ['career-growth-v64-hybrid-manufactured-index.json','career-growth-v64-hybrid-manufactured.json.gz','campaign-forward-tree-v20-hybrid-medicine.json'],
 ['career-growth-v65-twilight-index.json','career-growth-v65-twilight.json.gz','campaign-forward-tree-v21-cat-twilight.json'],
 ['career-growth-v65-outlaw-catgirl-index.json','career-growth-v65-outlaw-catgirl.json.gz','campaign-forward-tree-v21-cat-twilight.json'],
 ['career-growth-v66-outlaw-warrior-index.json','career-growth-v66-outlaw-warrior.json.gz','campaign-forward-tree-v22-culture-warrior.json']
];
if(['67','68','69','70'].includes(revision))specs.push(['career-growth-v67-doge-baseline-index.json','career-growth-v67-doge-baseline.json.gz','campaign-forward-tree-v25-school-supply.json']);
if(['68','69','70'].includes(revision))specs.push(['career-growth-v68-catgirl-index.json','career-growth-v68-catgirl.json.gz','campaign-forward-tree-v26-cat-contact.json'],['career-growth-v68-baselines-index.json','career-growth-v68-baselines.json.gz','campaign-forward-tree-v26-cat-contact.json']);
if(['69','70'].includes(revision))specs.push(['career-growth-v69-catgirl-trouncing-index.json','career-growth-v69-catgirl-trouncing.json.gz','campaign-forward-tree-v28-trouncing.json'],['career-growth-v69-outlaw-trouncing-index.json','career-growth-v69-outlaw-trouncing.json.gz','campaign-forward-tree-v28-trouncing.json']);
if(revision==='70')specs.push(['career-growth-v70-cat-fighter-index.json','career-growth-v70-cat-fighter.json.gz','campaign-forward-tree-v29-firefox-medicine.json']);
const hash=b=>createHash('sha256').update(b).digest('hex');
const stats=data.statKeys, sources=[], routes=new Map(), groups=new Map();
const validVector=v=>v&&stats.every(k=>Number.isSafeInteger(v[k]))&&Object.keys(v).length===stats.length;
const sum=v=>stats.reduce((n,k)=>n+v[k],0);
for(const [source,[filename,ledger,graph]] of specs.entries()){
 const bytes=fs.readFileSync(filename),x=JSON.parse(bytes);
 if(!['ATLAS_FORWARD_CAREER_GROWTH_WITNESS_INDEX_V1','ATLAS_FORWARD_CAREER_ROLL_MERGE_V1'].includes(x.schema)||x.sourceMetadataSha256!==data.meta.source.metadataSha256||hash(fs.readFileSync(graph))!==x.graphSha256)throw Error('source mismatch: '+filename);
 if(ledger&&hash(fs.readFileSync(ledger))!==x.compressedSha256)throw Error('ledger mismatch: '+ledger);
 if(!ledger)for(const s of x.sources)if(hash(fs.readFileSync(s.ledger))!==s.compressedSha256)throw Error('ledger mismatch: '+s.ledger);
 sources.push({index:filename,indexSha256:hash(bytes),graph,graphSha256:x.graphSha256,ledger,ledgerSha256:x.ledgerSha256??null,compressedSha256:x.compressedSha256??null,endpointSources:x.sources??null});
 for(const r of x.routes){
  if(r.evidenceTier!=='conditional-model'||!validVector(r.effective)||!validVector(r.raw)||!validVector(r.bonus)||!data.profiles.some(p=>p.id===r.originProfile)||!data.soldiers.some(b=>b.id===r.finalBody))throw Error('invalid witness '+r.id);
  const id=x.graphSha256+':'+r.id;
  const refs=ledger?[{source,ledger,row:r.row}]:r.refs.map(q=>({...q,source}));
  if(refs.some(q=>!Number.isSafeInteger(q.row)||q.row<0||!q.ledger))throw Error('bad ledger reference '+id);
  if(r.acquisition?.kind==='conditional-event-origin'&&(!validVector(r.permanentBonus)||!validVector(r.permanentEffective)||!validVector(r.decorationBonus)||stats.some(k=>r.permanentBonus[k]+r.decorationBonus[k]!==r.bonus[k])))throw Error('invalid event-origin breakdown '+r.id);
  const route={...(r.acquisition?{acquisition:r.acquisition,permanentBonus:r.permanentBonus,permanentEffective:r.permanentEffective,decorationBonus:r.decorationBonus}:{}),id,routeId:r.id,originProfile:r.originProfile,finalBody:r.finalBody,targetState:r.targetState,trainingIds:r.trainingIds,growthSlots:r.growthSlots,raw:r.raw,bonus:r.bonus,effective:r.effective,total:sum(r.effective),finalStateHash:r.finalStateHash,unresolvedConditions:r.unresolvedConditions,refs};
  if(routes.has(id)){
   const old=routes.get(id);
   if(JSON.stringify(old.effective)!==JSON.stringify(route.effective)||old.finalStateHash!==route.finalStateHash)throw Error('route identity collision '+id);
   old.refs.push(...refs);
  }else routes.set(id,route);
 }
}
for(const r of routes.values()){
 const key=JSON.stringify([r.originProfile,r.finalBody]);
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(r);
}
const profiles=[];
const witness=r=>({...r,refs:r.refs});
for(const list of groups.values()){
 list.sort((a,b)=>b.total-a.total||a.id.localeCompare(b.id));
 const best=list[0],p=data.profiles.find(x=>x.id===best.originProfile),body=data.soldiers.find(x=>x.id===best.finalBody);
 const vectors=[...new Map(list.map(r=>[JSON.stringify(stats.map(k=>r.effective[k])),r])).values()];
 const frontier=vectors.filter(r=>!vectors.some(q=>q!==r&&stats.every(k=>q.effective[k]>=r.effective[k])&&stats.some(k=>q.effective[k]>r.effective[k]))).sort((a,b)=>b.total-a.total);
 const maxima=Object.fromEntries(stats.map(k=>[k,witness(list.reduce((a,b)=>b.effective[k]>a.effective[k]?b:a))]));
 profiles.push({profile:p.id,profileName:p.sourceKoName??p.soldierKoName,body:body.id,bodyName:body.koName,routeIdentities:list.length,distinctVectors:vectors.length,bestTotal:witness(best),independentMaxima:maxima,paretoFrontier:frontier.map(witness)});
}
profiles.sort((a,b)=>b.bestTotal.total-a.bestTotal.total||a.profile.localeCompare(b.profile));
const catalog={schema:'ATLAS_CONDITIONAL_CAREER_CATALOG_V'+revision,sourceCommit:ref,sourceMetadataSha256:data.meta.source.metadataSha256,statKeys:stats,statLabels:data.statLabels,sources,summary:{profiles:profiles.length,bodies:new Set(profiles.map(p=>p.body)).size,sourceIndexes:sources.length,routeIdentities:routes.size,paretoVectors:profiles.reduce((n,p)=>n+p.paretoFrontier.length,0)},profiles,limitations:['selected V60-V'+revision+' indexes only; not all previous campaign paths','graph-scoped identities are not unique careers across graphs','conditional growth, promotion, acquisition and RNG; no native certification','independent maxima must not be combined into one vector','canonical branch mapping and shared registry integration pending']};
fs.writeFileSync(jsonOut,JSON.stringify(catalog),{flag:'wx'});
const payload=JSON.stringify(catalog).replace(/</g,'\\u003c');
const html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>X-Piratez V'+revision+' 육성 비교</title><style>body{font:15px system-ui,sans-serif;margin:0;background:#101722;color:#e8edf5}main{max-width:1120px;margin:auto;padding:24px}h1{font-size:25px}p{line-height:1.6;color:#b9c8da}.controls{display:flex;gap:12px;flex-wrap:wrap;align-items:center}select,button{font:inherit;padding:8px;border:1px solid #425368;border-radius:6px;background:#202c3c;color:#fff}button{cursor:pointer}.scroll{overflow:auto}table{border-collapse:collapse;min-width:100%;white-space:nowrap}th,td{padding:10px;border-bottom:1px solid #36455a;text-align:right}th:first-child,td:first-child{text-align:left}th{color:#bdcfe3}a{color:#8fc5ff}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#1a2534;padding:16px;border-radius:8px}small{color:#b9c8da}.warn{border-left:3px solid #e6b66b;padding-left:10px}</style></head><body><main><h1>X-Piratez V'+revision+' · 조건부 육성 비교</h1><p class="warn">실제 게임 인증 또는 전체 최댓값이 아닙니다. 각 행은 하나의 실제 모델 실행 경로입니다. 개별 능력치 최대치와 전체 합계는 같은 경로가 아닐 수 있습니다.</p><p id="summary"></p><div class="controls"><label>정렬 / 선택 기준 <select id="metric"></select></label><label>병종 <select id="body"></select></label></div><div class="scroll"><table><thead id="head"></thead><tbody id="rows"></tbody></table></div><h2>선택 경로 근거</h2><pre id="detail">표의 경로 버튼을 선택하세요.</pre><p><small>원장 및 그래프 파일은 동일 GitHub 브랜치의 저장소 루트에 있습니다. 독립 파일로도 열립니다.</small></p></main><script type="application/json" id="catalog">'+payload+'</script><script>'+String.raw`
const c=JSON.parse(document.getElementById('catalog').textContent),metric=document.getElementById('metric'),body=document.getElementById('body'),rows=document.getElementById('rows'),detail=document.getElementById('detail');
const names={tu:'행동력',stamina:'체력',health:'건강',bravery:'용기',reactions:'반응',firing:'사격',throwing:'투척',strength:'근력',psiStrength:'정신력',psiSkill:'정신 기술',melee:'근접전',mana:'마나'};
function opt(sel,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;sel.append(o)}
function cell(row,value,tag='td'){const e=document.createElement(tag);e.textContent=value;row.append(e);return e}
opt(metric,'total','종합 합계');for(const k of c.statKeys)opt(metric,k,names[k]||k);
opt(body,'','전체');for(const p of c.profiles)if(!Array.from(body.options).some(o=>o.value===p.body))opt(body,p.body,p.bodyName);
document.getElementById('summary').textContent=c.summary.profiles+'개 고용 프로필 / '+c.summary.bodies+'개 병종 / '+c.summary.routeIdentities+'개 그래프별 경로 식별자';
const h=document.createElement('tr');for(const x of ['프로필','합계',...c.statKeys.map(k=>names[k]||k),'경로'])cell(h,x,'th');document.getElementById('head').append(h);
function render(){rows.replaceChildren();const k=metric.value;
const candidates=c.profiles.filter(p=>!body.value||p.body===body.value).map(p=>({p,r:k==='total'?p.bestTotal:p.independentMaxima[k]})).sort((a,b)=>(k==='total'?b.r.total-a.r.total:b.r.effective[k]-a.r.effective[k])||b.r.total-a.r.total);
for(const {p,r} of candidates){const row=document.createElement('tr');cell(row,p.profileName);cell(row,r.total);for(const key of c.statKeys)cell(row,r.effective[key]);const td=cell(row,'');const button=document.createElement('button');button.textContent='근거';button.onclick=()=>{detail.textContent=JSON.stringify({profile:p.profile,body:p.body,routeId:r.routeId,targetState:r.targetState,trainingIds:r.trainingIds,growthSlots:r.growthSlots,raw:r.raw,bonus:r.bonus,effective:r.effective,total:r.total,...(r.acquisition?{acquisition:r.acquisition,permanentEffective:r.permanentEffective,decorationBonus:r.decorationBonus,permanentTotal:c.statKeys.reduce((n,k)=>n+r.permanentEffective[k],0)}:{}),refs:r.refs.map(q=>({...q,index:c.sources[q.source].index,graph:c.sources[q.source].graph})),unresolvedConditions:r.unresolvedConditions,paretoVectors:p.paretoFrontier.length},null,2)};td.append(button);rows.append(row)}}
metric.onchange=body.onchange=render;render();
`+'</script></body></html>';
fs.writeFileSync(htmlOut,html,{flag:'wx'});
console.log(JSON.stringify({summary:catalog.summary,profiles:profiles.map(p=>({id:p.profile,best:p.bestTotal.total,pareto:p.paretoFrontier.length})),jsonSha256:hash(fs.readFileSync(jsonOut)),htmlSha256:hash(fs.readFileSync(htmlOut))}));
