// Build a public chronological ledger from real V4.41-43 checkpoints.
// The initial checkpoint is not presented as a replay from game start.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const sha=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const paths=["tools/data/overcap-forward-personal-attention-v4.json","tools/data/overcap-forward-neko-ways-v4.json","tools/data/overcap-forward-shadow-career-v4.json"];
const [before,v42,v43]=paths.map(read);
assert.equal(v43.schema,"ATLAS_FORWARD_SHADOW_CAREER_V4_43");
const data=read("public/data/soldiers-modern-index.json");
const lang=process.env.XPZ_KO_FILE||"C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Language/ko.yml";
const translations={};
for(const l of fs.readFileSync(lang,"utf8").split(/\r?\n/)){
 const m=l.match(/^  ([A-Z0-9_]+):\s*(.*?)\s*$/);if(!m)continue;
 const value=m[2];let name=value;
 if(value.startsWith('"')){try{name=JSON.parse(value);}catch{continue;}}
 else if(value.startsWith("'")&&value.endsWith("'"))name=value.slice(1,-1).replace(/''/g,"'");
 if(typeof name==="string"&&name.length>0&&name.length<180&&!/^[>|]/.test(name))translations[m[1]]=name;
}
const ids=new Set();const keep=id=>{if(typeof id==="string")ids.add(id);return id;};
const bag=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[keep(k),v]));
const arr=a=>(Array.isArray(a)?a:[]).map(keep);
const cases=[];let i=0;
for(const r of v43.runs){
 const p=v42.runs.find(x=>x.root===r.root);assert(p);
 for(const t of r.training){
  const q=p.training.find(x=>x.birth===t.birth),b=before.cases[i++];assert(q&&b.birth===t.birth);
  assert.equal(q.sourceWorldHash,b.optimized.checkpoint.worldHash);
  assert.equal(t.sourceWorldHash,q.mysticism.supplyReserve.checkpoint.worldHash);
  let month=b.optimized.checkpoint.world.month;
  const rows=[];
  function stage(title,steps){
   for(const s of steps||[]){
    const a=s.action||{},e=s.evidence||{};
    if(a.type==="advanceMonth"&&Number.isInteger(a.month)){assert(a.month>=month);month=a.month;}
    if(Number.isInteger(a.month)){assert(a.month>=month);month=a.month;}
    const id=keep(a.research||a.id||a.item||a.event||a.deployment||a.type||"unknown");
    const outputs={};
    if(e.outputs)Object.assign(outputs,e.outputs);
    else if(e.items)Object.assign(outputs,e.items);
    else for(const o of [e.fixed,e.random])for(const [k,v] of Object.entries(o||{}))outputs[k]=(outputs[k]||0)+v;
    if(a.type==="sourceResearchDelivery"&&a.item&&Number.isFinite(a.count))outputs[a.item]=a.count;
    rows.push({phase:title,n:rows.length+1,month,type:a.type||"unknown",id,source:keep(a.source||a.event||a.script||null),added:arr(s.added),requires:arr(e.requires),inputs:bag(e.inputs),outputs:bag(outputs),conditional:!!(s.conditional||a.assumeOutcome),score:e.assumedScore??null,weight:e.weight??null,totalWeight:e.totalWeight??null,evidence:e.kind||null});
   }
  }
  function train(title,t){
   if(!t)return;
   const s=t.step;rows.push({phase:title,n:rows.length+1,month,type:"training",id:keep(s.id),added:[],requires:[],inputs:bag(s.consumed),outputs:{},conditional:true,cost:s.cost,days:s.recoveryDays});
  }
  stage("V4.42 완파의 기술 연구",q.ways.steps);
  train("V4.42 완파의 기술 훈련",q.ways.training);
  stage("V4.42 신비주의 연구",q.mysticism.steps);
  stage("V4.42 재료 확보",q.mysticism.supplyReserve.steps);
  assert.equal(month,t.sourceMonth);
  stage("V4.43 그림자 연구와 조달",t.steps);
  train("V4.43 영애 마술사 훈련",t.training);
  assert.equal(month,t.checkpoint.world.month);
  const baseline=b.optimized.final,final=t.final;
  for(const id of Object.keys(baseline.stats.history||{}))keep(id);
  for(const id of Object.keys(final.stats.history||{}))keep(id);
  cases.push({root:keep(r.root),birth:t.birth,body:keep(final.stats.body),sourceMonth:b.optimized.checkpoint.world.month,finalMonth:month,sourceHash:q.sourceWorldHash,v42Hash:t.sourceWorldHash,finalHash:t.checkpoint.worldHash,baseline,final,rows,missing:t.missing.map(m=>({id:keep(m.id),dependencies:arr(m.dependencies),requires:arr(m.requires)})),trained:!!t.training,remainingSectoweed:t.checkpoint.world.items.STR_SECTOWEED});
 }
}
assert.equal(cases.length,v43.summary.cases);assert.equal(i,before.cases.length);
for(const id of v43.researchTargets)keep(id);
const labels=Object.fromEntries([...ids].map(id=>[id,translations[id]||data.transformations.find(t=>t.id===id)?.koName||id]));
const result={schema:"ATLAS_PUBLIC_RESEARCH_TIMELINE_V4_43",version:"4.43",actualGameCertified:false,normalizationComplete:false,scope:"V4.41 최적화 체크포인트 이후 V4.42~4.43의 순서형 상태 전환. 시작부터의 독립 재현, 7,457개 전체 정상화, 정확한 달력 날짜, 전역 최대치는 아님.",sources:Object.fromEntries(paths.map(p=>[p,sha(p)])),languageSha256:sha(lang),labels,statLabels:data.statLabels,summary:v43.summary,researchTargets:v43.researchTargets,cases};
fs.writeFileSync("public/data/overcap-research-timeline-v4.json",JSON.stringify(result)+"\n");
console.log(JSON.stringify({cases:cases.length,rows:cases.reduce((n,c)=>n+c.rows.length,0),labels:Object.keys(labels).length,trained:cases.filter(c=>c.trained).length,bytes:fs.statSync("public/data/overcap-research-timeline-v4.json").size}));
