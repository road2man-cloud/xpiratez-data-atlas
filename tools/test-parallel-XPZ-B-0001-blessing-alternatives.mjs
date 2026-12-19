// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// No production edits or month advances. Report negative gates and actual accepted steps.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const p=read('XPZ-B-0001-gdx-rejoin-month30-report.json'),early=read('XPZ-B-0001-gdx-early-continuation-report.json'),pers=read('XPZ-B-0001-gdx-persuasion-probe-report.json'),school=read('XPZ-B-0001-gdx-pupil-school-rejoin-report.json');
for(const [k,h] of Object.entries(p.source.pin))assert.equal(blob(k),h,k);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const k=String(u).split('?')[0];return fs.existsSync(k)?new Response(fs.readFileSync(k)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),m='export const directCareerRows = ';
const row=JSON.parse(t.slice(t.indexOf(m)+m.length).trim().replace(/;$/,''))[p.source.id];
const actions=[...row.actions.slice(0,188),...early.newActions,...pers.suffix,...school.suffix,...p.rejoinedActions];
assert.equal(actions.length,2129);
const s=newForwardSession(data,{contextual:true});
for(const [i,a] of actions.entries()){const r=s.append(a);assert(r.ok,JSON.stringify({i,a,reason:r.reason}));}
const has=id=>s.current().researched.has(id),stock=id=>s.current().items[id]??0,disabled=id=>s.current().disabled.has(id);
const prior=read('XPZ-B-0001-gdx-month30-followup-report.json');
for(const a of prior.suffix){const r=s.append(a);assert(r.ok,r.reason);}
const initialResearch=new Set(s.current().researched);
assert.equal(s.actionCount(),2130);assert.equal(initialResearch.size,1424);assert.equal(s.current().month,30);
const hostage=read('XPZ-B-0001-gdx-hostage-reward-report.json');
for(const a of hostage.suffix){const r=s.append(a);assert(r.ok,r.reason);}
// Extend the verified B candidate using only indexed reward/supply sources.
const priorFree=read('XPZ-B-0001-gdx-free-research-report.json');
for(const a of priorFree.suffix){const r=s.append(a);assert(r.ok,r.reason);}
assert.equal(s.actionCount(),2133);assert.equal(s.current().researched.size,1425);assert.equal(s.current().month,30);

const target='STR_SIVALINGA',blessing='STR_MUTANT_BLESSINGS',complaint='STR_MUTANT_COMPLAINT',offering='STR_OFFERING_TO_PURPLE_BLOOM';
const optimistic=read('XPZ-B-0001-gdx-sivalinga-offering-report.json');
for(const a of optimistic.suffix.slice(0,4)){const r=s.append(a);assert(r.ok,r.reason);}
assert.equal(s.actionCount(),2137);assert.equal(s.current().researched.size,1426);
assert(has(target));assert.equal(stock(blessing),6);


