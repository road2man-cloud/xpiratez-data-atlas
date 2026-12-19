// B-only alternate noblewoman specimen supply and coproduct verification.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inflateRawSync} from 'node:zlib';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,restoreForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const pins={'public/data/soldier-career-normalized-v1-direct.js':'a2b534fcefcae84626c7fd4eda1c73944af75ff1','public/data/soldiers-modern-index.json':'270fd95ec03e1c8b64d6d538173afec6f86fb1ed','public/db-runtime.js':'ddb120b0c7def5a639116e9c085799013ae7a819','public/soldiers/modern/specimen-supply.js':'09d50354f298399314a1948975908f3ba3ba3820','public/research-v2/forward/forward-core.js':'3d32a3dbab22f0d3fa310447eacb8254f699baf4','public/research-v2/forward/registered-routes.json':'1ab5cece900a6a609072aae6b2387caa1133fb0b','public/soldiers/modern/logical-research-route.js':'1cd4b19942f12500b2e052fcea279f6c9a8e9134'};
for(const [p,h] of Object.entries(pins))assert.equal(blob(p),h,p);
const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const ruleBytes=fs.readFileSync(root+'/Piratez.rul'),eventBytes=fs.readFileSync(root+'/Piratez_Events.rul');
assert.equal(sha(ruleBytes),'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
assert.equal(sha(eventBytes),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const block=(bytes,tag,id)=>{const t=bytes.toString('utf8').replace(/\r\n/g,'\n'),k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0];};
const ruleIds=['STR_REJECT_THE_POWER','STR_EMBRACE_THE_POWER','STR_SHADOW_CHASING','STR_SHADOW_CHASING_DEP','STR_DARK_STAR','STR_CODEX_GOLD','STR_GDX_008','STR_GDX_190','STR_SCHOOL_BOOKS','STR_HOSTAGE_LOVER_OF_DR_X'];
const rawRules=Object.fromEntries(ruleIds.map(id=>[id,block(ruleBytes,'name',id)]));
const scripts=['STR_BLESSINGS','STR_BLESSINGS_ACCEL','STR_SIVALINGA_RESURRECTION_EVENT','STR_BLESSINGS_2','STR_BLESSINGS_2B'];
const rawScripts=Object.fromEntries(scripts.map(id=>[id,block(eventBytes,'type',id)]));
assert.match(rawRules.STR_REJECT_THE_POWER,/disables:\s*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_EMBRACE_THE_POWER,/disables:\s*- STR_REJECT_THE_POWER/);
assert.match(rawRules.STR_SHADOW_CHASING,/dependencies:[\s\S]*- STR_EMBRACE_THE_POWER/);
assert.match(rawRules.STR_CODEX_GOLD,/STR_SHADOW_CHASING:\s*- STR_DARK_STAR/);
for(const id of ['STR_BLESSINGS_2','STR_BLESSINGS_2B'])assert.match(rawScripts[id],/STR_REJECT_THE_POWER: true/);
const artifactId=16002053942,expectedDigest='7122e0161adba3529c51c78402e7a02d78ff569eff6c71f6589cb65fa1a486c4';
const zip=process.env.XPZ_MATRIX_ZIP?fs.readFileSync(process.env.XPZ_MATRIX_ZIP):execFileSync('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/actions/artifacts/'+artifactId+'/zip'],{maxBuffer:4*1024*1024});
assert.equal(zip.length,104208);assert.equal(sha(zip),expectedDigest);
function unzipJson(b,suffix){
 const e=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));assert(e>=0);let p=b.readUInt32LE(e+16);const n=b.readUInt16LE(e+10),matches=[];
 for(let i=0;i<n;i++){assert.equal(b.readUInt32LE(p),0x02014b50);const method=b.readUInt16LE(p+10),len=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),nl=b.readUInt16LE(p+28),el=b.readUInt16LE(p+30),cl=b.readUInt16LE(p+32),off=b.readUInt32LE(p+42),name=b.subarray(p+46,p+46+nl).toString();if(name===suffix||name.endsWith('/'+suffix)){assert.equal(b.readUInt32LE(off),0x04034b50);const start=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28);const bytes=b.subarray(start,start+len);assert([0,8].includes(method));const out=method===8?inflateRawSync(bytes):bytes;assert.equal(out.length,size);matches.push(JSON.parse(out.toString('utf8')));}p+=46+nl+el+cl;}
 assert.equal(matches.length,1,suffix);return matches[0];
}
const matrix=unzipJson(zip,'difficulty-1.json'),summary=unzipJson(zip,'summary.json');
assert(summary.allPassed&&matrix.ok&&matrix.phase==='complete');assert.equal(matrix.result.actions,2163);assert.equal(matrix.result.research,1425);assert.equal(matrix.result.month,44);assert.equal(matrix.difficulty,1);assert.deepEqual(matrix.result.lostResearch,[]);assert.equal(matrix.actualGameCertified,false);
const {route,...envelope}=matrix;assert.deepEqual(envelope,summary.reports[0]);assert.equal(route.steps.length,2163);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack),missing=[];
globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(!fs.existsSync(p)){missing.push(p);return new Response(null,{status:404});}return new Response(fs.readFileSync(p));};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};



