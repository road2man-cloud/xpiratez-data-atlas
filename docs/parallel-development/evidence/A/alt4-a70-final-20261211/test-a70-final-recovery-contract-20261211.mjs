import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const id='STR_DOCTOR_X_A70';
// Conservative admission contract, not a replacement for native debriefing.
export function receipt(x, claimed=new Set()){
 if(x.unit!==id || x.spawnFaction!==0 || !x.summoned || !x.recoverable || x.dead) return 0;
 if(x.stage!==2 || !x.finalDebrief || !x.success || x.playersSurvived<=0) return 0;
 if(!x.fakeCivilian || !x.itemRuleVerified || x.recoveryItem!==id || x.alien || x.transformations!==false) return 0;
 if(!x.missionId || claimed.has(x.missionId)) return 0;
 claimed.add(x.missionId);return 1;
}
const good={unit:id,spawnFaction:0,summoned:true,recoverable:true,dead:false,stage:2,finalDebrief:true,success:true,playersSurvived:1,fakeCivilian:true,itemRuleVerified:true,recoveryItem:id,alien:false,transformations:false,missionId:'fixture-1'};
const tests=[['normal',{},1],['dead',{dead:true},0],['wrong faction',{spawnFaction:2},0],['not summoned',{summoned:false},0],['not recoverable',{recoverable:false},0],['stage one',{stage:1},0],['not final',{finalDebrief:false},0],['failure',{success:false},0],['no survivors',{playersSurvived:0},0],['no fake civilian',{fakeCivilian:false},0],['unverified item',{itemRuleVerified:false},0],['wrong item',{recoveryItem:'OTHER'},0],['alien containment unresolved',{alien:true},0],['transformation unresolved',{transformations:true},0],['missing mission',{missionId:''},0]];
const results=tests.map(([name,patch,expected])=>{assert.equal(receipt({...good,...patch}),expected,name);return {name,passed:true}});
const seen=new Set();assert.equal(receipt(good,seen),1);assert.equal(receipt(good,seen),0);results.push({name:'duplicate',passed:true});
const result={scope:'synthetic conservative final-stage admission only',passed:results.length,tests:results,campaignExecuted:false,actualGameCertified:false,stageTransferVerified:false,itemRuleVerifiedInGame:false,baseline:{research:2330,actions:3299,goals:4}};
writeFileSync(new URL('a70-final-recovery-contract-result-20261211.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
