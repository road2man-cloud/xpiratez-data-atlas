// V4.21: partial, source-constrained recovery from a recurring raid.
// No tactical simulation: site flight/arrival, victory, survivors and actual
// debrief remain explicit scenario assumptions; never manufacture score.
import assert from "node:assert/strict";
const active=(s,id)=>s.world.researched.has(id)&&!s.world.disabled.has(id);
export function createRaidRecovery({plans=[],itemFields,record,startingCrafts}){
 const selected=new Map();
 for(const p of plans){
  assert(!selected.has(p.month)&&Number.isInteger(p.month)&&p.month>=p.script.firstMonth);
  assert(p.script.odds>0&&p.script.odds<=100&&p.raceWeight>0&&p.raceWeight<=p.raceTotal);
  assert(p.script.missionWeight>0&&p.script.regionWeight>0);
  assert(p.initialDelayMinutes>=p.script.startDelay&&p.initialDelayMinutes<=p.script.startDelay+p.script.randomDelay);
  const timer=Math.floor(p.objectiveWaveTimer/30),min=Math.floor(timer/2)*30,max=(Math.floor(timer/2)+timer)*30;
  assert(p.objectiveDelayMinutes>=min&&p.objectiveDelayMinutes<=max&&p.objectiveDelayMinutes%30===0);
  assert(p.assumedTrajectoryMinutes>0&&p.appearHours===(p.initialDelayMinutes+p.objectiveDelayMinutes+p.assumedTrajectoryMinutes)/60);
  assert(Number.isInteger(p.appearHours)&&p.durationHours>=p.durationMin&&p.durationHours<=p.durationMax);
  assert(p.arrivalHours>0&&p.arrivalHours<p.durationHours&&p.returnHours>=p.arrivalHours+1);
  assert(p.recovery.every(x=>Number.isSafeInteger(x.count)&&x.count===1&&x.lowQty>=1&&x.itemSets.length>=1&&x.itemSets.every(y=>Array.isArray(y))));
  for(const x of p.recovery){
   assert(itemFields[x.item]&&x.possibleLevels.length>0);
   for(const level of x.possibleLevels)assert(x.itemSets[Math.min(level,x.itemSets.length-1)].filter(k=>k===x.item).length>=x.count);
  }
  assert(new Set(p.recovery.map(x=>x.rank)).size===p.recovery.length);
  assert(startingCrafts.some(c=>c.type===p.craft&&c.status==="STR_READY"));
  selected.set(p.month,p);
 }
 function queue(s){
  const p=selected.get(s.world.month);
  if(!p)return;
  s.raidQueue??=[];s.raidReceipts??=[];
  assert(!s.raidQueue.some(x=>x.month===p.month)&&!s.raidReceipts.some(x=>x.month===p.month),"RAID_DUPLICATE_MONTH");
  const missing=p.script.positive.filter(id=>!active(s,id));
  if(missing.length||p.script.negative.some(id=>s.world.researched.has(id))||s.soldiers<p.craftCrew){
   record(s,"raidNotScheduled",{id:p.id,month:p.month,missing,reason:"CONDITIONAL_SCRIPT_OR_CREW_GATE"});return;
  }
  const q={month:p.month,id:p.id,phase:"scheduled",scheduled:s.elapsedHours,appears:s.elapsedHours+p.appearHours};
  q.expires=q.appears+p.durationHours;q.arrives=q.appears+p.arrivalHours;q.returnDue=q.appears+p.returnHours;
  s.raidQueue.push(q);record(s,"raidScheduled",{...q,script:p.script.id,race:p.race,region:p.region,city:p.city,conditional:true});
 }
 function hour(s){
  for(const q of [...(s.raidQueue||[])]){
   const p=selected.get(q.month);assert(p&&p.id===q.id,"RAID_SCENARIO_NOT_RESTORED");
   if(q.phase==="scheduled"&&s.elapsedHours>=q.appears){
    q.phase="appeared";record(s,"raidAppeared",{...q,deployment:p.deployment,customDeployment:p.customDeployment,conditional:true});
   }
   if(q.phase==="appeared"&&s.elapsedHours>=q.arrives){
    assert(s.elapsedHours<q.expires&&!s.raidQueue.some(x=>x!==q&&x.phase==="returning")&&!s.missionQueue.some(x=>x.phase==="returning"),"RAID_ARRIVAL_OR_CRAFT_CONFLICT");
    assert(s.soldiers>=p.craftCrew,"RAID_CREW_GATE");
    q.phase="returning";
    record(s,"raidConditionalDebrief",{...q,actualDebrief:false,combatScore:null,assumptions:p.assumptions});
   }
   if(q.phase==="returning"&&s.elapsedHours>=q.returnDue){
    const loot={};
    for(const x of p.recovery)loot[x.item]=(loot[x.item]||0)+x.count;
    const volume=Object.entries(loot).reduce((n,[id,c])=>n+itemFields[id].size*c,0);
    assert(Number.isFinite(volume)&&volume<=s.expeditionFreeStorageAssumed,"RAID_STORAGE_CONDITIONAL_GATE");
    for(const [id,n] of Object.entries(loot))s.world.items[id]=Number(s.world.items[id]||0)+n;
    const receipt={id:q.id,month:q.month,script:p.script.id,race:p.race,city:p.city,customDeployment:p.customDeployment,returned:s.elapsedHours,returnedMonth:s.world.month,loot,sourceEvidence:p.recovery,combatScore:null,actualDebrief:false,conditional:true,assumptions:p.assumptions};
    s.raidReceipts.push(receipt);s.raidQueue=s.raidQueue.filter(x=>x!==q);record(s,"raidPartialRecovery",receipt);
   }
  }
 }
 return {queue,hour};
}
