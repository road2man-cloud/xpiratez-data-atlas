// V162: research-score receipts, not a complete game score or a gate override.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function createMonthlyResearchLedger(raw,root){
 const dir=path.join(root,'tools/headless-simulator/native'),lock=JSON.parse(fs.readFileSync(path.join(dir,'source.lock.json'),'utf8')),archive=path.join(dir,lock.archive);
 assert.equal(sha(fs.readFileSync(archive)),lock.archiveSha256);
 const cpp=p=>execFileSync('tar',['--force-local','-xOf',archive,'./src/'+p],{encoding:'utf8',maxBuffer:8*1024*1024});
 const save=cpp('Savegame/SavedGame.cpp'),geo=cpp('Geoscape/GeoscapeState.cpp'),script=cpp('Mod/RuleEventScript.h'),rr=cpp('Mod/RuleResearch.cpp');
 assert(save.includes('_researchScores.back() += score')&&save.includes('scoreTotal += 400')&&save.includes('getActivityXcom().at(invertedEntry) - region->getActivityAlien().at(invertedEntry)')&&save.includes('_researchScores.push_back(0)'));
 assert(geo.includes('eventScript->getMinScore() <= currentScore')&&script.includes('minimum score (from last month)'));
 const defaultZero=/_points\s*\(\s*0\s*\)/.test(rr)||/_points\s*=\s*0\b/.test(rr);
 const bins=new Map(),ambiguous=[],seen=new Set(),events=[],unknownPoints=[];
 let index=0;
 function bin(m){if(!bins.has(m))bins.set(m,{month:m,researchSubtotal:0,newTopics:0,receipts:[],unscored:[]});return bins.get(m);}
 function record(before,action,after){
  const actionIndex=index++,added=[...after.researched].filter(k=>!before.researched.has(k));
  const same=Number.isInteger(before.month)&&before.month===after.month;
  if(!same)events.push({actionIndex,type:action.type,from:before.month??null,to:after.month??null});
  for(const id of added){
   const r=raw.research[id],points=r?.points??(r&&defaultZero?0:null),duplicate=seen.has(id);
   seen.add(id);
   const rec={actionIndex,type:action.type,id,points,duplicate};
   if(!Number.isSafeInteger(points)){unknownPoints.push(rec);continue;}
   if(!same){ambiguous.push({...rec,from:before.month??null,to:after.month??null});continue;}
   const row=bin(after.month);row.newTopics++;
   // The engine can award points for a re-discovery; this first-discovery
   // subtotal intentionally does not double-credit model re-enable paths.
   if(duplicate){row.unscored.push(rec);continue;}
   row.researchSubtotal+=points;row.receipts.push(rec);
  }
 }
 function report(w){
  const months=[...bins.values()].sort((a,b)=>a.month-b.month);
  const ranks=[5,6,7,8].map(n=>({id:'STR_CAPTAINS_RANK_0'+n,minScore:4000+2000*(n-4)}));
  const last=w.month-1,previous=months.find(x=>x.month===last),current=months.find(x=>x.month===w.month);
  const thresholds=ranks.map(r=>({...r,previousMonthResearchSubtotal:previous?.researchSubtotal??0,engineBonus:w.month>1?400:0,netActivityNeeded:r.minScore-(previous?.researchSubtotal??0)-(w.month>1?400:0),certified:false}));
  return {version:162,sourceFingerprint:w.sourceFingerprint,nativeArchiveSha256:lock.archiveSha256,formula:'previous-month research score + (month>1 ? 400 : 0) + regional XCOM activity - regional alien activity',policy:'first-discovery research receipts only; no score mutation; multi-month transitions not allocated; model months do not prove native research durations',gameCertified:false,scoreGateApplied:false,regionalActivityKnown:false,defaultZero,recordedActions:index,currentMonth:w.month??null,previousMonth:last,previousMonthResearchSubtotal:previous?.researchSubtotal??0,currentMonthResearchSubtotal:current?.researchSubtotal??0,researchSubtotal:months.reduce((n,x)=>n+x.researchSubtotal,0),months,ambiguous,unknownPoints,monthTransitions:events,thresholds};
 }
 return {record,report};
}
