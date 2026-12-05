# XPZ-B-0001 — attempt 1, follow-up 1 (2026-12-05 KST)

## Coordination and actual CI result
- Main observed af0c0f7e6cbb8142d8b5add49e472920ce00ce78; ledger revision 3, B still assigned; PR #172 open, draft, mergeable; original B head d747f546d4044005e03bdabfca9a47bc0079a76e. Main specimen module blob remained 6f2ae904beb24ee695dd019720046d6cd178c873.
- Actions run 47407967216, job 145303486655, .github/workflows/large-db-performance.yml: Verify runtime and all catalogs failed with ERR_MODULE_NOT_FOUND for js-yaml imported by tools/build-v2-items.mjs. Browser checks skipped; benchmark artifact missing. package.json declares js-yaml. This log is not a B fixture failure or a full passing CI. The B-specific file was not found in the logged check:all invocation. A should verify workflow dependency installation separately; B does not edit it. Pages run 47402083983 also ended failure; no B deployment.
- Ledger observation only: ALT4 2076 actions, prior production run 47393193522 failure. No new certified rows; no production rerun or large artifact scan.

## Additional receipt identity defect fixed in B scope
For deploymentItemSet and deploymentLiveCapture, sameMapSpecimenSource compares deployment evidence fields, not terrain/block. mapSpecimenClaimKey formerly included those unused fields. Adding arbitrary terrain/block changed the key although source matching and assumption validation still passed. This affected both bounded and recurring deployment keys. Canonicalize terrain and block to null for deployment witnesses, preserving normal keys, script gates, monthly identity of recurring receipts, and distinct legacy map terrain/block. No new acquisition/source weights or game rule claims.

Focused test file extended from 5 to 8 cases. Actual execution: isolated Code Mode V8, exact fetched B source blob 6537c8e6e8e834b496eb9df6179e550eda11a19c and test blob e35b066e4b3039b9506d72e13d1e06ce228d3ec2. Removed ESM export/import declarations for evaluation; test callback and strict equal/notEqual assertions supplied by harness. Before 6 pass, 2 fail (bounded/recurring decoration key); after 8 pass, 0 fail. Original five cases passed; fixed-map terrain/block distinction passed. This is not a Node module-graph run. Isolated container raw GitHub DNS unavailable. Tests are runnable by node --test tools/test-parallel-XPZ-B-0001.mjs in existing checkout/CI; actual full Node and CI on new head pending.

## Critical open issue — common replay does not enforce receipt history
At main af0c0f7e:
- public/soldiers/modern/logical-research-route.js blob 1cd4b19942f12500b2e052fcea279f6c9a8e9134 lines 645-646, 1633-1636 rebuild claimed keys from session.history() and exclude them during search.
- public/research-v2/forward/forward-core.js blob 3d32a3dbab22f0d3fa310447eacb8254f699baf4 newForwardSession.append delegates externalInputs to applyOriginWitnessStep.
- public/soldiers/modern/origin-witness.js blob ec0c405197f3ecdf476c0b046d04297541a4ef43 lines 88-103 checks map evidence, then increments inventory, without checking or recording receipt identity.
- public/soldiers/modern/campaign-proof.js cloneWorld spreads input properties; any proposed claim state must be preserved and copied safely across all relevant actions, restores, undo and cached snapshots.

Actual focused reproduction in isolated V8: exact fetched origin-witness.js module body with unused imports replaced by fail-fast stubs, STAT_KEYS empty, and a clone shim for Sets/objects (native structuredClone unavailable). Exact B specimen module used. Synthetic fixture mirrors current Escape Tower bounded projection. With gate STR_BOUNTY_HUNTING_C_PASS active, month 3, the same externalInputs action with STR_TROPHY_TARGET_75_MUTANT_ALLIANCE and mageEscapeTower evidence was applied twice using applyOriginWitnessStep. First ok, count 1; second ok, count 2; identical claim key; initial world unchanged. No unrelated import invoked. This demonstrates a defect in the exercised branch, not a full Node replay or proof that a stored ALT4 history has this defect. The prior B key fix protects planner exclusion only; do not claim end-to-end duplicate prevention.

Reproduction for A in actual module checkout (after importing foundationWorld/applyOriginWitnessStep from origin-witness.js and mapSpecimenRoutes from specimen-supply.js):
```js
const item='STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',deployment='STR_LOC_ESCAPE_TOWER',gate='STR_BOUNTY_HUNTING_C_PASS';
const source={placement:'deploymentItemSet',deployment,deploymentRow:2,count:1,itemLevels:[0,1,2,3,4],oncePerCampaign:true,missionPaths:[{deployment,mission:deployment,script:'mageEscapeTower',race:'STR_CIVILIANZ_1',wave:1,executionOdds:15,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],researchPositive:[gate]}]};
const data={researchRules:{},transformations:[],profiles:[],itemSupply:{[item]:{exists:true,mapLoot:{sources:[source]}}}};
const world=foundationWorld();world.month=3;world.researched.add(gate);
const step={type:'externalInputs',assumption:true,reason:'receipt reproduction',items:{[item]:1},functions:[],funds:0,mapLootEvidence:mapSpecimenRoutes(data,item,1,3)[0].evidence};
const a=applyOriginWitnessStep(world,step,data);
const b=applyOriginWitnessStep(a.world,step,data);
// Current branch: a.ok === true, b.ok === true, b.world.items[item] === 2.
// Desired: a.ok === true, b.ok === false, a.world.items[item] === 1.
```

## Next action / review blocker
Keep PR #172 draft. A must assign/expand scope for common replay receipt enforcement in origin-witness.js (and any necessary world clone/cache integration), or implement it in integration branch. Use canonical receipt keys, fail before stock mutation, record only successful receipts, preserve history across replay/reset/undo and month advances. Test identical repeat and alternate script; recurring next month allowed, same-month repeat rejected; original steps remain unmodified; existing histories audited against current rules without silently dropping accepted evidence. B cannot edit A/C/D files or shared ledger, or merge main. A owns storage artifact recovery and CI setup. B scope change only specimen module and focused test; no change to original source evidence file. Full original v.o2 rules still not hosted. No original-rule verification, full ALT4 rerun, or deployment claimed.
