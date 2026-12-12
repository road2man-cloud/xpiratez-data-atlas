import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodeOriginReport} from './origin-report-codec.mjs';
import {sharedTerminalSourceAudit,sharedTerminalCandidates} from '../public/soldiers/modern/shared-terminal-targets.js';
import {projectCandidateGrowthLimit} from '../public/soldiers/modern/score-growth-12.js';

// Decode the full signed archive in Node rather than inside the mobile page.
export function checkChortSource({root=new URL('../',import.meta.url)}={}){
 const get=p=>JSON.parse(fs.readFileSync(new URL('public/data/'+p,root),'utf8'));
 const modern=get('soldiers-modern-index.json'),snapshot=get('soldier-chort-readiness.json');
 const report=decodeOriginReport(get('soldier-origin-candidates.json'));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(ok,label)=>{if(!ok)throw Error(label)};
   check(report.sourceVersion==='v.o2'&&modern.meta.mod.version==='v.o2'&&snapshot.sourceHash===report.sourceHash&&equal(snapshot.sourceRules,modern.meta.source.rules)&&equal(report.sourceHashes,modern.meta.source.rules),'Source identity mismatch');
   const audit=sharedTerminalSourceAudit(modern),rule=audit.rule,t=snapshot.transformation;
   check(snapshot.transformationId===audit.transformId&&snapshot.finalSoldierType===audit.bodyId&&audit.bodyId==='STR_SOLDIER_CHORT','Terminal identity mismatch');
   check(t.psiThreshold===audit.threshold&&t.minRank===rule.minRank&&t.resetPreviousTraining===(rule.reset===true)&&equal(t.requiredResearch.map(x=>x.id),rule.requires||[])&&equal(t.baseFunctions,rule.requiresBaseFunc||[])&&equal(t.requiredItems.map(x=>[x.id,x.quantity]),Object.entries(rule.requiredItems||{}))&&equal(t.forbiddenTraining.map(x=>x.id),rule.forbiddenPreviousTransformations||[])&&t.transformationCost===(rule.cost??null)&&t.transformationTimeRaw===(rule.time??null),'Terminal rule mismatch');
   check(audit.origins.length===snapshot.sources.length&&audit.types.length===16,'Eligibility population mismatch');
   const permittedBodies=audit.types.map(b=>({...b,sourceOrigins:audit.origins.filter(o=>o.soldierType===b.id).length}));
   check(equal(snapshot.permittedBodies,permittedBodies),'Permitted body types and registered origin population mismatch');
   check(permittedBodies.filter(b=>b.sourceOrigins>0).length===12&&permittedBodies.filter(b=>b.sourceOrigins===0).length===4,'Represented body population mismatch');
   const records=new Map(report.records.map(r=>[r.profileId,r])),profiles=new Map(modern.profiles.map(p=>[p.id,p])),snaps=new Map(snapshot.sources.map(s=>[s.id,s])),rows=[],proofs=[];
   for(const o of audit.origins){
    const p=profiles.get(o.id),s=snaps.get(o.id),r=records.get(o.id);check(!!(p&&s&&r),'Missing origin '+o.id);
    check(s.startBody===o.soldierType&&s.psiMin===o.psiMin&&s.psiMax===o.psiMax&&s.initialPsiStatus===o.initialPsiStatus&&s.startingRank===(p.rank??0)&&s.acquisitionCost===(p.cost??null)&&s.acquisitionTimeRaw===(p.time??null)&&s.salary===(p.salary??null)&&equal(s.acquisitionResearch.map(x=>x.id),p.requires||[])&&equal(s.acquisitionRequiredItems.map(x=>[x.id,x.quantity]),Object.entries(p.acquisitionRequiredItems||{}))&&equal(s.acquisitionBaseFunctions,p.requiresBaseFunc||[]),'Origin source mismatch '+o.id);
    const candidates=sharedTerminalCandidates(r,c=>c.campaignContext?.kind==='compatible');
    let best=null;
    for(const c of candidates){
     const digest=createHash('sha256').update(JSON.stringify({steps:c.steps,raw:c.raw,stats:c.stats,total:c.total,branches:c.branchChoices})).digest('hex');
     check(digest===c.resultHash,'Candidate digest '+c.id);
     const projected=projectCandidateGrowthLimit(r,c,modern);
     check(projected.kind==='conditional-upper-envelope'&&projected.finalSoldierType==='STR_SOLDIER_CHORT','Candidate growth '+c.id);
     if(!best||projected.total>best.total)best={id:c.id,total:projected.total};
    }
    check(s.replayedChortCandidates===candidates.length&&s.bestCandidateId===(best?.id??null)&&s.bestConditionalGrowth===(best?.total??null),'Archived witness mismatch '+o.id);
    rows.push({id:o.id,body:o.soldierType,min:o.psiMin,max:o.psiMax,status:o.initialPsiStatus,count:candidates.length});
    if(best)proofs.push({origin:o.id,count:candidates.length,total:best.total,key:'origin-archive:'+o.id+':'+best.id});
   }
   const archived=report.records.flatMap(r=>sharedTerminalCandidates(r,c=>c.campaignContext?.kind==='compatible'));
   check(archived.length===proofs.reduce((n,p)=>n+p.count,0),'Archive Chort witness outside eligibility list');
   return {snapshot,permittedBodies,sourceHash:report.sourceHash,metadata:modern.meta.source.metadataSha256,profiles:modern.profiles.length,types:audit.types.map(t=>t.id).sort(),rows,proofs,archived:archived.length,threshold:t.psiThreshold,minRank:t.minRank};
}