import {eventScriptVerdict,eventTriggerState} from '../public/soldiers/modern/event-chronology.js';
const getPinned=(p,h)=>{const b=fs.readFileSync(p);assert.equal(sha(b),h,p);return JSON.parse(b);};
const prior=getPinned(process.env.XPZ_B_FORK_RESULT||'XPZ-B-0001-gdx-codex-protected-result.json','1fc76f1e9a2ab249e5e9f1d6aea26dfc5cb9ca599c1267cc43861cf65ae3f5f6');
const gnome=getPinned(process.env.XPZ_B_GNOME_RESULT||'XPZ-B-0001-gdx-schoolbus-gnome-known-gates-result.json','786acec42b093b3a417d5c8a4eda2724cc1c1f23de4ba101a197736fcf29ca2e');
assert(gnome.allPairs);assert.equal(gnome.suffix.length,8);assert.equal(gnome.end.actions,547);
const s=restoreForwardSession(data,{...route,steps:[...route.steps.slice(0,prior.originalChoiceIndex),...prior.forkNewSteps,...gnome.suffix]});
const id='STR_HUMAN_NOBLEWOMAN',prize='STR_BOUNTY_HUNTING_PRIZE_SAYA',prereq=prize+'_PREQ',credit='STR_TROPHY_CREDIT_MUTANT_ALLIANCE',recipe=id+'_ROBBERY',chip='STR_CREDIT_CHIP_M',event='STR_TROUBLESEEKING_ENEMY';
const outputs={'STR_GOVT_CORPSE':2,'STR_MEDALLION':1,'STR_RING':1,'STR_LINGERIE':3,[chip]:100};
const rawNobleResearch=block(ruleBytes,'name',id),rawRecipe=block(ruleBytes,'name',recipe),rawPrizeResearch=block(ruleBytes,'name',prize);
const active=x=>s.current().researched.has(x)&&!s.current().disabled.has(x),stock=x=>s.current().items[x]??0;
const snap=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,difficulty:s.current().difficulty,pending:s.current().pendingFree??null,nobleResearch:active(id),nobleStock:stock(id),prizeResearch:active(prize),prizePreq:active(prereq),prizeStock:stock(prize),trophyCredit:stock(credit),rank2:active('STR_CAPTAINS_RANK_02'),embrace:active('STR_EMBRACE_THE_POWER'),reject:active('STR_REJECT_THE_POWER'),gnomeStock:stock('STR_GNOME'),outputs:Object.fromEntries(Object.keys(outputs).map(x=>[x,stock(x)]))});
const start=snap();assert.equal(start.actions,547);assert.equal(start.research,643);assert.equal(start.month,20);assert.equal(start.difficulty,1);assert(start.embrace&&!start.reject&&start.nobleResearch);assert.equal(start.nobleStock,0);
assert.match(rawRecipe,/STR_HUMAN_NOBLEWOMAN: 1/);for(const [k,v] of Object.entries(outputs))assert(rawRecipe.includes(k+': '+v));
const rawItemText=ruleBytes.toString('utf8').replace(/\r\n/g,'\n'),itemBlocks=rawItemText.split(/\n  - type: /).slice(1).filter(x=>x.startsWith(id+'\n')).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
const sourceBlocks=rawItemText.split(/\n  - name: /).slice(1).filter(x=>x.startsWith(prize+'\n')).map(x=>'  - name: '+x.split(/\n  - (?:type|id): |\n\S/)[0]);
assert(sourceBlocks.some(x=>x.includes(credit+': 3750')));
const base=new Set(s.current().researched),log=[],negative=[];
function attempt(step,tag){const before=snap(),r=s.append(step),after=snap();if(!r.ok)assert.deepEqual(after,before);log.push({tag,step,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],before,after});return r.ok;}
const deny=(step,tag)=>{assert(!attempt(step,tag),tag);negative.push(tag);};
const manufacture={type:'manufacture',item:chip,recipe,count:1};
deny(manufacture,'no specimen: manufacture rejected');
deny({type:'purchaseSpecimen',item:id,count:1,assumeAvailability:true},'purchase unavailable before prize');
let month=0;const scriptHistory=[];for(const [index,{step}] of s.history().entries()){if(step.type==='advanceMonth')month=step.month;else if(['eventResearch','eventItem'].includes(step.type)&&step.script)scriptHistory.push({index,month,script:step.script,event:step.event});}
const audit=[];
const allScripts=eventBytes.toString('utf8').replace(/\r\n/g,'\n').split(/\n  - type: /).slice(1).map(x=>'  - type: '+x.split(/\n  - (?:name|id): |\n\S/)[0]);
for(const r of data.itemSupply[id].eventGrants??[]){const eb=block(eventBytes,'name',r.event);assert(eb.includes(id));for(const sc of r.scriptRoutes??[]){const rb=block(eventBytes,'type',sc.script),alias=rb.match(/eventWeights: \*(\w+)/)?.[1],anchor=alias?allScripts.find(x=>x.includes('eventWeights: &'+alias+'\n')):null;assert(rb.includes(r.event)||anchor?.includes(r.event));const v=eventScriptVerdict({...sc,eventId:r.event},eventTriggerState(s.current()),{mode:'current'});audit.push({event:r.event,script:sc.script,kind:v.kind,blocked:v.blocked,pending:v.pending,unknown:v.unknown,rawEvent:eb,rawScript:rb,rawAnchor:anchor??null,occupied:scriptHistory.some(x=>x.month===s.current().month&&x.script===sc.script),odds:sc.executionOdds,weight:sc.monthWeights?.[0]??null});}}
const eligible=audit.filter(a=>a.event===event&&a.kind!=='blocked'&&!a.unknown.length&&!a.occupied);assert(eligible.length,'no independent script slot');
const chosen=eligible[0];assert.notEqual(chosen.script,'STR_CAPTAIN_JACKDUMB_EVENTS_1');
const ix=s.actionCount();
assert(attempt({type:'eventItem',event,script:chosen.script,assumeOutcome:true},'alternate specimen event'));
const receipts=s.itemRewards(id).filter(x=>x.sourceIndex===ix&&x.items?.[id]===1);assert.equal(receipts.length,1);
assert(attempt(receipts[0].step,'source-bound specimen receipt'));
deny(receipts[0].step,'duplicate receipt rejected');
const afterSupply=snap();assert.equal(afterSupply.nobleStock,1);
assert(attempt(manufacture,'original manufacture recipe'));
const end=snap();assert.equal(end.nobleStock,0);for(const [k,v] of Object.entries(outputs))assert.equal(end.outputs[k]-afterSupply.outputs[k],v,k);
deny(manufacture,'second manufacture without specimen rejected');
const added=[...s.current().researched].filter(x=>!base.has(x)).sort(),lost=[...base].filter(x=>!s.current().researched.has(x)).sort();assert.deepEqual(lost,[]);assert.equal(end.actions-start.actions,3);assert.equal(end.month,start.month);assert(!end.pending);
const result={schema:'XPZ_B_GDX_NOBLEWOMAN_SUPPLY_V1',source:{main:'28e92941da97d35adf5f0dbdf8b6dbf7e674a465',a:'1dc9fd58a15e691b9927186f50e49bf9040c1984',b:'0fbba711bf6281e4b3a56a497826c0e0fb025455',artifactId,artifactSha256:expectedDigest,pins,ruleSha256:sha(ruleBytes),eventSha256:sha(eventBytes),gnomeReportSha256:'786acec42b093b3a417d5c8a4eda2724cc1c1f23de4ba101a197736fcf29ca2e'},start,afterSupply,end,added,lost,negative,log,audit,chosen,scriptHistory:scriptHistory.filter(x=>x.month===20&&x.script.startsWith('STR_CAPTAIN_JACKDUMB_EVENTS')),rawNobleResearch,rawRecipe,rawPrizeResearch,rawPrizeBlocks:sourceBlocks,rawItemBlocks:itemBlocks,outputs,suffix:s.exportRoute().steps.slice(547),missingOptionalGzip:missing,actualGameCertified:false,fullCampaignReplayed:false,productionChanged:false,limitations:['Source-bound random item outcome is a conditional assumption, not observed gameplay.','Chosen different recorded monthly script from Gnome acquisition; later monthly scheduler conflicts unverified.','Sufficient funds assumed; locked purchase still rejected.','Manufacturing time and refund behavior not simulated.','Only targeted supply and manufacture tested; relocation of the original later manufacture and downstream receipt identities belongs to integration.']};
assert(missing.every(p=>p==='public/data/soldiers-modern-index.json.gz'));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({start,afterSupply,end,added,lost,negative,chosen:{event:chosen.event,script:chosen.script,odds:chosen.odds,weight:chosen.weight},audit:audit.map(({event,script,kind,blocked,unknown,occupied})=>({event,script,kind,blocked,unknown,occupied})),log:log.map(({tag,step,ok,reason})=>({tag,step,ok,reason})),scriptHistory:result.scriptHistory}));
