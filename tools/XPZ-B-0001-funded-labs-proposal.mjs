// followup-100: explicitly user-authorized financial assumption and original personal lab construction.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawPin='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
export const fundedSteps={
 finance:{type:'assumeSufficientKnightFunds',assumption:'user-authorized-sufficient-funds',amount:10000000,assumeNotEarned:true},
 build:{type:'buildFundedPersonalLabs',facility:'STR_PERSONAL_LABS',x:5,y:3,assumeRetainedConnectedLayout:true,rawSha256:rawPin},
 complete:{type:'completeFundedPersonalLabs',facility:'STR_PERSONAL_LABS',x:5,y:3,assumeUninterruptedConstruction:true},
 offering:{type:'settleKnightPurpleBloom',recipe:'STR_OFFERING_TO_PURPLE_BLOOM',count:1,assumeIdleEngineerAndWorkspace:true,assumeCompletion:true,rawSha256:rawPin}
};
export function applyFundedLabsProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const b=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(b),rawPin);const R=b.toString('utf8').replace(/\r\n/g,'\n');
 const get=(id,re)=>{const a=[...R.matchAll(new RegExp('^  - type: '+id+'(?: +#.*)?\\n[\\s\\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\\s\\S]))','gm'))].map(x=>x[0]).filter(x=>re.test(x));assert.equal(a.length,1,id);return a[0];};
 const lab=get('STR_PERSONAL_LABS',/provideBaseFunc:/);assert.match(lab,/buildCost: 950000\s+buildTime: 28\s+monthlyCost: 60000/);assert.match(lab,/maxAllowedPerBase: 1\s+labs: 4/);assert.match(lab,/provideBaseFunc: \[STUDY, LAB\]\s+requiresBaseFunc: \[CPU\]\s+requires:\s+- STR_PERSONAL_LABS\s+buildCostItems:\s+STR_SC_WIRE:\s+build: 25/);assert(!/\n    (size|sizeX|sizeY|upgradeOnly|connectorsDisabled):/.test(lab));
 const recipe=R.match(/^  - name: STR_OFFERING_TO_PURPLE_BLOOM\n[\s\S]*?(?=^  - (?:type|name|id): |^[A-Za-z_][A-Za-z0-9_]*:|$(?![\s\S]))/gm).find(x=>x.includes('requiredItems:'));
 assert.match(recipe,/requiresBaseFunc: \[CULT\]\s+requires:\s+- STR_MUTANT_BLESSINGS\s+space: 0\s+time: 200\s+cost: 0\s+requiredItems:\s+STR_MUTANT_BLESSINGS: 69\s+producedItems:\s+STR_OFFERING_TO_PURPLE_BLOOM: 1\s+STR_TROPHY_CREDIT_MUTANT_ALLIANCE: 300\s+refund: true/);
 const start=R.slice(R.indexOf('\nstartingBase:\n')).split('\n  randomSoldiers:')[0];
 const placed=[...start.matchAll(/^    - type: (STR_\w+)\n      x: (\d+)\n      y: (\d+)$/gm)].map(x=>({id:x[1],x:+x[2],y:+x[3]}));
 for(const p of placed){const q=get(p.id,/mapName:/);const size=k=>Number(q.match(new RegExp('^    '+k+': (\\d+)$','m'))?.[1]??q.match(/^    size: (\d+)$/m)?.[1]??1);assert(!(p.x<=5&&5<p.x+size('sizeX')&&p.y<=3&&3<p.y+size('sizeY')),'personal labs overlap '+p.id);}
 const p=path.join(root,'public/research-v2/forward/forward-core.js'),before=fs.readFileSync(p),t=before.toString('utf8');
 const expected=Object.fromEntries(Object.values(fundedSteps).map(x=>[x.type,x]));
 const hook=[
 'const fundedExpected='+JSON.stringify(expected)+';',
 'function fundedLabReplay(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason}),seen=type=>history.find(h=>h.step?.type===type);',
 ' if(!sameLeaderPrison(step,fundedExpected[step.type])||seen(step.type)||input.pendingFree||!input.inventoryKnown||!input.baseFunctionsKnown||!Number.isSafeInteger(input.funds)||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+rawPin+'"))return fail("funded lab source or assumptions invalid");',
 ' const world=structuredClone(input);',
 ' if(step.type==="assumeSufficientKnightFunds"){if(!seen("completeKnightLibrary")||!Number.isSafeInteger(input.funds+step.amount))return fail("invalid funding context");world.funds+=step.amount;return {ok:true,world,assumed:true,notes:["User explicitly permits sufficient cash. 10000000 scenario allowance, not earned or real game funds. No items/functions granted."]};}',
 ' if(step.type==="buildFundedPersonalLabs"){if(!seen("assumeSufficientKnightFunds")||!seen("completeKnightLibrary")||!input.facilities.has("STR_LIBRARY")||!input.researched.has("STR_PERSONAL_LABS")||input.disabled.has("STR_PERSONAL_LABS")||!input.baseFunctions.has("CPU")||input.facilities.has("STR_PERSONAL_LABS")||input.funds<950000||(input.items.STR_SC_WIRE??0)<25)return fail("personal lab prerequisites, material or funds missing");world.funds-=950000;world.items.STR_SC_WIRE-=25;}',
 ' else if(step.type==="completeFundedPersonalLabs"){const b=seen("buildFundedPersonalLabs");if(!b||input.month<b.world.month+2||!input.baseFunctions.has("CPU"))return fail("personal labs not complete");world.facilities.add("STR_PERSONAL_LABS");world.baseFunctions.add("STUDY");world.baseFunctions.add("LAB");}',
 ' else if(step.type==="settleKnightPurpleBloom"){if(!input.researched.has("STR_MUTANT_BLESSINGS")||input.disabled.has("STR_MUTANT_BLESSINGS")||!input.baseFunctions.has("CULT")||!input.baseFunctions.has("SHOP")||(input.items.STR_MUTANT_BLESSINGS??0)<69||!["STR_OFFERING_TO_PURPLE_BLOOM","STR_TROPHY_CREDIT_MUTANT_ALLIANCE"].every(id=>data.sourceItemIds.has(id)))return fail("offering requirements missing");world.items.STR_MUTANT_BLESSINGS-=69;world.items.STR_OFFERING_TO_PURPLE_BLOOM=(world.items.STR_OFFERING_TO_PURPLE_BLOOM??0)+1;world.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE=(world.items.STR_TROPHY_CREDIT_MUTANT_ALLIANCE??0)+300;return {ok:true,world,assumed:true,notes:["Original offering recipe, 69 blessings consumed, one offering plus 300 alliance credits, 200 hours, idle engineer and completion assumed."]};}',
 ' else return fail("unknown funded lab action");',
 ' return {ok:true,world,assumed:true,notes:["Original personal labs: 950000, 25 wires, CPU, 28 days and max one per base. Retained connected tile and uninterrupted calendar assumed. Study activates only after completion. Upkeep not modeled."]};',
 '}'
 ].join('\n')+'\n';
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=replace(t,'const allowed=new Set([','const allowed=new Set('+JSON.stringify(Object.keys(expected)).slice(0,-1)+',');
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,'const result=Object.hasOwn(libraryExpected,step.type)?','const result=Object.hasOwn(fundedExpected,step.type)?fundedLabReplay(data,snapshots,before,step):Object.hasOwn(libraryExpected,step.type)?');
 fs.writeFileSync(p,out);return {rawPin,beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),assumedCash:10000000,lab:{x:5,y:3,cost:950000,wire:25,days:28,monthlyCost:60000},scope:'User-authorized hypothetical money only. No earned funds claimed, no generic material grants.'};
}
