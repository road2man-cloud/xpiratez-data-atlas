import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
// The virtual reward index is keyed by data identity; preserve old replay data and use a fresh projected object.
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(!url.startsWith('data:text/javascript;base64,'))return r;const s=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');if(!s.includes('const pSpawn={...pA60,itemSupply:')||!s.includes("ANG007 SUPPLY "))return r;let t=s.replace('const pSpawn={...pA60,itemSupply:','let pSpawn={...pA60,itemSupply:');const old='pSpawn.itemSupply[ang7]={...supply,exists:true,researchGrants:[...existing,{research:advice,count:1}]}';assert(t.includes(old));t=t.replace(old,'pSpawn={...pSpawn,itemSupply:{...pSpawn.itemSupply,[ang7]:{...supply,exists:true,researchGrants:[...existing,{research:advice,count:1}]}}}');return {...r,source:t};}});
const b=readFileSync(new URL('test-forward-main-witch-quest-redeem.mjs',import.meta.url));
assert.equal(createHash('sha256').update(b).digest('hex'),'462975b235c8bf80deaae52fb96ac2c14d33d4f3349df0393bcdbcd2227c42f8');
let code=b.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-witch-quest.mjs',import.meta.url)","new URL('test-forward-main-witch-quest.mjs',"+here+")");
code=code.replace("const here=JSON.stringify(import.meta.url);","const here=JSON.stringify("+here+");");
edit("const q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...witchCheckpoint.route]});","let q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...witchCheckpoint.route]});");
const a=code.indexOf("assert(apply({type:'research',id:lunar},'retire-spent-lunar-preq'));"),z=code.indexOf("if(!active(q.current(),witch)){",a);assert(a>0&&z>a);
code=code.slice(0,a)+String.raw`
const redeemedBytes=local('forward-main-witch-quest-redeem-result.json'),redeemed=JSON.parse(redeemedBytes);
assert.equal(sha(redeemedBytes),'d4802eb6853d1d870352f3dc8b4e8f4dd78aafa615eac37856fa919aff753d71');assert(redeemed.independentReplay);
q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...redeemed.route]});assert.equal(q.actionCount(),3275);assert.equal(q.current().researched.size,2314);assert.equal(digest(q.current()),redeemed.summary.finalWorldDigest);
const restoredActive=[...q.current().researched].filter(id=>active(q.current(),id));
protectedIds.splice(0,protectedIds.length,...restoredActive);
assert(active(q.current(),advice)&&active(q.current(),'STR_ZOMBIE_DREAMS'));
const supply=pSpawn.itemSupply[ang7]??{},existing=supply.researchGrants??[];console.log('ANG007 SUPPLY '+JSON.stringify(supply));
assert(adviceRaw.lines.includes('    spawnedItem: '+ang7));
const exactGrant=existing.find(x=>x.research===advice&&x.count===1);
if(!exactGrant){pSpawn.itemSupply[ang7]={...supply,exists:true,researchGrants:[...existing,{research:advice,count:1}]};q=engine.restoreForwardSession(pSpawn,{...a.route,steps:[...a.route.steps,...redeemed.route]});assert.equal(digest(q.current()),redeemed.summary.finalWorldDigest);}
freshProof.ang007Receipt={raw:adviceRaw,grant:pSpawn.itemSupply[ang7].researchGrants,projectionAdded:!exactGrant};
const reward=q.itemRewards().find(x=>x.sourceType==='research'&&x.source===advice&&x.items[ang7]===1);console.log('ANG007 REWARD '+JSON.stringify(reward));assert(reward);
if(!stock(ang7)){assert(apply(reward.step,'collect-ANG007'));assert.equal(stock(ang7),1);const n=q.actionCount(),dupe=q.append(reward.step);assert(!dupe.ok&&q.actionCount()===n);}
assert(apply({type:'research',id:ang7},'research-ANG007'));assert.equal(stock(ang7),0);
assert(apply({type:'research',id:'STR_ANG_010'},'research-ANG010'));assert(active(q.current(),'STR_ANG_010'));assert(restoredActive.every(id=>active(q.current(),id)));
`+code.slice(z);
edit("priorActions:3257,priorResearch:2309","priorActions:3275,priorResearch:2314");
edit("priorSha:sha(witchBytes),scope:digest({prior:witchCheckpoint.scope,projection:scope(pSpawn),freshProof})","priorSha:sha(redeemedBytes),scope:digest({prior:redeemed.scope,projection:scope(pSpawn),freshProof})");
edit("newSuffix:route.slice(3257),retiredPreq:","newSuffix:route.slice(3275),retiredPreq:");
code=code.replaceAll('XPZ_A_MAIN_WITCH_QUEST_REDEEM_V1','XPZ_A_MAIN_ANG010_RECEIPT_V1').replaceAll('forward-main-witch-quest-redeem-pending.json','forward-main-ang010-receipt-pending.json').replaceAll('forward-main-witch-quest-redeem-result.json','forward-main-ang010-receipt-result.json');
code=code.replace("local('forward-main-ang010-receipt-result.json')","local('forward-main-witch-quest-redeem-result.json')");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
