import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as vm from 'node:vm';
const sha=b=>createHash('sha256').update(b).digest('hex');
const target=new URL('test-forward-main-six-goals-a40-supply-v3.mjs',import.meta.url);
const run=process.argv.includes('--run');
const preflight=process.argv.includes('--preflight');
assert(run!==preflight,'Specify --run or --preflight');
const report=new URL('a40-supply-v6-fixed-preflight.json',import.meta.url);
for(const f of ['forward-main-six-goals-a40-supply-v6-result.json','forward-main-six-goals-a40-supply-v6-pending.json'])assert(!existsSync(new URL(f,import.meta.url)),f);
globalThis.__a40V6=function(t){
 const lines=t.split('\n');
 const calls=lines.flatMap((source,i)=>source.includes('restoreForwardSession(')?[{line:i+1,source:source.slice(0,450)}]:[]);
 const init=lines.findIndex(x=>x.startsWith('q=engine.restoreForwardSession(pSpawn,collapseBranch.route)'));
 assert(init>=0,'Final collapse restore not found');
 const prior=lines.slice(0,init);
 const early=prior.flatMap((source,i)=>/\bq\.(current|actionCount|append|exportRoute)\(/.test(source)?[{line:i+1,source:source.slice(0,500)}]:[]);
 let out=t.replaceAll('a40-supply-v3','a40-supply-v6').replaceAll('A40_SUPPLY_V3','A40_SUPPLY_V6').replaceAll('a40SupplyV3','a40SupplyV6');
 const edit=(a,b)=>{assert.equal(out.split(a).length,2,a);out=out.replace(a,b);};
 edit('const latestWorld=q.current(),initial=latestWorld,protectedIds=[...latestWorld.researched].filter(id=>active(latestWorld,id)),probes=[],before=status();','let latestWorld,initial,protectedIds,before;const probes=[];');
 edit("assert(active(latestWorld,'STR_ANG_010'));",'');
 edit("console.log('TILE BEFORE '+JSON.stringify(state()));",'');
 edit("console.log('CHAIN BEFORE '+JSON.stringify(frontier.map(id=>({id,active:active(q.current(),id),stock:stock(id),missing:missing(id)}))));",'');
 edit("assert(active(q.current(),pd)&&active(q.current(),battery)&&active(q.current(),citypass));",'');
 edit("assert(active(q.current(),'STR_TEC_006')&&active(q.current(),'STR_SMUGGLER_NEGOTIATOR')&&active(q.current(),comm));",'');
 const initLine=lines[init];edit(initLine,initLine+"\nlatestWorld=q.current();initial=latestWorld;protectedIds=[...latestWorld.researched].filter(id=>active(latestWorld,id));before=status();assert(active(latestWorld,'STR_ANG_010'));assert(active(latestWorld,pd)&&active(latestWorld,battery)&&active(latestWorld,citypass));assert(active(latestWorld,'STR_TEC_006')&&active(latestWorld,'STR_SMUGGLER_NEGOTIATOR')&&active(latestWorld,comm));");
 const tailStart=out.indexOf("if(!active(q.current(),witch)){",out.indexOf("console.log('TILE AFTER "));
 const tailEnd=out.indexOf("const final=q.current(),route=",tailStart);assert(tailStart>0&&tailEnd>tailStart);
 out=out.slice(0,tailStart)+out.slice(tailEnd);
 // Report only the proof actually performed here, not inherited fixture flags.
 edit('validation:{positiveFixture:true,negativeGate:true,forgedSpawnRejected:true,quantityBound:true,duplicateReceiptKey:true,fundsRejected:true}','validation:{collapseDigestVerified:true,priorProofsPinned:true}');
 edit('priorSha:sha(prevGnomeBytes),scope:digest({prior:prevGnome.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(collapseBytes),scope:digest({prior:collapseReport.scope,projection:scope(pSpawn),freshProof})'.replace('sha(collapseBytes)','freshProof.a40SupplyV6.priorSha').replace('collapseReport.scope','prevGnome.scope'));
 const a40Start=out.indexOf('const initial=q.current(),keep=');const a40End=out.indexOf("console.log('A40 V3 ",a40Start);assert(a40Start>0&&a40End>a40Start);out=out.slice(0,a40Start)+out.slice(a40Start,a40End).replace(/\binitial\b/g,'a40Initial').replace(/\bbefore\b/g,'a40Before').replace('logs,a40Before,after:','logs,before:a40Before,after:')+out.slice(a40End);
 // Instrument real restoration boundaries without replacing proof or state.
 let n=0;
 out=out.replace(/^(.*(?:fast|engine)\.restoreForwardSession\(.*)$/gm,(line)=>{
   if(line.trimStart().startsWith('//'))return line;
   const tag='A40 V6 RESTORE '+(++n);
   return 'console.log('+JSON.stringify(tag+' START')+',Date.now());\n'+line+'\nconsole.log('+JSON.stringify(tag+' END')+',Date.now());';
 });
 assert(n>0);
 if(preflight){
  assert(typeof vm.SourceTextModule==='function');
  new vm.SourceTextModule(out);
  const result={schema:'XPZ_A40_V4_PREFLIGHT',inputSha:sha(readFileSync(target)),generatedSha:sha(Buffer.from(out)),restoreCalls:calls,earlyReferences:early,collapseLine:init+1,instrumented:n,compiled:true,campaignExecuted:false};
  writeFileSync(report,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(result));process.exit(0);
 }
 return out;
};
registerHooks({load(url,ctx,next){
 const r=next(url,ctx);if(url!==target.href)return r;
 let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');
 const anchor='await import(prior.href);';assert.equal(s.split(anchor).length,2);
 return {...r,source:s.replace(anchor,'const a40orig=globalThis.__reviveTransform;globalThis.__reviveTransform=t=>globalThis.__a40V6(a40orig(t));'+anchor)};
}});
await import(target.href);
