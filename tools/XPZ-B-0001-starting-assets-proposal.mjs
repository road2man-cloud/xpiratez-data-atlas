// followup-86: narrowly recognize original, retained starting inventory and laboratory.
// Forward replay only, explicit new type; no fallback to generic externalInputs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hash='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6',metadata='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
export const startingAssetsStep={type:'retainStartingAssets',assumeRetention:true,source:'Piratez.rul:startingBase',rawSha256:hash,items:{STR_MENACING_HULL:1,STR_TINY_DRILL:1},facility:{id:'STR_LABORATORY',x:2,y:4,functions:['LAB','CPU']}};
export function applyStartingAssetsProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset',bytes=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));
 assert.equal(sha(bytes),hash);
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),start=raw.indexOf('\nstartingBase:\n');assert(start>=0);
 const body=raw.slice(start).split(/\n\S/)[0]||raw.slice(start+1).split(/\n\S/)[0];
 // leading newline makes split ambiguous, use exact top-level boundary.
 const base=raw.slice(start+1).split(/\n[^\s#][^\n]*:\s*\n/)[0];
 const layout=base.split('\n  randomSoldiers:')[0],inventory=base.split('\n  items:\n')[1].split('\n  scientists:')[0];
 assert.equal((layout.match(/^    - type: STR_LABORATORY$/gm)||[]).length,1);
 assert.match(layout,/\n    - type: STR_LABORATORY\n      x: 2\n      y: 4\n/);
 for(const id of Object.keys(startingAssetsStep.items)){assert.equal((inventory.match(new RegExp('^    '+id+': 1$','gm'))||[]).length,1);}
 const block=(tag,id)=>{const i=raw.indexOf('\n  - '+tag+': '+id+'\n');assert(i>=0,id);return raw.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 assert.match(block('type','STR_LABORATORY'),/provideBaseFunc: \[LAB, CPU\]\s+requires:\s+- STR_UNAVAILABLE/);
 const facilities=[...layout.matchAll(/^    - type: (STR_[A-Z0-9_]+)$/gm)].map(x=>x[1]);
 const capacities=Object.fromEntries([...new Set(facilities)].map(id=>[id,Number(block('type',id).match(/^    workshops: (\d+)$/m)?.[1]??0)]));
 const defaultWorkshopSpace=facilities.reduce((n,id)=>n+capacities[id],0);assert.equal(defaultWorkshopSpace,55);
 const file='public/research-v2/forward/forward-core.js',p=path.join(root,file),before=fs.readFileSync(p),t=before.toString('utf8');
 const a="const allowed=new Set(['campaignContext','externalInputs',",b='function append(step){',c='const before=current(),result=step.type===';
 const hook=[
 'function applyRetainedStartingAssets(data,history,input,step){',
 ' const fail=reason=>({ok:false,world:input,reason});',
 ' const keys=(v,expected)=>v&&typeof v==="object"&&!Array.isArray(v)&&JSON.stringify(Object.keys(v).sort())===JSON.stringify([...expected].sort());',
 ' const exact=step.type==="retainStartingAssets"&&keys(step,["type","assumeRetention","source","rawSha256","items","facility"])&&step.assumeRetention===true&&step.source==="Piratez.rul:startingBase"&&step.rawSha256==="'+hash+'"&&keys(step.items,["STR_MENACING_HULL","STR_TINY_DRILL"])&&step.items.STR_MENACING_HULL===1&&step.items.STR_TINY_DRILL===1&&keys(step.facility,["id","x","y","functions"])&&step.facility.id==="STR_LABORATORY"&&step.facility.x===2&&step.facility.y===4&&JSON.stringify(step.facility.functions)===JSON.stringify(["LAB","CPU"]);',
 ' if(!exact)return fail("invalid starting inventory/lab evidence");',
 ' const r=data.baseFacilityFunctions?.STR_LABORATORY;',
 ' if(data.meta?.source?.metadataSha256!=="'+metadata+'"||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+hash+'")||!r||JSON.stringify(arr(r.provides))!==JSON.stringify(["LAB","CPU"])||JSON.stringify(arr(r.research))!==JSON.stringify(["STR_UNAVAILABLE"])||arr(r.requires).length||!(data.sourceItemIds instanceof Set)||!Object.keys(step.items).every(id=>data.sourceItemIds.has(id)))return fail("original starting asset projection mismatch");',
 ' if(input.difficulty!==1||input.pendingFree||history.some(h=>h.step?.type==="retainStartingAssets")||history.some(h=>Object.keys(step.items).some(id=>Number(h.world.items?.[id]??0)!==0)||["LAB","CPU"].some(f=>h.world.baseFunctions?.has(f)))||Object.keys(step.items).some(id=>Number(input.items?.[id]??0)!==0)||["LAB","CPU"].some(f=>input.baseFunctions?.has(f)))return fail("starting asset context unknown, pending, already credited, or historically used");',
 ' const world=structuredClone(input);for(const [id,n] of Object.entries(step.items))world.items[id]=n;for(const f of step.facility.functions)world.baseFunctions.add(f);',
 ' return {ok:true,world,assumed:true,notes:["Original default startingBase items and lab retained/operational at selected base assumed. No actual stock/base observation; no funds granted."]};',
 '}',
 ].join('\n')+'\n';
 const replace=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,y);};
 let out=replace(t,a,"const allowed=new Set(['retainStartingAssets','campaignContext','externalInputs',");
 out=replace(out,'export function newForwardSession(data,{contextual=false}={}){',hook+'export function newForwardSession(data,{contextual=false}={}){');
 out=replace(out,c,'const before=current(),result=step.type==="retainStartingAssets"?applyRetainedStartingAssets(data,snapshots,before,step):step.type===');
 const n=Buffer.from(out);fs.writeFileSync(p,n);
 return {file,beforeBlob:blob(before),afterBlob:blob(n),afterSha256:sha(n),rawHash:hash,defaultWorkshopSpace,facilities,capacities,scope:'Retained original starting items and laboratory at selected base, conditional. Logical forward only; no arbitrary asset addition or repeat.'};
}
