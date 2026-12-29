// B-owned source-bound follow-up from verified month-30 ALT4 GDX candidate.
// No production edits or month advances. Report negative gates and actual accepted steps.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession as legacySession} from '../public/research-v2/forward/forward-core.js';
import {newForwardSession as proposalSession} from '../public/research-v2/forward/forward-core-b-proposal.js';
import {availableItemRewards,applyItemReward} from '../public/research-v2/forward/item-reward-replay-b-proposal.mjs';
const baselineMode=process.argv.includes('--baseline');
const newForwardSession=baselineMode?legacySession:proposalSession;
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



// Stable state comparison across separate processes, including Set and Map.
const norm=x=>x instanceof Set?{set:[...x].map(norm).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))}:x instanceof Map?{map:[...x].map(([k,v])=>[norm(k),norm(v)]).sort((a,b)=>JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])))}:Array.isArray(x)?x.map(norm):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,norm(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(norm(x))).digest('hex');
const start={actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,stateHash:digest(s.current()),historyHash:digest(s.history()),fixedReceiptHash:digest(s.itemRewards())};
assert.equal(start.actions,2137);assert.equal(start.research,1426);assert.equal(start.month,30);
const reportPath=process.argv[2];
if(baselineMode){fs.writeFileSync(reportPath,JSON.stringify(start,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(start));process.exit(0);}
const baseline=read('XPZ-B-0001-sacrifice-bundle-baseline.json');
assert.deepEqual(start,baseline);
const event='STR_SACRIFICES',bless='STR_MUTANT_BLESSINGS';
const choices=[['STR_CREDIT_CHIP_D',20,5],['STR_CREDIT_CHIP_M',12,3],['STR_CREDIT_CHIP_00',7,2],['STR_CREDIT_CHIP_01',3,1]];
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const bytes=fs.readFileSync(rawRoot+'/Piratez_Events.rul');
assert.equal(createHash('sha256').update(bytes).digest('hex'),'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const rawEvent=bytes.toString('utf8').split('  - name: STR_SACRIFICES\r\n')[1]||bytes.toString('utf8').split('  - name: STR_SACRIFICES\n')[1];
assert(rawEvent);const found=[...rawEvent.split('# Omnivender')[0].matchAll(/STR_CREDIT_CHIP_(D|M|00|01): (\d+)\s*\r?\n\s*STR_MUTANT_BLESSINGS: (\d+)/g)].map(m=>['STR_CREDIT_CHIP_'+m[1],+m[2],+m[3]]);
assert.deepEqual(found,choices);
const results=[],negative=[];
const must=a=>{const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));return r;};
const no=(a,tag)=>{const n=s.actionCount(),h=digest(s.current()),r=s.append(a);assert(!r.ok,tag);assert.equal(s.actionCount(),n);assert.equal(digest(s.current()),h);negative.push(tag);};
must({type:'advanceMonth',month:31});const sourceIndex=s.actionCount();must({type:'eventItem',event,script:event,assumeOutcome:true});
const reward=selector=>s.itemRewards(selector).find(r=>r.source===event&&r.sourceIndex===sourceIndex);
const fixed=reward(null);assert(fixed&&!fixed.step.randomItem);
const before=digest(s.current());
for(const [id,chipQty,blessQty] of choices){
 const oldChip=stock(id),oldBless=stock(bless),oldApple=stock('STR_APPLE'),r=reward(id);
 assert(r);assert.equal(r.items[id],chipQty);assert.equal(r.items[bless],blessQty);assert.equal(r.items.STR_APPLE,1);assert.equal(r.step.receiptKey,fixed.step.receiptKey);
 no({...r.step,assumeOutcome:false},'missing outcome '+id);
 no({...r.step,sourceIndex:sourceIndex-1},'wrong index '+id);
 no({...r.step,script:'STR_CAPTAIN_RED_EVENTS_1'},'wrong script '+id);
 no({...r.step,source:'STR_RED_WANDERING_MONSTERS'},'wrong event '+id);
 must(r.step);assert.equal(stock(id),oldChip+chipQty);assert.equal(stock(bless),oldBless+blessQty);assert.equal(stock('STR_APPLE'),oldApple+1);
 no(r.step,'duplicate '+id);
 const other=choices.find(x=>x[0]!==id)[0];no({...r.step,randomItem:other},'alternate after combined '+id);
 assert(!reward(other));s.undo();assert.equal(digest(s.current()),before);
 // Fixed-first legacy receipts may collect a separate bundle, but never fixed items again.
 must(fixed.step);const separate=reward(id);assert(separate);assert.equal(separate.step.receiptKey,fixed.step.receiptKey+':randomMulti');
 assert.deepEqual(separate.items,{[id]:chipQty,[bless]:blessQty});must(separate.step);
 assert.equal(stock('STR_APPLE'),oldApple+1);assert.equal(stock(id),oldChip+chipQty);assert.equal(stock(bless),oldBless+blessQty);
 no(separate.step,'duplicate split '+id);no({...separate.step,randomItem:other},'alternate after split '+id);assert(!reward(other));
 s.undo();s.undo();assert.equal(digest(s.current()),before);
 results.push({id,chipQty,blessQty,combined:true,split:true,legacyReceiptKey:fixed.step.receiptKey});
}
const valid=reward(choices[0][0]);
no({...valid.step,randomItem:bless},'blessing quantity is not a selector');
no({...valid.step,randomItem:'STR_CREDIT_CHIP_UNKNOWN'},'unknown selector');
no({...valid.step,receiptKey:fixed.step.receiptKey+':randomMulti'},'unearned split key');
const hist=s.chronologicalHistory(),world=s.current();
for(const [name,change] of [
 ['wrong source hash',d=>d.meta.source.rules.find(x=>x.file==='Piratez_Events.rul').sha256='bad'],
 ['wrong version',d=>d.meta.mod.version='bad'],
 ['missing source catalog item',d=>d.sourceItemIds.delete(choices[0][0])],
 ['wrong co-product count',d=>d.itemSupply.STR_CREDIT_CHIP_M.eventGrants.find(x=>x.event===event).grants[0].count=99],
 ['wrong blessing count',d=>d.itemSupply[bless].eventGrants.find(x=>x.event===event).grants[0].count=99],
 ['wrong pool size',d=>d.itemSupply[bless].eventGrants.find(x=>x.event===event).grants[0].choices=5],
 ['unexpected pool member',d=>d.itemSupply.STR_APPLE.eventGrants.find(x=>x.event===event).grants.push({mode:'randomMulti',count:1,choices:4})]
]){
 const d=structuredClone(data);change(d);
 const a=applyItemReward(d,hist,world,valid.step,structuredClone);assert(!a.ok,name);negative.push(name);
}
must(valid.step);const firstAccepted=s.actionCount();must({type:'advanceMonth',month:32});
const secondIndex=s.actionCount();must({type:'eventItem',event,script:event,assumeOutcome:true});
const second=s.itemRewards(choices[1][0]).find(r=>r.source===event&&r.sourceIndex===secondIndex);
assert(second);assert.notEqual(second.step.receiptKey,valid.step.receiptKey);must(second.step);
assert.equal(stock(bless),baseline.actions===2137?14:NaN);no(second.step,'second occurrence duplicate');
const report={schema:'XPZ_B_SACRIFICE_BUNDLE_PROPOSAL_V1',source:p.source,baseline:start,legacyPrefixIdentical:true,results,negative,repeat:{firstAccepted,secondIndex,firstKey:valid.step.receiptKey,secondKey:second.step.receiptKey,blessings:stock(bless)},end:{actions:s.actionCount(),research:s.current().researched.size,month:s.current().month},productionChanged:false,actualGameCertified:false,remainingFixedProjectionGap:true};
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));