import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-birth-max-20261210.mjs');
assert.equal(sha(src),'3c63891a9d1f95179b9a9a5eb36883e5b7d28c80d54022aa7a4d0326154e69b7');
const s=src.toString(),start=s.indexOf('const rejection=fast.newForwardSession'),end=s.indexOf("console.log('BIRTH_RESULT ");
assert(start>0&&end>start);
const code=`
const trial=newFast.newForwardSession(recovery,{contextual:true});
const remaps=new Map(),months=[],changes=[];
const snap=(w,m,index,interpolated)=>({month:m,index,interpolated,research:[...w.researched].sort(),disabled:[...w.disabled].sort(),items:w.items,otherItems:w.otherItems,facilities:[...w.facilities].sort(),globalFacilities:w.globalFacilities==null?null:stable(w.globalFacilities),funds:w.funds,difficulty:w.difficulty??null,soldierTypes:w.soldiers.map(x=>x.state.soldierType),generatedEvents:w.generatedEvents,region:w.baseRegions??null,country:w.baseCountries??null});
let previous=new Set(),lastMonth=0;
for(let i=0;i<steps.length;i++){
 if(i===16)continue;
 const a=structuredClone(steps[i]);if(i===1){a.band='max';a.assumeBirthBand=true;}
 if(a.type==='collectItemReward'){assert(remaps.has(a.sourceIndex));a.sourceIndex=remaps.get(a.sourceIndex);}
 if(i===1)months.push(snap(trial.current(),0,i,false));
 if(a.type==='advanceMonth'){for(let m=lastMonth+1;m<=a.month;m++)months.push(snap(trial.current(),m,i,m<a.month));lastMonth=a.month;}
 const r=trial.append(a);assert(r.ok,String(i)+': '+r.reason);remaps.set(i,trial.actionCount()-1);
 const w=trial.current(),current=new Set([...w.researched].filter(x=>!w.disabled.has(x)));
 const added=[...current].filter(x=>!previous.has(x)),removed=[...previous].filter(x=>!current.has(x));
 if(added.length||removed.length)changes.push({index:i,month:w.month,added,removed});previous=current;
}
const w=trial.current(),digest=sha(JSON.stringify(stable(w)));
assert.equal(digest,'67c7352fa528b9040bcfc78d7e9d8a55fa232944160e5b3cd920bddd40ff1d06');
assert.equal(months.length,35);
const ids=['STR_CAPTAIN_GOLD','STR_CAPTAIN_JACKDUMB','STR_DUMBASS_CBT_CHAMPION','STR_CAPTAINS_LOG_01'];
const selected=months.map(m=>({month:m.month,index:m.index,interpolated:m.interpolated,active:ids.filter(id=>m.research.includes(id)&&!m.disabled.includes(id)),researchCount:m.research.length,disabledCount:m.disabled.length,funds:m.funds,difficulty:m.difficulty,globalFacilitiesKnown:m.globalFacilities!==null,otherItemsKnown:m.otherItems!==null}));
const result={schema:'ALT4_JACKASS_MONTH_START_V1',accepted:trial.actionCount(),research:w.researched.size,digest,monthCount:months.length,selected,gateChanges:changes.filter(x=>x.added.some(id=>ids.includes(id))||x.removed.some(id=>ids.includes(id))),limitations:['Pre-advance model snapshots, not native save captures','Skipped months use last known modeled state; no unrecorded activity assumed','Global items/facilities and geography can remain unknown','No modified chronology or strict allocation yet'],actualGameCertified:false,admittedForPruning:false,actualCandidatesRemoved:0};
console.log('MONTH_RESULT '+JSON.stringify(result));
`;
await import('data:text/javascript;base64,'+Buffer.from(s.slice(0,start)+code+s.slice(end).replace("console.log('BIRTH_RESULT '+JSON.stringify(result));","")).toString('base64'));
