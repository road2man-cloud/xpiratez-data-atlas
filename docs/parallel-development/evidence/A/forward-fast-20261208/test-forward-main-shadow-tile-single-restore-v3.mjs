import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as vm from 'node:vm';
const sha=b=>createHash('sha256').update(b).digest('hex');
const target=new URL('test-forward-main-shadow-tile-single-restore-v2.mjs',import.meta.url);
assert.equal(sha(readFileSync(target)),'156eab8ce15edd9899f20a744ea04281733e6fb092fbdda2fb3977494a780fde');
const preflight=JSON.parse(readFileSync(new URL('shadow-single-restore-v2-preflight-result.json',import.meta.url)));
const run=process.argv.includes('--run'),inspect=process.argv.includes('--inspect');
assert(run||inspect||process.argv.includes('--preflight'));
if(run)for(const n of ['forward-main-shadow-tile-single-v3-pending.json','forward-main-shadow-tile-single-v3-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
if(!process.argv.includes('--run'))process.argv.push('--run');
let transformed=0;
globalThis.__xpzSingleV3=function(t){
 assert.equal(++transformed,1);assert.equal(sha(Buffer.from(t)),preflight.generatedSha);
 const lines=t.split('\n'),init=lines.findIndex(x=>x.startsWith('let q=engine.restoreForwardSession')&&x.includes('idxCheckpoint.route'));assert(init>0);
 if(inspect){console.log(lines.slice(510,660).map((l,i)=>(511+i)+': '+l.slice(0,350)).join('\n'));process.exit(0);}
 const before=lines.slice(0,init);
 const remove=before.flatMap((x,i)=>x.startsWith('protectedIds.splice(0,protectedIds.length,...[...latestWorld.researched]')||x==="assert(active(latestWorld,'STR_ANG_010'));"?[i]:[]);
 assert.equal(remove.length,2,JSON.stringify(remove));for(const i of remove)lines[i]='// Obsolete prior-state check; final anchor checked after initialization.';
 let out=lines.join('\n');
 const marker='const latestWorld=q.current(),initial=latestWorld,protectedIds=[...latestWorld.researched].filter(id=>active(latestWorld,id)),probes=[],before=status();';
 assert.equal(out.split(marker).length,2);out=out.replace(marker,marker+"\nassert(active(latestWorld,'STR_ANG_010'));");
 out=out.replaceAll('forward-main-shadow-tile-single-v2-pending.json','forward-main-shadow-tile-single-v3-pending.json').replaceAll('forward-main-shadow-tile-single-v2-result.json','forward-main-shadow-tile-single-v3-result.json').replace('XPZ_A_MAIN_SHADOW_TILE_SINGLE_V2','XPZ_A_MAIN_SHADOW_TILE_SINGLE_V3');
 const finalLines=out.split('\n'),init2=finalLines.findIndex(x=>x.startsWith('let q=engine.restoreForwardSession')&&x.includes('idxCheckpoint.route'));
 const refs=finalLines.slice(0,init2).flatMap((source,i)=>/\b(q|latestWorld|protectedIds|initial|probes)\b/.test(source)?[{line:i+1,source}]:[]);
 console.log('EARLY REFS '+JSON.stringify(refs.map(x=>({line:x.line,source:x.source.slice(0,220)}))));
 // The only remaining state references must be inside deferred function definitions.
 assert(refs.every(x=>x.source.startsWith('function ')||/^const \w+=\s*[^=]*=>/.test(x.source)||x.source.startsWith('//')),JSON.stringify(refs));
 if(!run){assert(typeof vm.SourceTextModule==='function');new vm.SourceTextModule(out);const result={schema:'XPZ_A_SHADOW_SINGLE_RESTORE_V3_PREFLIGHT',generatedSha:sha(Buffer.from(out)),removedLines:remove.map(i=>i+1),deferredReferences:refs.map(x=>x.line),compilePassed:true,campaignExecuted:false};writeFileSync(new URL('shadow-single-restore-v3-preflight-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));process.exit(0);}
 return out;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==target.href)return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__xpzSingleV3(t);\n')};}});
await import(target.href);assert.equal(transformed,1);
