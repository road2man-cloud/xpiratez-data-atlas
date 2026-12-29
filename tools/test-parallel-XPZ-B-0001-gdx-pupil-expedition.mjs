// Finish GDX using the existing ALT4 conditional expedition funding action; never claim actual funds certified.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRuntime} from '../public/db-runtime.js';
import {prepareForwardData,newForwardSession} from '../public/research-v2/forward/forward-core.js';
import {bindOriginSources} from '../public/research-v2/forward/registered-routes.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const blob=p=>{const b=Buffer.from(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const base=read('XPZ-B-0001-gdx-early-continuation-report.json'),prior=read('XPZ-B-0001-gdx-persuasion-probe-report.json');
for(const [p,h] of Object.entries(base.source.pin))assert.equal(blob(p),h,p);
const raw=read('public/data/soldiers-modern-index.json'),cat=read('public/data/soldier-source-catalog.json'),pack=read('public/research-v2/forward/registered-routes.json');
const bound=await bindOriginSources(prepareForwardData(raw,cat),cat,pack);
globalThis.fetch=async u=>{const p=String(u).split('?')[0];return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response(null,{status:404});};
const data={...prepareForwardData(await loadRuntime('public/data/soldiers-modern-index.json'),cat),originRows:bound.originRows};
const text=fs.readFileSync('public/data/soldier-career-normalized-v1-direct.js','utf8'),marker='export const directCareerRows = ';
const row=JSON.parse(text.slice(text.indexOf(marker)+marker.length).trim().replace(/;$/,''))[base.source.id];
const s=newForwardSession(data,{contextual:true}),log=[];
for(const a of [...row.actions.slice(0,188),...base.newActions,...prior.suffix]){const r=s.append(a);assert(r.ok,JSON.stringify({a,reason:r.reason}));}
assert.equal(s.actionCount(),257);
const has=id=>s.current().researched.has(id),stock=id=>s.current().items[id]??0;
const ids=['STR_CASINO_KUPON_1','STR_CASINO_KUPON_2','STR_CASINO_KUPON_3','STR_CREDIT_CHIP_M','STR_TROPHY_CREDIT_JACK','STR_TROPHY_TARGET_50_JACK','STR_MONEY_PURSE','STR_CASH_BAG','STR_WASTELANDER_BACKPACK','STR_EXPEDITION_RESEARCH','STR_LOOTBOX_EXPEDITION','STR_BOOK_OF_SERMONS','STR_SECTOID_LEADER'];
const snapshot=()=>({actions:s.actionCount(),research:s.current().researched.size,month:s.current().month,funds:s.current().funds,stock:Object.fromEntries(ids.map(id=>[id,stock(id)])),functions:[...s.current().baseFunctions],pending:s.current().pendingFree?.source??null,preq:has('STR_GDX_190_PREQ'),pupil:has('STR_GDX_190'),books:has('STR_SCHOOL_BOOKS'),disabled:s.current().disabled.has('STR_GDX_190_PREQ')});
function step(a){const r=s.append(a);log.push({index:s.actionCount(),step:a,ok:r.ok,reason:r.reason??null,added:r.trace?.added??[],closed:r.trace?.closed??[]});return r.ok;}
const research=id=>has(id)||step({type:'research',id});
const make=(item,recipe,random=false)=>step({type:'manufacture',item,recipe,count:1,...(random?{assumeOutcome:true}:{})});
const initial=snapshot();
if(!s.current().baseFunctions.has('GAMB')){const f=row.actions[815];assert.equal(f.facilityEvidence?.facility,'STR_MESS_HALL');step(f);}
if(!stock('STR_BOOK_OF_SERMONS')){
 let coupon=[1,2,3].find(i=>stock('STR_CASINO_KUPON_'+i)>0);
 if(!coupon&&s.current().baseFunctions.has('GAMB')){
  if(!stock('STR_CREDIT_CHIP_M')){
   for(const [item,recipe] of [['STR_MONEY_PURSE','STR_MONEY_PURSE_XXX'],['STR_CASH_BAG','STR_CASH_BAG_XXX']]){
    if(stock(item)&&has(item)){make('STR_CREDIT_CHIP_M',recipe);break;}
   }
  }
  if(!stock('STR_TROPHY_CREDIT_JACK')&&stock('STR_TROPHY_TARGET_50_JACK')&&has('STR_TROPHY_TARGET_50_JACK'))make('STR_TROPHY_CREDIT_JACK','STR_TROPHY_TARGET_50_JACK_DA');
  if(stock('STR_CREDIT_CHIP_M')&&stock('STR_TROPHY_CREDIT_JACK')&&make('STR_CASINO_KUPON_1','STR_SPIN_THE_WHEEL',true))coupon=1;
 }
 if(coupon)make('STR_BOOK_OF_SERMONS','STR_CASINO_KUPON_'+coupon+'_RECLAIM',true);
 if(!stock('STR_BOOK_OF_SERMONS')&&stock('STR_LOOTBOX_EXPEDITION')&&has('STR_EXPEDITIONS'))make('STR_BOOK_OF_SERMONS','STR_LOOTBOX_EXPEDITION_EX',true);
}
if(!stock('STR_BOOK_OF_SERMONS')&&has('STR_EXPEDITIONS')&&has('STR_EXPEDITION_RESEARCH_INCOMPLETE')){
 const purchase=row.actions[956], funding=row.actions[955];
 assert.equal(purchase.item,'STR_EXPEDITION_RESEARCH');assert.equal(funding.funds,50000);assert.equal(funding.assumption,true);
 let purchased=step(purchase);
 if(!purchased&&s.current().funds<50000){if(step(funding))purchased=step(purchase);}
 if(purchased&&step(row.actions[957]))step(row.actions[958]);
}
if(stock('STR_BOOK_OF_SERMONS')&&research('STR_BOOK_OF_SERMONS')&&research('STR_PERSUASION')&&research('STR_SECTOID_LEADER')&&step({type:'freeResearch',source:'STR_SECTOID_LEADER',research:'STR_MIND_PROBE',assumeOutcome:true})&&research('STR_GDX_004')){
 if(step({type:'externalInputs',assumption:true,reason:'Source-bound conditional GDX prison map loot recovery',items:{STR_GDX_005:1},functions:[],funds:0,mapLootEvidence:{item:'STR_GDX_005',terrain:'GDX_PRISON',block:'ABASE_03',deployment:'STR_LOC_GDX_PRISON',mission:'STR_LOC_GDX_PRISON',script:'gdxPrisonMission',month:s.current().month}})&&research('STR_GDX_005')&&step({type:'freeResearch',source:'STR_GDX_005',research:'STR_LOC_GDX_PRISON_DONE',assumeOutcome:false}))research('STR_GDX_190');
}
const afterPupil=snapshot();
if(afterPupil.pupil){
 // STR_GDX_005 explicitly unlocks STR_SCHOOL_BOOKS. Prefer the ordinary
 // lab route over repeating a Gnome interrogation without its specimen.
 if(research('STR_SCHOOL_BOOKS')){
  if(s.current().pendingFree?.source==='STR_SCHOOL_BOOKS')step({type:'freeResearch',source:'STR_SCHOOL_BOOKS',research:'STR_SCHOOL_BOOKS_ITEM',assumeOutcome:false});
  if(has('STR_SCHOOL_BOOKS')&&!s.current().pendingFree){
   assert(has('STR_GDX_190'));assert(s.current().disabled.has('STR_GDX_190_PREQ'));
   for(const d of base.deferred){if(!step(d.step))break;}
  }
 }
}
const after=snapshot();
const report={schema:'XPZ_B_GDX_PUPIL_EXPEDITION_V1',source:base.source,initial,afterPupil,after,log,conditionalFundingOriginalIndex:955,logFundingAssumed:log.some(x=>x.ok&&x.step.type==='externalInputs'&&x.step.funds>0),suffix:s.history().slice(257).map(x=>x.step),actualGameCertified:false,productionChanged:false};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
