// followup-84: raw-pinned recognition of retained vanilla starting well, not construction.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hash='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',metadata='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
export const step={type:'externalInputs',items:{},functions:['WELL','SHOP'],funds:0,assumption:true,reason:'Retained original starting-base well, not newly constructed',facilityEvidence:{facility:'STR_WELL',mode:'starting-base-retained-v1',rawSha256:hash,x:3,y:3}};
export function applyStartingWellProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',bytes=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));
 assert.equal(sha(bytes),hash);
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),start=raw.indexOf('\nstartingBase:\n');
 assert(start>=0);const facilities=raw.slice(start).split('\n  randomSoldiers:')[0];
 assert.equal((facilities.match(/^    - type: STR_WELL$/gm)||[]).length,1);
 assert.match(facilities,/\n    - type: STR_WELL\n      x: 3\n      y: 3\n/);
 const i=raw.indexOf('\n  - type: STR_WELL\n');assert(i>=0);const well=raw.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];
 assert.match(well,/provideBaseFunc: \[WELL, SHOP\]\s+requires:\s+- STR_INSPECT_MACHINERY/);
 assert(!/requiresBaseFunc:|upgradeOnly:|buildOverFacilities:|fakeUnderwaterOnly:/.test(well));
 const file='public/soldiers/modern/facility-capability.js',p=path.join(root,file),before=fs.readFileSync(p);
 const a='export function applyFacilityCapability(input,step,data){';
 const code=[
 'function retainedStartingWell(input,step,data){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' const e=step.facilityEvidence,r=data.baseFacilityFunctions?.STR_WELL;',
 ' if(step.type!=="externalInputs"||step.assumption!==true||typeof step.reason!=="string"||!step.reason||!step.items||Array.isArray(step.items)||Object.keys(step.items).length||step.funds!==0||Object.hasOwn(step,"mapLootEvidence")||!Array.isArray(step.functions)||step.functions.length!==2||!same(step.functions,["WELL","SHOP"])||e.facility!=="STR_WELL"||e.rawSha256!=="'+hash+'"||e.x!==3||e.y!==3||e.mode!=="starting-base-retained-v1")return fail("invalid original starting well evidence");',
 ' if(data.meta?.source?.metadataSha256!=="'+metadata+'"||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+hash+'")||!r||!same(arr(r.provides),["WELL","SHOP"])||!same(arr(r.research),["STR_INSPECT_MACHINERY"])||arr(r.requires).length)return fail("starting well raw projection mismatch");',
 ' if(input.pendingFree||input.difficulty!==1||!(input.baseFunctions instanceof Set)||input.baseFunctions.has("WELL")||input.baseFunctions.has("SHOP"))return fail("starting well context unknown, already recognized, or pending reward");',
 ' const world=structuredClone(input);world.baseFunctions.add("WELL");world.baseFunctions.add("SHOP");',
 ' return {ok:true,world,assumed:true,notes:["Original startingBase STR_WELL at (3,3), retained and operational at selected base assumed; not construction, no new funds or items; native base retention not verified."]};',
 '}',
 a,
 ' if(step.facilityEvidence?.mode==="starting-base-retained-v1")return retainedStartingWell(input,step,data);'
 ].join('\n');
 const t=before.toString('utf8');assert.equal(t.split(a).length,2);const out=Buffer.from(t.replace(a,code));fs.writeFileSync(p,out);
 return {file,beforeBlob:blob(before),afterBlob:blob(out),afterSha256:sha(out),rawHash:hash,scope:'Conditional recognition of default starting well, retained and operational; difficulty1, no construction or inventory/funds credit, no claim of actual base state.'};
}
