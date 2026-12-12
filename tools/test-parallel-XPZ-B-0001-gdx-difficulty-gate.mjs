// Focused alternative acquisition test before the beginner-only cloak event.
// Retain existing candidate; never override score/difficulty or invent items.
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
const t=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(t.slice(t.indexOf(marker)+marker.length).trim().replace(/;$/,''))[p.source.id];
const actions=[...row.actions.slice(0,188),...early.newActions,...pers.suffix,...school.suffix,...p.rejoinedActions];
const at=actions.findIndex(a=>a.type==='eventResearch'&&a.research==='STR_CLOAKING_DEVICE'&&a.event==='STR_ENJOYING_THE_DREAM');assert.equal(at,543);
const refs=actions.map((a,i)=>({a,i})).filter(({a})=>a.type==='collectItemReward'&&a.sourceIndex===at);assert.equal(refs.length,0);
const s=newForwardSession(data,{contextual:true});
for(const [i,a] of actions.slice(0,at).entries()){const r=s.append(a);assert(r.ok,JSON.stringify({i,a,reason:r.reason}));}
const has=id=>s.current().researched.has(id),stock=id=>s.current().items[id]??0;
const rule=id=>data.researchRules[id],log=[];
const targets=['STR_SHADOWS','STR_CAPTAINS_RANK_03','STR_CAPTAINS_RANK_04','STR_NEWSPAPER','STR_ANY_BASIC_TROPHY_UNLOCKED','STR_TROPHY_GAMBLER_PREQ','STR_TROPHY_GAMBLER','STR_TROPHY_TARGET_50_MUTANT_ALLIANCE','STR_TROPHY_TARGET_150_JACK','STR_TROPHY_TARGET_200_JACK','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE','STR_CLOAKING_DEVICE'];
const snap=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,pending:s.current().pendingFree?.source??null,functions:[...s.current().baseFunctions],targets:targets.map(id=>({id,done:has(id),stock:stock(id),missing:(rule(id)?.dependencies||[]).filter(x=>!has(x))})),trophyMaterials:Object.fromEntries(Object.keys(data.itemSupply.STR_TROPHY_GAMBLER.manufacture[0].requiredItems).map(k=>[k,stock(k)]))});
const start=snap();
function step(a){const r=s.append(a);log.push({index:s.actionCount(),step:a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[]});return r.ok;}
const research=id=>has(id)||step({type:'research',id});
const event=id=>has(id)||step({type:'eventResearch',research:id,event:id,script:id,assumeOutcome:true});
if(!has('STR_ANY_BASIC_TROPHY_UNLOCKED')){
 for(const id of ['STR_TROPHY_GAMBLER','STR_TROPHY_TARGET_50_MUTANT_ALLIANCE','STR_TROPHY_TARGET_150_JACK','STR_TROPHY_TARGET_200_JACK','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE']){
  if(stock(id)>0&&research(id)&&has('STR_ANY_BASIC_TROPHY_UNLOCKED'))break;
 }
 if(!has('STR_ANY_BASIC_TROPHY_UNLOCKED')){
  const r=data.itemSupply.STR_TROPHY_GAMBLER.manufacture[0];
  if((r.requires||[]).every(has)&&Object.entries(r.requiredItems).every(([k,v])=>stock(k)>=v)&&(r.requiresBaseFunc||[]).every(k=>s.current().baseFunctions.has(k))){
   if(step({type:'manufacture',item:'STR_TROPHY_GAMBLER',recipe:r.id,count:1}))research('STR_TROPHY_GAMBLER');
  }
 }
}
event('STR_CAPTAINS_RANK_03');
if(!has('STR_NEWSPAPER')){
 const map=row.actions[1636];assert.equal(map.mapLootEvidence.item,'STR_NEWSPAPER');assert.equal(map.mapLootEvidence.month,s.current().month);
 if(step(map)){
  if(research('STR_NEWSPAPER')){
   if(s.current().pendingFree?.source==='STR_NEWSPAPER'){
    const offered=s.current().pendingFree.choices||[];
    const originalFinal=new Set(row.extensionReplay.incrementalCheckpoint.state.researched);
    const choice=offered.find(id=>originalFinal.has(id));
    if(choice)step({type:'freeResearch',source:'STR_NEWSPAPER',research:choice,assumeOutcome:true});
   }
  }
 }
}
if(!s.current().pendingFree){event('STR_CAPTAINS_RANK_04');research('STR_CLOAKING_DEVICE');}
const end=snap();
const result={schema:'XPZ_B_GDX_DIFFICULTY_GATE_V1',source:p.source,at,originalEvent:actions[at],directReceiptRefs:refs.length,start,end,log,alternativeCloakAcquired:has('STR_CLOAKING_DEVICE'),newActions:s.history().slice(at).map(x=>x.step),actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
