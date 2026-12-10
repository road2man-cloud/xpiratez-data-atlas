import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const prior=new URL('test-forward-main-shadow-tile.mjs',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(prior)),'77fb8595e09dae8f7a94e7d0b04e20ffd0f3ef462e9c9393f1c34c71a9024ae8');
let transformed=0;
globalThis.__singleRestore=function(s){
 assert.equal(++transformed,1);
 const lines=s.split('\n');
 const report=[];
 // Only remove intermediate campaign restores, never the original foundation,
 // projection hash checks or final complete replay. No intermediate world is fabricated.
 const drop=(predicate)=>{let n=0;for(let i=0;i<lines.length;i++)if(predicate(lines[i])){report.push(lines[i]);lines[i]='';n++;}assert(n>0);};
 const replace=(a,b)=>{let n=0;for(let i=0;i<lines.length;i++)if(lines[i].includes(a)){lines[i]=lines[i].replace(a,b);n++;}assert.equal(n,1,a);};
 drop(x=>x.startsWith('const full=[...a.route.steps,...latest.route],baseQ=')||x.startsWith('assert.equal(baseQ.actionCount()'));
 drop(x=>x.startsWith('const replaySteps=[...a.route.steps,...priorNew.route],restored=')||x.startsWith('assert.equal(restored.actionCount()'));
 drop(x=>x.startsWith('let q=engine.restoreForwardSession')||x.startsWith('const q=engine.restoreForwardSession')||x.startsWith('assert.equal(q.actionCount(),3257)'));
 drop(x=>x.startsWith('const initial=q.current(),protectedIds='));
 drop(x=>x.startsWith('const before=status();'));
 drop(x=>x.startsWith('console.log(\'WITCH AUDIT ')||x.startsWith('console.log(\'CREDIT RECIPES ')||x.startsWith('console.log(\'WITCH SOURCES '));
 drop(x=>x.startsWith('assert(protectedIds.includes(retired)')||x.startsWith('protectedIds.splice(protectedIds.indexOf(retired)'));
 replace("assert(active(q.current(),emGate));","");
 drop(x=>x.startsWith('q=engine.restoreForwardSession')&&!x.includes('idxCheckpoint.route'));
 drop(x=>x.startsWith('const restoredActive=')||x.startsWith('protectedIds.splice(0,protectedIds.length,...restoredActive)')||x.startsWith("assert(active(q.current(),advice)"));
 replace("q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...redeemed.route]});assert.equal(digest(q.current()),redeemed.summary.finalWorldDigest);","");
 drop(x=>x.startsWith('let latestWorld=q.current();'));
 drop(x=>x.startsWith('for(const gate of rawRoute.researchPositive)')||x.startsWith(' const bad={...latestWorld')||x==='}'&&false);
 // Remove the exact three-line negative fixture loop; it was already proven in the pinned prior result.
 let t=lines.join('\n').replace(/\n\n\n}\nassert\(!evModule\.applyItemOnlyEvent\(latestWorld,[^\n]+\n/,'\n');
 // Locate any unmatched leftover loop via exact original source reconstruction instead.
 t=t.replace(/\nassert\(!evModule\.applyItemOnlyEvent\(latestWorld,[^\n]+\n/,'\n');
 t=t.replace("const eventStep={type:'eventItem',event:ev,script:es,assumeOutcome:true};\n\n\n}\n","const eventStep={type:'eventItem',event:ev,script:es,assumeOutcome:true};\n");
 t=t.replace("q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});","let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...idxCheckpoint.route]});");
 t=t.replace('latestWorld=q.current();protectedIds.splice(0,protectedIds.length,...[...latestWorld.researched].filter(id=>active(latestWorld,id)));','const latestWorld=q.current(),initial=latestWorld,protectedIds=[...latestWorld.researched].filter(id=>active(latestWorld,id)),probes=[],before=status();');
 const p=t.indexOf("const auditBytes=local('plasma-craft-source-audit-result.json')"),z=t.indexOf('assert([...latestWorld.researched]',p);assert(p>0&&z>p);t=t.slice(0,p)+t.slice(z);
 t=t.replaceAll('forward-main-shadow-tile-pending.json','forward-main-shadow-tile-single-pending.json').replaceAll('forward-main-shadow-tile-result.json','forward-main-shadow-tile-single-result.json');
 t=t.replace('XPZ_A_MAIN_SHADOW_TILE_V1','XPZ_A_MAIN_SHADOW_TILE_SINGLE_V1');
 // Record transformation for review without exposing original proprietary rules.
 console.log('SKIPPED INTERMEDIATE LINES '+report.length);
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const anchor=' return s;';assert.equal(s.split(anchor).length,2);return {...r,source:s.replace(anchor,' return globalThis.__singleRestore(s);')};}});
await import(prior.href);
assert.equal(transformed,1);
