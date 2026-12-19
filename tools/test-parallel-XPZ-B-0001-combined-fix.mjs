// followup-69: combined four-module proposal on pinned A; synthetic multi-quest state.
import {applyCombinedProposal} from './XPZ-B-0001-combined-fix-proposal.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const A='20e2eef844bfe93fde567cc867d083821c22bccd';
const root=process.cwd(),git=(...args)=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),...args],{maxBuffer:100*1024*1024});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={},get=p=>{const b=git('show',A+':'+p);const h=git('rev-parse',A+':'+p).toString().trim();assert.equal(blob(b),h,p);pins[p]=h;return b;};
const priorPins={'XPZ-B-0001-a-residence-fix-result.json':'ba26857ec1ab6075d84ff2c33db8be4f68e4f0ec05cddf754abb3996cfb7567d','XPZ-B-0001-a-jacklazy-fix-result.json':'3d7aab9042751d49082e612cd107886e27ef066663eeea5fc33d44ee78d38f59','XPZ-B-0001-gdx-doctor-duel-continuation-result.json':'0f2113730759a32c92b8d466528d50a74a16337f09a9483d0e069c29b321ee3d'};
for(const [f,h] of Object.entries(priorPins))assert.equal(sha(fs.readFileSync(f)),h,f);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xpz-b-a-residence-combined-'));
const files=['package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js'];
try{
 const zip=path.join(temp,'a.zip');
 git('archive','--format=zip','--output='+zip,A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern');
 execFileSync('tar.exe',['-xf',zip,'-C',temp]);fs.unlinkSync(zip);
 const listed=git('ls-tree','-r',A,'package.json','public/db-runtime.js','public/data/soldiers-modern-index.json','public/data/soldier-source-catalog.json','public/research-v2/forward','public/soldiers/modern').toString().trim().split('\n');
 for(const line of listed){const m=line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);assert(m,line);const p=path.join(temp,m[2]);let b=fs.readFileSync(p);if(blob(b)!==m[1]){b=get(m[2]);fs.writeFileSync(p,b);}assert.equal(blob(b),m[1],m[2]);pins[m[2]]=m[1];}
 const visited=new Set();
 function deps(p){if(visited.has(p))return;visited.add(p);const dst=path.join(temp,p);if(!fs.existsSync(dst)){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,get(p));}const t=fs.readFileSync(dst,'utf8');for(const m of t.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){const q=path.posix.normalize(path.posix.join(path.posix.dirname(p),m[1].split('?')[0]));if(/\.(?:m?js)$/.test(q))deps(q);}}
 for(const p of ['public/research-v2/forward/forward-core.js','public/soldiers/modern/specimen-supply.js','public/db-runtime.js'])deps(p);
 const patchChanges=applyCombinedProposal(temp,git('cat-file','blob','ddb120b0c7def5a639116e9c085799013ae7a819'),git('cat-file','blob','09d50354f298399314a1948975908f3ba3ba3820'));
 const imp=p=>import(pathToFileURL(path.join(temp,p)).href);
 const {prepareForwardData,newForwardSession}=await imp('public/research-v2/forward/forward-core.js');
 const {mapSpecimenRoutes,mapSpecimenClaimKey,boundedMapSpecimenClaimKey,sameMapSpecimenSource}=await imp('public/soldiers/modern/specimen-supply.js');
 const {itemOnlyEventScript}=await imp('public/soldiers/modern/item-only-event.js');
 const {loadRuntime}=await imp('public/db-runtime.js');
 const catalog=JSON.parse(fs.readFileSync(path.join(temp,files[3])));
 const dataFetch=[],missing=[];
 globalThis.fetch=async u=>{const p=String(u).split('?')[0];if(p.endsWith('.gz'))return new Response(null,{status:404});if(!/^public\/[a-zA-Z0-9_./-]+$/.test(p)||p.includes('..'))throw Error('unexpected runtime fetch '+p);try{let b=fs.existsSync(path.join(temp,p))?fs.readFileSync(path.join(temp,p)):get(p);dataFetch.push(p);return new Response(b);}catch(e){missing.push(p);return new Response(null,{status:404});}};
 const data=prepareForwardData(await loadRuntime(files[2]),catalog);
 const tests=[],test=(id,expected,actual,pass)=>tests.push({id,expected,actual,pass:!!pass});
 const prison='STR_GDX_005',book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD',doctor='STR_DOCTOR_X',disk='STR_DATA_DISK_B',red='STR_RED_WANDERING_MONSTERS',jack='STR_JACKLAZY_RESEARCH',bless='STR_MUTANT_BLESSINGS',complaint='STR_MUTANT_COMPLAINT';
 const gates=['STR_GDX_004','STR_GDX_104','STR_GDX_010','STR_CAPTAIN_RED','STR_CAPTAIN_JACKLAZY'];
 const mk=(month=34,research=gates)=>{const s=newForwardSession(data),w=s.current();w.month=month;w.difficulty=1;w.funds=1000;for(const g of research)w.researched.add(g);return s;};
 const snap=s=>JSON.stringify({actions:s.actionCount(),world:s.current()},(k,v)=>v instanceof Set?[...v].sort():v instanceof Map?[...v]:v);
 const summary=s=>({actions:s.actionCount(),month:s.current().month,items:{...s.current().items},claims:[...(s.current().boundedMapClaims||[])].sort(),events:{...s.current().generatedEvents},research:[...s.current().researched].sort(),funds:s.current().funds,functions:[...s.current().baseFunctions]});
 const record=(id,s,a,expected,pred)=>{const before=snap(s),r=s.append(a),after=summary(s),actual={ok:r.ok,reason:r.reason??null,after,unchanged:snap(s)===before};test(id,expected,actual,pred(actual));return r;};
 const denied=x=>!x.ok&&x.unchanged;
 const claim=(e,extra={})=>({type:'externalInputs',assumption:true,reason:'conditional indexed map recovery',items:{[e.item]:1},functions:[],funds:0,mapLootEvidence:e,...extra});
 const route=(item,month,select=()=>true)=>{const r=mapSpecimenRoutes(data,item,1,month).find(select);assert(r,item+' at '+month);return r.evidence;};
 const pe=route(prison,34),be=route(book,34),de=route(doctor,34,r=>r.evidence.placement==='deploymentLiveCapture'&&r.evidence.deployment==='STR_LOC_GDX_DUEL');
 const pe36=route(prison,36),be36=route(book,36),de36=route(doctor,36,r=>r.evidence.placement==='deploymentLiveCapture'&&r.evidence.deployment==='STR_LOC_GDX_DUEL');
 for(const [id,e,f] of [['prison',pe,pe36],['residence',be,be36],['duel',de,de36]])test(id+'_bounded_key','stable across months',{key:boundedMapSpecimenClaimKey(e),later:boundedMapSpecimenClaimKey(f)},!!boundedMapSpecimenClaimKey(e)&&boundedMapSpecimenClaimKey(e)===boundedMapSpecimenClaimKey(f));
 const s=mk(),start=snap(s);
 for(const [id,e] of [['prison',pe],['book',be],['doctor',de]])record(id+'_first_claim',s,claim(e),'credit exactly one',x=>x.ok&&x.after.items[e.item]===1);
 test('three_independent_claims','three keys',summary(s).claims,summary(s).claims.length===3);
 const afterClaims=snap(s);
 const redStep=i=>({type:'eventItem',event:red,script:'STR_CAPTAIN_RED_EVENTS_'+i,assumeOutcome:true}),jackStep=i=>({type:'eventItem',event:jack,script:'STR_CAPTAIN_JACKLAZY_EVENTS_'+i,assumeOutcome:true});
 for(let i=1;i<=3;i++)for(const [name,event,step,odds,weight,total] of [['red',red,redStep(i),15,100,800],['jack',jack,jackStep(i),20,70,1490]]){const r=itemOnlyEventScript(data,event,step.script);test(name+'_route_'+i,'correct weighted route',r,!!r&&r.executionOdds===odds&&r.monthWeights[0].weight===weight&&r.monthWeights[0].totalWeight===total);}
 record('red_occurrence_after_maps',s,redStep(1),'event count 1; no inventory yet',x=>x.ok&&x.after.events[red]===1&&!x.after.items[bless]&&!x.after.items[complaint]&&x.after.claims.length===3);
 record('jack_occurrence_after_red',s,jackStep(3),'event count 1; no disk',x=>x.ok&&x.after.events[jack]===1&&!x.after.items[disk]&&x.after.claims.length===3);
 const redReceipt=s.itemRewards().find(x=>x.source===red),jackReceipt=s.itemRewards().find(x=>x.source===jack);assert(redReceipt&&jackReceipt);
 record('jack_receipt_out_of_order',s,jackReceipt.step,'disk only',x=>x.ok&&x.after.items[disk]===1&&!x.after.items[bless]&&x.after.claims.length===3);
 record('red_receipt_after_jack',s,redReceipt.step,'both co-products exactly once',x=>x.ok&&x.after.items[bless]===5&&x.after.items[complaint]===3&&x.after.items[disk]===1&&x.after.claims.length===3);
 record('red_duplicate_receipt',s,redReceipt.step,'reject unchanged',denied);record('jack_duplicate_receipt',s,jackReceipt.step,'reject unchanged',denied);
 const mission={type:'missionResearch',deployment:'STR_LOC_GDX_HOUSE',script:'gdxResidenceMission',research:'STR_LOC_GDX_HOUSE_DONE',assumeOutcome:true};
 const beforeMission=snap(s);record('residence_mission_after_events',s,mission,'sword x1, book preserved, all claim keys preserved',x=>x.ok&&x.after.items[sword]===1&&x.after.items[book]===1&&x.after.claims.length===3&&x.after.research.includes(mission.research));
 record('residence_duplicate',s,mission,'reject unchanged',denied);s.undo();test('undo_mission_preserves_all_claims','exact prior state',summary(s),snap(s)===beforeMission);
 record('advance_month_preserves_claims',s,{type:'advanceMonth',month:36,assumeContinuity:true},'month 36 and all three keys',x=>x.ok&&x.after.month===36&&x.after.claims.length===3);
 for(const [id,e] of [['prison',pe36],['book',be36],['doctor',de36]])record(id+'_cross_month_duplicate',s,claim(e),'reject unchanged',denied);
 const deco={...de36,terrain:'diagnostic',block:'diagnostic'};test('duel_decorated_identity','same validated source and bounded key',{same:sameMapSpecimenSource(de36,deco),key:mapSpecimenClaimKey(deco)},sameMapSpecimenSource(de36,deco)&&mapSpecimenClaimKey(deco)===mapSpecimenClaimKey(de36));record('duel_decorated_duplicate',s,claim(deco),'reject unchanged',denied);
 record('prison_false_bounded_flag',mk(),claim({...pe,oncePerCampaign:true}),'reject unchanged',denied);
 for(const [id,e] of [['prison',pe],['book',be],['doctor',de]]){record(id+'_mixed_funds',mk(),claim(e,{funds:1}),'reject unchanged',denied);record(id+'_mixed_function',mk(),claim(e,{functions:['WORKS']}),'reject unchanged',denied);record(id+'_no_gate',mk(34,[]),claim(e),'reject unchanged',denied);}
 record('map_facility_bypass',mk(),claim(pe,{facilityEvidence:{}}),'reject unchanged',denied);
 record('prison_after_completed',(()=>{const w=mk();w.current().researched.add('STR_LOC_GDX_PRISON_DONE');return w;})(),claim(pe),'reject unchanged',denied);
 record('jack_missing_gate',mk(34,[]),jackStep(1),'reject unchanged',denied);record('red_missing_gate',mk(34,[]),redStep(2),'reject unchanged',denied);
 const z=mk();record('red_repeat_first',z,redStep(1),'first occurrence',x=>x.ok);const rz=z.itemRewards().find(x=>x.source===red);assert(rz);assert(z.append(rz.step).ok);assert(z.append({type:'advanceMonth',month:35,assumeContinuity:true}).ok);record('red_repeat_second',z,redStep(2),'second distinct occurrence',x=>x.ok&&x.after.events[red]===2);const rz2=z.itemRewards().find(x=>x.source===red);assert(rz2);record('red_repeat_receipt',z,rz2.step,'two independent co-product payouts',x=>x.ok&&x.after.items[bless]===10&&x.after.items[complaint]===6&&rz.step.receiptKey!==rz2.step.receiptKey);
 while(s.actionCount()>3)s.undo();test('undo_events_and_month_preserve_map_state','exact after map claims',summary(s),snap(s)===afterClaims);
 while(s.actionCount())s.undo();test('undo_all','exact foundation fixture',summary(s),snap(s)===start);
 record('prison_reclaim_after_undo',s,claim(pe),'accepted once',x=>x.ok&&x.after.items[prison]===1);
 const result={schema:'XPZ_B_COMBINED_PROPOSAL_REGRESSION_V1',A,pins,patchChanges,priorPins,dataFetch,missing,scope:'four actual A modules composed with exact pinned B changes; synthetic simultaneous research gates; conditional replay only; no complete route or game certification',tests,pass:tests.filter(t=>t.pass).length,fail:tests.filter(t=>!t.pass).length,productionChanged:false,actualGameCertified:false};assert(process.argv[2]);fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({A,pass:result.pass,fail:result.fail,failed:tests.filter(t=>!t.pass),patchChanges,missing,pins:Object.keys(pins).length}));if(result.fail)process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true});}