// Audit actual fixed receipt support without changing shared production modules.
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
for(const file of ['Piratez.rul','Piratez_Events.rul'])assert.equal(sha(rawRoot+'/'+file),raw.meta.source.rules.find(x=>x.file===file).sha256);
const e=fs.readFileSync(rawRoot+'/Piratez_Events.rul','utf8'),r=fs.readFileSync(rawRoot+'/Piratez.rul','utf8');
const block=(t,id,kind='name')=>t.match(new RegExp('^  - '+kind+': '+id+'\\s*\\r?\\n[\\s\\S]*?(?=^  - (?:name|type): |$(?![\\s\\S]))','m'))?.[0];
const sacrifice=block(e,'STR_SACRIFICES'),script=block(e,'STR_SACRIFICES','type'),bounty=block(r,'STR_CIVILIAN_TRIBAL_BOUNTY'),statue=block(r,'STR_LIZARDMAN_STATUE_EX');
assert(sacrifice&&script&&bounty&&statue);
assert.match(script,/executionOdds: 75/);assert.match(script,/STR_CROWNING_UC: true/);
const choices=[...sacrifice.matchAll(/STR_CREDIT_CHIP_(D|M|00|01): (\d+)\s*\r?\n\s*STR_MUTANT_BLESSINGS: (\d+)/g)].map(m=>({['STR_CREDIT_CHIP_'+m[1]]:Number(m[2]),STR_MUTANT_BLESSINGS:Number(m[3])}));
assert.deepEqual(choices.map(x=>x.STR_MUTANT_BLESSINGS),[5,3,2,1]);
assert.match(bounty,/STR_MUTANT_BLESSINGS: 3/);assert.match(bounty,/cost: 0/);assert.match(statue,/STR_MUTANT_BLESSINGS: 9/);
const old=s.actionCount(),oldBless=stock('STR_MUTANT_BLESSINGS'),oldApple=stock('STR_APPLE');
assert.equal(old,2137);assert(has('STR_CROWNING_UC'));
const trial=s.append({type:'advanceMonth',month:31});assert(trial.ok);
const event={type:'eventItem',event:'STR_SACRIFICES',script:'STR_SACRIFICES',assumeOutcome:true},sourceIndex=s.actionCount();
const generated=s.append(event);assert(generated.ok,generated.reason);
const rs=s.itemRewards().filter(x=>x.source===event.event&&x.sourceIndex===sourceIndex);assert.equal(rs.length,1);
const receipt=rs[0],received=s.append(receipt.step);assert(received.ok,received.reason);
assert.equal(stock('STR_MUTANT_BLESSINGS'),oldBless);assert.equal(stock('STR_APPLE'),oldApple+1);
const duplicate=s.append(receipt.step);assert(!duplicate.ok);
const unsupported=s.itemRewards('STR_MUTANT_BLESSINGS').filter(x=>x.source===event.event&&x.sourceIndex===sourceIndex);assert.equal(unsupported.length,0);
const gold={type:'eventItem',event:'STR_GOLD_NOBLE_SAVAGE',script:'STR_CAPTAIN_GOLD_EVENTS_1',assumeOutcome:true};
const goldAttempt=s.append(gold);assert(!goldAttempt.ok);
const goldRule=block(e,'STR_CAPTAIN_GOLD_EVENTS_1','type'),weight=Number(goldRule.match(/STR_GOLD_NOBLE_SAVAGE: (\d+)/)[1]),total=[...goldRule.matchAll(/^        STR_\w+: (\d+)\s*$/gm)].reduce((a,m)=>a+Number(m[1]),0);
assert.equal(weight,50);assert.equal(total,995);
const engine='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/Geoscape/GeoscapeEventState.cpp',engineText=fs.readFileSync(engine,'utf8');assert.match(engineText,/RNG::generate\(0, rule.getRandomMultiItemList\(\).size\(\) - 1\)/);assert.match(engineText,/auto& sublist = rule.getRandomMultiItemList\(\).at\(pickItem\)/);
const report={schema:'XPZ_B_ALTERNATIVE_BLESSING_AUDIT_V1',source:p.source,rawHashes:{Piratez:sha(rawRoot+'/Piratez.rul'),Events:sha(rawRoot+'/Piratez_Events.rul'),GeoscapeEventState:sha(engine)},baseline:{actions:old,month:30,blessings:oldBless},sacrifice:{choices,executionOdds:75,expectedMonthlyBlessings:0.75*choices.reduce((a,x)=>a+x.STR_MUTANT_BLESSINGS,0)/choices.length,sourceIndex,eventAccepted:generated.ok,fixedReceiptAccepted:received.ok,fixedItems:receipt.items,blessingsCredited:stock('STR_MUTANT_BLESSINGS')-oldBless,duplicateRejected:!duplicate.ok,randomBundleUnsupported:unsupported.length===0},tribal:{weight,total,odds:15,monthlyScripts:3,blessingsPerBounty:3,eventAccepted:goldAttempt.ok,reason:goldAttempt.reason},statue:{fixed:9,random:[1,11,21,31,41],cost:5000,stock:stock('STR_LIZARDMAN_STATUE')},actualGameCertified:false,productionChanged:false,diagnosticOnly:true};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));