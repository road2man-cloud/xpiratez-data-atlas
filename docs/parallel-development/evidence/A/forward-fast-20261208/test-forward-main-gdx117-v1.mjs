import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=new URL('test-forward-main-gdx-ritual-v1.mjs',import.meta.url);
assert.equal(sha(readFileSync(prior)),'36ea6b7b359b211abf3629828a6f95b926702e8e842a25227e2ec936c12a1fbc');
assert.equal(sha(readFileSync(new URL('forward-main-gdx-ritual-v1-result.json',import.meta.url))),'a0d778bfd670095674d9364a29cee58f2b507040d0ffe7a9fb4603bd98568dfb');
for(const n of ['forward-main-gdx117-v1-pending.json','forward-main-gdx117-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));
let transformed=0;
globalThis.__gdx117Transform=function(t){
 assert.equal(++transformed,1);function edit(a,b){assert.equal(t.split(a).length,2,a);t=t.replace(a,b);}
 edit("let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevPlasma.route]});",String.raw`
const prevRitualBytes=local('forward-main-gdx-ritual-v1-result.json'),prevRitual=JSON.parse(prevRitualBytes);
assert.equal(sha(prevRitualBytes),'a0d778bfd670095674d9364a29cee58f2b507040d0ffe7a9fb4603bd98568dfb');assert(prevRitual.independentReplay);
let ritualProof;
{
 const recipeId='STR_GDX_115',retireId='STR_GDX_117A',sorcId='STR_CORPSE_DOCTOR_X_SORCERESS',wifeId='STR_DOCTOR_X_A60',tokenId='STR_GDX_117';
 const rm=rawBlock(recipeId,true),rs=rawBlock(sorcId);
 assert.deepEqual(rm,prevRitual.freshProof.gdxRitual.recipe);assert.deepEqual(rs,prevRitual.freshProof.gdxRitual.corpse);
 assert.deepEqual(rm.lines,['  - name: '+recipeId,'    category: STR_SPECIAL_PROJECT','    requiresBaseFunc: [MED, PSION]','    requires:','      - '+retireId,'    space: 0','    time: 200','    cost: 0','    requiredItems:','      '+wifeId+': 1','    producedItems:','      '+sorcId+': 1','    refund: true']);
 assert.deepEqual(rs.lines,['  - name: '+sorcId,'    cost: 10','    needItem: true','    destroyItem: true','    cutscene: GudrunsDeathRitualCutscene','    spawnedItem: '+tokenId,'    getOneFree:','      - '+tokenId,'    disables:','      - '+retireId]);
 assert(pSpawn.sourceItemIds.has(sorcId)&&pSpawn.sourceItemIds.has(tokenId));
 const beforeProduction=cpG.indexedFixedProduction(pSpawn,recipeId);
 const allPriorRecipes=Object.entries(pSpawn.itemSupply).flatMap(([id,s])=>(s?.manufacture??[]).filter(x=>x.id===recipeId).map(x=>({id,recipe:x})));assert(beforeProduction===null?allPriorRecipes.length===0:JSON.stringify(beforeProduction)===JSON.stringify({[sorcId]:1}));
 const expected={id:recipeId,requires:[retireId],requiresBaseFunc:['MED','PSION'],requiredItems:{[wifeId]:1},cost:0,quantity:1,implicit:false};
 const oldSorc=pSpawn.itemSupply[sorcId]??{},oldToken=pSpawn.itemSupply[tokenId]??{},recipes=oldSorc.manufacture??[],grants=oldToken.researchGrants??[];
 const found=recipes.filter(x=>x.id===recipeId),foundGrant=grants.filter(x=>x.research===sorcId);
 assert(found.length<=1&&foundGrant.length<=1);
 if(found.length)for(const k of Object.keys(expected).filter(k=>k!=='implicit'))assert.deepEqual(found[0][k],expected[k]);
 if(foundGrant.length)assert.equal(foundGrant[0].count,1);
 pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[sorcId]:{...oldSorc,exists:true,manufacture:found.length?recipes:[...recipes,expected]},[tokenId]:{...oldToken,exists:true,researchGrants:foundGrant.length?grants:[...grants,{research:sorcId,count:1}]}}};
 assert.deepEqual(cpG.indexedFixedProduction(pSpawn,recipeId),{[sorcId]:1});
 ritualProof={rawRecipe:rm,rawStudy:rs,beforeProduction,afterProduction:cpG.indexedFixedProduction(pSpawn,recipeId),recipe:expected,grant:{research:sorcId,count:1},addedRecipe:!found.length,addedGrant:!foundGrant.length};
}
let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...prevRitual.route]});
`);
 edit("assert.equal(q.actionCount(),3325);assert.equal(q.current().researched.size,2353);assert.equal(digest(q.current()),prevPlasma.summary.finalWorldDigest);","assert.equal(q.actionCount(),3330);assert.equal(q.current().researched.size,2357);assert.equal(digest(q.current()),prevRitual.summary.finalWorldDigest);");
 const start=t.indexOf("console.log('GDX BEFORE "),end=t.indexOf("console.log('GDX FINAL ",start);assert(start>0&&end>start);
 t=t.slice(0,start)+String.raw`
assert.deepEqual(freshProof.gdxRitual,prevRitual.freshProof.gdxRitual);
freshProof.gdx117Projection=ritualProof;
console.log('GDX117 BEFORE '+JSON.stringify(state()));
assert(active(q.current(),g115)&&active(q.current(),g117a)&&stock(wife)===1&&stock(sorc)===0&&stock(g117)===0);
assert(q.current().baseFunctions.has('MED')&&q.current().baseFunctions.has('PSION'));
const priorFunds=q.current().funds;
assert(apply({type:'manufacture',item:sorc,recipe:g115,count:1},'sorceress-ritual'));
assert.equal(stock(wife),0);assert.equal(stock(sorc),1);assert.equal(q.current().funds,priorFunds);
assert(protectedIds.includes(g117a));
const n0=q.actionCount(),h0=digest(q.current());
protectedIds.splice(protectedIds.indexOf(g117a),1);
assert(apply({type:'research',id:sorc},'sorceress-study'));assert(q.current().disabled.has(g117a)&&!active(q.current(),g117a));assert.equal(stock(sorc),0);assert(active(q.current(),sorc)&&active(q.current(),g117));
assert([...latestWorld.researched].filter(id=>active(latestWorld,id)&&id!==g117a).every(id=>active(q.current(),id)));
const reward=q.itemRewards(g117).find(x=>x.sourceType==='research'&&x.source===sorc&&x.items[g117]===1);
console.log('GDX117 RECEIPT '+JSON.stringify(reward??null));assert(reward);
assert(apply(reward.step,'gdx117-receipt'));assert.equal(stock(g117),1);const n=q.actionCount();assert(!q.append(reward.step).ok&&q.actionCount()===n);
freshProof.gdx117Retirement={id:g117a,rule:sorc,priorActive:true,finalDisabled:true,otherPriorActivePreserved:true};
console.log('A70 GATES '+JSON.stringify(['STR_GDX_151','STR_LOC_STYX_BLACK_TOWER_DONE','STR_DOCTOR_X_A70',sorc,g117].map(id=>({id,active:active(q.current(),id),stock:stock(id)}))));
`+t.slice(end);
 edit("assert([...latestWorld.researched].filter(id=>active(latestWorld,id)).every(id=>active(q.current(),id)));","assert([...latestWorld.researched].filter(id=>active(latestWorld,id)&&id!=='STR_GDX_117A').every(id=>active(q.current(),id)));assert(q.current().disabled.has('STR_GDX_117A'));");
 edit('priorActions:3325,priorResearch:2353','priorActions:3330,priorResearch:2357');
 edit('priorSha:sha(prevPlasmaBytes),scope:digest({prior:prevPlasma.scope,projection:scope(pSpawn),freshProof})','priorSha:sha(prevRitualBytes),scope:digest({prior:prevRitual.scope,projection:scope(pSpawn),freshProof})');
 edit('newSuffix:route.slice(3325)','newSuffix:route.slice(3330),retiredRitual:[\'STR_GDX_117A\']');
 t=t.replaceAll('forward-main-gdx-ritual-v1-pending.json','forward-main-gdx117-v1-pending.json').replaceAll("new URL('forward-main-gdx-ritual-v1-result.json'","new URL('forward-main-gdx117-v1-result.json'").replace('XPZ_A_MAIN_GDX_RITUAL_V1','XPZ_A_MAIN_GDX117_V1');
 return t;
};
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url!==prior.href)return r;let s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');const guard="for(const n of ['forward-main-gdx-ritual-v1-pending.json','forward-main-gdx-ritual-v1-result.json'])assert(!existsSync(new URL(n,import.meta.url)));";assert.equal(s.split(guard).length,2);s=s.replace(guard,'');assert.equal(s.split('\n return t;\n').length,2);return {...r,source:s.replace('\n return t;\n','\n return globalThis.__gdx117Transform(t);\n')};}});
await import(prior.href);assert.equal(transformed,1);
