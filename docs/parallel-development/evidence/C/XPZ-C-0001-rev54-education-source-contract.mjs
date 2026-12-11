import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeOriginReport} from './origin-report-codec.mjs';
import {educationBranchReport,auditCandidateFutureChoices,EDUCATION_IDS} from '../public/soldiers/modern/education-endgame.js';
import {projectCandidateGrowthLimit} from '../public/soldiers/modern/score-growth-12.js';
// All source candidates are retained; references are source scoped, not a current replay.
export function checkEducationSource({root=new URL('../',import.meta.url)}={}){
 const get=p=>JSON.parse(fs.readFileSync(new URL('public/data/'+p,root),'utf8'));
 const modern=get('soldiers-modern-index.json'),report=decodeOriginReport(get('soldier-origin-candidates.json')),catalog=get('soldier-source-catalog.json');
 assert.equal(modern.meta.mod.version,'v.o2');assert.equal(report.sourceVersion,'v.o2');assert.deepEqual(report.sourceHashes,modern.meta.source.rules);assert.deepEqual(catalog.sourceHashes,modern.meta.source.rules);
 const records=new Map(report.records.map(r=>[r.profileId,r]));assert.equal(records.size,modern.profiles.length);
 const [culture,military,simple]=EDUCATION_IDS,all={};
 const compact=a=>({body:a.body,completed:a.completed,direct:a.direct,indirect:a.indirect});
 let archived=0,ordinary=0,available=0;
 for(const p of modern.profiles){
  const record=records.get(p.id),candidates=[],cache=new Map();
  assert(record);archived+=record.candidates.length;
  for(const c of record.candidates){
   assert.equal(c.profileId,p.id);assert.equal(c.campaignContext?.kind,'compatible');
   if(c.finalSoldierType==='STR_SOLDIER_CHORT')continue;
   ordinary++;const transforms=c.steps.filter(s=>s.type==='transform').map(s=>s.transform);
   let growth=null;
   if(JSON.stringify(transforms)===JSON.stringify(c.transforms)){
    const key=JSON.stringify(transforms);
    if(!cache.has(key)){let g=null;try{const r=projectCandidateGrowthLimit(record,c,modern);if(r.kind==='conditional-upper-envelope')g={kind:r.kind,total:r.total};}catch{}cache.set(key,g);}
    growth=cache.get(key);
   }
   candidates.push({...c,growth});
  }
  const choices=educationBranchReport(modern,p,candidates).map(c=>{
   if(!c.available)return {id:c.id,available:false};
   available++;
   assert.equal(c.candidateCount,candidates.filter(x=>x.finalSoldierType===p.soldierType&&x.transforms.includes(c.id)).length);
   const rule=modern.transformations.find(x=>x.id===c.id),body=modern.soldiers.find(x=>x.id===p.soldierType),cap=c.capReference;
   for(const k of Object.keys(cap.combined)){
    assert.equal(cap.raw[k],Number(body.statCaps?.[k]||0));assert.equal(cap.permanent[k],Number(rule.traitStats?.[k]||0));assert.equal(cap.combined[k],cap.cappedDirect[k]+cap.permanent[k]);
   }
   assert.deepEqual(c.researchIds,rule.requires||[]);assert.deepEqual(c.baseFunctions,rule.requiresBaseFunc||[]);assert.deepEqual(c.requiredItems,Object.entries(rule.requiredItems||{}));
   return {id:c.id,available:true,count:c.candidateCount,historyConflicts:c.historyConflicts,completed:c.alreadyCompleted,cap:{raw:cap.raw,direct:cap.cappedDirect,permanent:cap.permanent,combined:cap.combined},gap:cap.requirementMayFail,requirements:{research:c.researchIds,functions:c.baseFunctions,items:c.requiredItems,cost:c.cost,minRank:c.minRank??null,stats:c.requiredStats,prerequisites:c.prerequisites.map(x=>x.id)},locks:[...c.directBlocks.map(x=>({...x,kind:'direct'})),...c.prerequisiteBlocks.map(x=>({...x,kind:'prerequisite'})),...c.chainBlocks.map(x=>({...x,kind:'chain'}))],best:c.bestCandidate?{key:'origin-archive:'+p.id+':'+c.bestCandidate.id,total:c.bestCandidate.growth.total}:null};
  });
  const key=c=>'origin-archive:'+p.id+':'+c.id;
  const sorted=[...candidates].sort((a,b)=>(b.growth?.total??-1)-(a.growth?.total??-1)||key(a).localeCompare(key(b)));
  const born=compact(auditCandidateFutureChoices(modern,{profileId:p.id,finalSoldierType:p.soldierType,transforms:[]}));
  const representative=sorted[0];
  all[p.id]={body:p.soldierType,count:candidates.length,choices,keys:sorted.map(key),born,representative:representative?{key:key(representative),...compact(auditCandidateFutureChoices(modern,representative))}:null};
 }
 assert.equal(modern.profiles.length,72);assert.equal(archived-ordinary,61);
 const farmer=all['direct:STR_SOLDIER_PEASANT'],jungle=all['manufacture:STR_JUNGLEFIGHTER_GIRL_RECRUITMENT'];
 const [c,m,s]=farmer.choices;
 assert.equal(c.id,culture);assert.equal(m.id,military);assert.equal(s.id,simple);
 assert.equal(c.cap.combined.psiStrength,3);assert.equal(c.cap.direct.psiStrength,2);assert.equal(c.cap.permanent.psiStrength,1);assert.equal(c.cap.combined.mana,5);assert(c.gap.includes('psiStrength'));
 assert.equal(m.cap.combined.psiStrength,-10);assert.equal(m.cap.direct.tu,0);assert.equal(m.cap.direct.stamina,0);assert.equal(s.cap.combined.psiSkill,-7);
 assert(c.locks.some(x=>x.id==='STR_BRIDES_TO_THE_QUEEN'&&x.kind==='chain'));assert(m.locks.some(x=>x.id==='STR_THEBAN_ASSAULT_CLONE'&&x.kind==='direct'));
 assert.equal(m.count,0);assert(jungle.choices.find(x=>x.id===military).historyConflicts.some(x=>x.causes.includes('STR_NIGHTSHADE_AUGMENTATION')));
 assert(jungle.born.completed.includes('STR_NIGHTSHADE_AUGMENTATION'));
 return {ok:true,metadata:modern.meta.source.metadataSha256,sourceHash:report.sourceHash,origins:modern.profiles.length,archived,ordinary,available,all};
}
