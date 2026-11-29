import test from 'node:test';
import assert from 'node:assert/strict';
import {replayOriginWitness} from '../public/soldiers/modern/origin-witness.js';
import {collectBranchAlternatives,extendBranch,replayBranchPrefix,replayBranchSuffix,branchOptionKey,branchSourceHash,branchHash,mergeBranchExtensions,BRANCH_SCHEMA} from '../public/research-v2/forward/branch-extension-core.js';
import {REGISTERED_SCHEMA,registeredRouteHash} from '../public/research-v2/forward/registered-routes.js';
import {baseRouteFingerprint} from '../public/research-v2/forward/extension-core.js';
const data={meta:{source:{rules:[]}},profiles:[],transformations:[],researchRules:{
 A:{cost:1},L:{cost:1,dependencies:['A'],disables:['R']},R:{cost:1,dependencies:['A'],disables:['L']},
 X:{cost:1,dependencies:['R']},F:{cost:1,dependencies:['A'],getOneFree:['G','H']},
 G:{cost:0,dependencies:['NEVER']},H:{cost:0,dependencies:['NEVER']},
 Y:{cost:1,dependencies:['H']},NEVER:{cost:0,requires:['UNREACHABLE']}}};
const action=id=>({type:'research',id}),payout=research=>({type:'freeResearch',source:'F',research,assumeOutcome:true});
function parent(steps){
 const p=replayOriginWitness(steps,data,{requireCompatibleContext:true});assert(p.ok,p.reason);
 return {profileId:'p',candidateId:'parent',originalResultHash:'source',steps,
 researchTrace:p.trace.filter(t=>t.added.length||t.closed.length||t.reopened.length).map(t=>({index:t.index,type:t.type,id:t.id,added:t.added,closed:t.closed,reopened:t.reopened})),
 finalActive:[...p.world.researched].filter(id=>!p.world.disabled.has(id)).sort(),finalDisabled:[...p.world.disabled].sort(),conditional:p.conditional};
}
test('closure branch uses identical prefix and actual alternative disables, not a flag reset',()=>{
 const p=parent([action('A'),action('L')]),covered=new Set(p.finalActive);
 const b=collectBranchAlternatives(data,p,covered,new Set()).proposals.find(b=>b.target==='R');
 assert(b);assert.equal(b.checkpoint.at,1);assert(b.world.disabled.has('L'));assert(!b.world.researched.has('L'));
 assert(p.finalActive.includes('L'));assert(p.finalDisabled.includes('R'));
 const next=extendBranch(data,p,b,covered,{rounds:3,trials:5});
 assert(next.newIds.includes('R'));assert(next.newIds.includes('X'));
 const prefix=p.steps.slice(0,b.checkpoint.at),w=replayBranchPrefix(data,prefix);
 assert(replayBranchSuffix(data,w.world,next.suffix,prefix).ok);
});
test('alternate random free payout is replayed from a pending token; sequential cannot be changed',()=>{
 const p=parent([action('A'),action('F'),payout('G')]),covered=new Set(p.finalActive);
 const b=collectBranchAlternatives(data,p,covered,new Set([branchOptionKey(payout('G'))])).proposals.find(b=>b.target==='H');
 assert(b);assert.equal(b.checkpoint.kind,'FREE_ALTERNATIVE');assert.equal(b.checkpoint.at,2);
 assert(b.world.researched.has('F'));assert(b.world.researched.has('H'));assert(!b.world.researched.has('G'));
 const sequential={...data,researchRules:{...data.researchRules,F:{...data.researchRules.F,sequentialGetOneFree:true}}};
 assert(!collectBranchAlternatives(sequential,p,covered,new Set()).proposals.some(b=>b.target==='H'));
});
test('merge checks fork prefix, original decision, actual related alternative and losses',async()=>{
 const p=parent([action('A'),action('L')]),base={schema:REGISTERED_SCHEMA,sourceVersion:'v.o2',sourceHash:'s',routes:[p]};
 p.routeHash=await registeredRouteHash('s',p);
 const child={...parent([action('A'),action('R'),action('X')]),candidateId:'child',parentCandidateId:p.candidateId,
 parentRouteHash:p.routeHash,prefixLength:1,newDiscoveries:['R','X'],parentActiveLost:['L'],prefixActiveLost:[],
 branchChoice:{kind:'CLOSURE_ALTERNATIVE',decisionIndex:1,originalStep:action('L'),alternativeIndex:1,alternativeStep:action('R'),target:'R'}};
 child.routeHash=await registeredRouteHash('s',child);
 const extra={schema:BRANCH_SCHEMA,sourceVersion:'v.o2',sourceHash:'s',baseHash:await baseRouteFingerprint(base),branchSourceHash:await branchSourceHash(data),routes:[child]};
 child.branchHash=await branchHash(extra.baseHash,child);
 assert.equal((await mergeBranchExtensions(base,extra,data)).routes.length,2);
 await assert.rejects(()=>mergeBranchExtensions(base,{...extra,routes:[{...child,prefixLength:0}]},data));
 await assert.rejects(()=>mergeBranchExtensions(base,{...extra,routes:[{...child,parentActiveLost:[]}]},data));
});
