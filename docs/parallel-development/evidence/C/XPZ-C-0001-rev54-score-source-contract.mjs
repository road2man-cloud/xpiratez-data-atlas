import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeOriginReport} from './origin-report-codec.mjs';
import {DISPLAY_STATS,displayTotal,projectBirthStats,projectCandidateStats} from '../public/soldiers/modern/score-12.js';
import {projectCandidateGrowthLimit} from '../public/soldiers/modern/score-growth-12.js';
import {auditCandidateFutureChoices} from '../public/soldiers/modern/education-endgame.js';
import {preferredOriginCandidate} from '../public/soldiers/modern/origin-route-tiebreak.js';
const compact=x=>x?{raw:x.raw,bonus:x.bonus,stats:x.stats,total:x.total}:null;
export function checkOriginScoreSource({root=new URL('../',import.meta.url)}={}){
 const get=p=>JSON.parse(fs.readFileSync(new URL('public/data/'+p,root),'utf8'));
 const modern=get('soldiers-modern-index.json'),catalog=get('soldier-source-catalog.json'),report=decodeOriginReport(get('soldier-origin-candidates.json'));
 assert.equal(modern.meta.mod.version,'v.o2');assert.equal(report.sourceVersion,'v.o2');assert.deepEqual(report.sourceHashes,modern.meta.source.rules);assert.deepEqual(catalog.sourceHashes,modern.meta.source.rules);
 const records=new Map(report.records.map(r=>[r.profileId,r])),bodies=new Map(modern.soldiers.map(b=>[b.id,b]));
 assert.equal(records.size,modern.profiles.length);const all={};let archived=0,ordinary=0,growthCount=0;
 const key=c=>'origin-archive:'+c.profileId+':'+c.id;
 const score=(c,m)=>m==='growth'?c.growth.total:c.display.total;
 for(const p of modern.profiles){
  const rec=records.get(p.id);assert(rec);const min=projectBirthStats(rec,p),max=p.effectiveStats.max;displayTotal(max);
  const cache=new Map(),cs=[];archived+=rec.candidates.length;
  for(const c of rec.candidates){
   assert.equal(c.profileId,p.id);assert.equal(c.campaignContext?.kind,'compatible');assert.equal(c.certifiedMaximum,false);assert.equal(c.startsWithNoResearch,true);
   if(c.finalSoldierType==='STR_SOLDIER_CHORT')continue;
   ordinary++;const display=projectCandidateStats(rec,c,modern),seq=JSON.stringify(c.transforms);
   let growth=null;
   if(!cache.has(seq)){let g=null;try{const r=projectCandidateGrowthLimit(rec,c,modern);if(r.kind==='conditional-upper-envelope')g=r}catch{}cache.set(seq,g)}
   growth=cache.get(seq);if(growth){assert.equal(growth.finalSoldierType,c.finalSoldierType);growthCount++}
   const entry={...c,display,growth};
   let future;Object.defineProperty(entry,'futureOptions',{get(){return future??=auditCandidateFutureChoices(modern,c)}});
   cs.push(entry);
  }
  const best=m=>cs.filter(c=>m!=='growth'||c.growth).reduce((a,c)=>preferredOriginCandidate(a,c,x=>score(x,m),m),null);
  const grown=best('growth'),provisional=best('provisional');
  const detail=c=>c?{key:key(c),body:c.finalSoldierType,hash:c.resultHash,depth:c.transforms.length,current:compact(c.display),growth:compact(c.growth),bodyCap:Object.fromEntries(DISPLAY_STATS.map(k=>[k,bodies.get(c.finalSoldierType).statCaps?.[k]??null]))}:null;
  const summary={birthMin:displayTotal(min),birthMax:displayTotal(max),growth:grown?.growth.total??null,provisional:provisional?.display.total??null,certified:null};
  assert(summary.birthMax>=summary.birthMin);
  if(grown)assert.equal(grown.growth.total,Math.max(...cs.filter(c=>c.growth).map(c=>c.growth.total)));
  if(provisional)assert.equal(provisional.display.total,Math.max(...cs.map(c=>c.display.total)));
  all[p.id]={body:p.soldierType,count:cs.length,keys:cs.map(key),min,max,summary,grown:detail(grown),provisional:detail(provisional)};
 }
 const farmer=all['direct:STR_SOLDIER_PEASANT'],clone=all['manufacture:STR_THEBAN_ASSAULT_CLONE'],polter=all['manufacture:STR_POLTERGEIST_EMBODIMENT'],cat=all['manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT'],doll=all['direct:STR_SOLDIER_DOLL'];
 assert.equal(Object.keys(all).length,72);assert.equal(archived-ordinary,61);
 assert(farmer.summary.growth>=farmer.summary.provisional&&farmer.summary.provisional>farmer.summary.birthMin);
 assert.notEqual(clone.summary.provisional,farmer.summary.provisional);assert.notEqual(clone.summary.growth,2131);
 const pr=records.get('manufacture:STR_POLTERGEIST_EMBODIMENT'),pc=pr.candidates.find(c=>c.id===pr.bestCandidateId);
 assert(pc?.total>=453&&polter.summary.growth>pc.total);assert.equal(polter.grown.depth,3);
 assert.equal(doll.grown.depth,1);
 const cr=records.get('manufacture:STR_CATGIRL_WARRIOR_RECRUITMENT'),cc=cr.candidates.find(c=>c.id===cr.bestCandidateId);
 assert(cc?.total>=620&&cc.researchCount>=627);assert(cat.summary.growth>=cat.summary.provisional&&cat.summary.provisional>=660);assert.equal(cat.provisional.current.stats.mana,40);
 return {ok:true,metadata:modern.meta.source.metadataSha256,sourceHash:report.sourceHash,origins:72,archived,ordinary,growthCount,all};
}
