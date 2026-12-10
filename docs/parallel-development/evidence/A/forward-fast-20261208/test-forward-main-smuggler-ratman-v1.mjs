import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-smuggler-upstream-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'bf59d97a457ecc15c089fcb6199ec4a5969379458a1e8a54b4bb8cf309596b46');
assert.equal(sha(readFileSync(new URL('forward-main-smuggler-upstream-v1-result.json',import.meta.url))),'e1b7239ebc26a83f5cc2605f3047941d3d064443f8b77df6de3ae3f95f59fb28');
for(const n of ['forward-main-smuggler-ratman-v1-pending.json','forward-main-smuggler-ratman-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__ratmanTransform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevChain.route]});",String.raw`
const prevUpBytes=local('forward-main-smuggler-upstream-v1-result.json'),prevUp=JSON.parse(prevUpBytes);
assert.equal(sha(prevUpBytes),'e1b7239ebc26a83f5cc2605f3047941d3d064443f8b77df6de3ae3f95f59fb28');assert(prevUp.independentReplay);
assert.deepEqual(upstreamProof,prevUp.freshProof.upstream);
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevUp.route]});
`);
 edit("assert.equal(q.actionCount(),3299);assert.equal(q.current().researched.size,2330);assert.equal(digest(q.current()),idxCheckpoint.summary.finalWorldDigest);","assert.equal(q.actionCount(),3302);assert.equal(q.current().researched.size,2332);assert.equal(digest(q.current()),prevUp.summary.finalWorldDigest);");
 const start=t.indexOf('const recipeEligible=r=>',t.indexOf('freshProof.upstream=upstreamProof;')),end=t.indexOf("if(active(q.current(),pd)&&active(q.current(),procurement))plan('STR_TEC_052');",start);
 assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
assert(active(q.current(),pd)&&active(q.current(),battery)&&active(q.current(),citypass));
const leader='STR_BANDIT_RATMAN_LEADER',ratEvent='STR_TROUBLESEEKING_ENEMY',ratScript='STR_CAPTAIN_JACKDUMB_EVENTS_1';
const re=topBlocks(eventLines,'name',ratEvent)[0],rs=topBlocks(eventLines,'type',ratScript)[0];
const pool=re.lines.find(x=>x.includes('randomItemList:')).split('[')[1].split(']')[0].split(',').map(x=>x.trim());
assert.equal(pool.filter(x=>x===leader).length,1);assert(rs.lines.includes('        '+ratEvent+': 50')&&rs.lines.includes('    executionOdds: 20')&&rs.lines.includes('       STR_CAPTAIN_JACKDUMB: true'));
assert.deepEqual(rs.lines.filter(x=>/^       STR_.*: (true|false)$/.test(x)),['       STR_CAPTAIN_JACKDUMB: true']);
const lr=rawBlock(leader);assert(lr.lines.includes('    needItem: true')&&lr.lines.includes('    destroyItem: true'));
freshProof.ratman={event:re,script:rs,randomPoolCount:pool.length,research:lr,policy:'Same previously replayed item event; explicit positive random result on a new month; no forced specimen'};
console.log('RAT BEFORE '+JSON.stringify({leader:active(q.current(),leader),stock:stock(leader),jackdumb:active(q.current(),'STR_CAPTAIN_JACKDUMB'),procMissing:missing(procurement)}));
if(!active(q.current(),leader)&&!stock(leader)&&active(q.current(),'STR_CAPTAIN_JACKDUMB')){
 const mo=q.current().month+1;assert(apply({type:'advanceMonth',month:mo},'ratman-month'));
 const n=q.actionCount();if(apply({type:'eventItem',event:ratEvent,script:ratScript,assumeOutcome:true},'ratman-event')){
 const r=q.itemRewards(leader).find(x=>x.sourceIndex===n&&x.source===ratEvent&&x.items[leader]===1);
 assert(r);assert(apply(r.step,'ratman-receipt'));assert.equal(stock(leader),1);const count=q.actionCount();assert(!q.append(r.step).ok&&q.actionCount()===count);
 }
}
study(leader);
if(active(q.current(),leader)&&!active(q.current(),procurement)){assert.equal(missing(procurement).length,0);apply({type:'research',id:procurement},'procurement');}
`+t.slice(end);
 edit('priorActions:3299,priorResearch:2330','priorActions:3302,priorResearch:2332');
 edit('priorSha:sha(prevChainBytes),scope:digest({prior:prevChain.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevUpBytes),scope:digest({prior:prevUp.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3299)','newSuffix:route.slice(3302)');
 t=t.replaceAll('forward-main-smuggler-upstream-v1-pending.json','forward-main-smuggler-ratman-v1-pending.json').replaceAll("new URL('forward-main-smuggler-upstream-v1-result.json'","new URL('forward-main-smuggler-ratman-v1-result.json'").replace('XPZ_A_MAIN_SMUGGLER_UPSTREAM_V1','XPZ_A_MAIN_SMUGGLER_RATMAN_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-smuggler-upstream-v1-pending.json','forward-main-smuggler-upstream-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__ratmanTransform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
