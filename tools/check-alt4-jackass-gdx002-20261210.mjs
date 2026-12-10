import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-birth-max-20261210.mjs');
assert.equal(sha(src),'3c63891a9d1f95179b9a9a5eb36883e5b7d28c80d54022aa7a4d0326154e69b7');
const s=src.toString(),start=s.indexOf('const rejection=fast.newForwardSession'),end=s.indexOf("console.log('BIRTH_RESULT ");
assert(start>0&&end>start);
const code=`
const yaml=(await import('node:module')).createRequire(process.cwd()+'/package.json')('js-yaml');
const eventBytes=readFileSync(rawRoot+'/Piratez_Events.rul');assert.equal(sha(eventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const ev=yaml.load(eventBytes.toString()),rule=ev.eventScripts.find(x=>x.type==='STR_GDX_EVENT_ORDERS_2');
assert.equal(rule.firstMonth,9);assert.equal(rule.executionOdds,50);
const trial=newFast.newForwardSession(recovery,{contextual:true}),remaps=new Map(),edits=[],checks=[];
let fail=null;
for(let i=0;i<steps.length;i++){
 if(i===16)continue;
 const a=structuredClone(steps[i]);if(i===1){a.band='max';a.assumeBirthBand=true;}
 if(a.type==='collectItemReward'){assert(remaps.has(a.sourceIndex));a.sourceIndex=remaps.get(a.sourceIndex);}
 if(i===244||i===1739){
 const w=trial.current(),next=i===244?10:21;
 const r0=ev.eventScripts.find(x=>x.type===a.script);
 const conditions=Object.entries(r0.researchTriggers??{}).map(([id,required])=>({id,required,active:w.researched.has(id)&&!w.disabled.has(id)}));
 assert(conditions.every(x=>x.active===x.required));
 const r=trial.append({type:'advanceMonth',month:next});if(!r.ok){fail={index:i,reason:r.reason,phase:'advance'};break;}
 edits.push({beforeOriginalIndex:i,insert:{type:'advanceMonth',month:next}});
 checks.push({index:i,from:w.month,to:next,conditions});
 }
 if(a.type==='advanceMonth'&&a.month===trial.current().month){edits.push({removeOriginalIndex:i,reason:'already advanced'});continue;}
 const r=trial.append(a);if(!r.ok){fail={index:i,step:a,reason:r.reason};break;}
 remaps.set(i,trial.actionCount()-1);
}
const w=trial.current(),digest=sha(JSON.stringify(stable(w)));
const report={schema:'ALT4_GDX002_MONTH_REPAIR_V1',accepted:trial.actionCount(),research:w.researched.size,month:w.month,digest,checks,edits,failure:fail,sameFinalWorld:digest==='67c7352fa528b9040bcfc78d7e9d8a55fa232944160e5b3cd920bddd40ff1d06',actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0,limitations:['Local research gate repairs only; event slot competition and nonresearch gates not verified','No native play or actual time cost proof']};
writeFileSync('docs/ALT4_JACKASS_GDX002_20261210.json',JSON.stringify(report,null,2)+String.fromCharCode(10),{flag:'wx'});console.log('GDX_RESULT '+JSON.stringify(report));
`;
await import('data:text/javascript;base64,'+Buffer.from(s.slice(0,start)+code+s.slice(end).replace("console.log('BIRTH_RESULT '+JSON.stringify(result));","")).toString('base64'));
