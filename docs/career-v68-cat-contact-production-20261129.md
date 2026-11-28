# V68 — standard Catgirl recruitment and baseline-only career mode

Parent: 123893c30ae5eb4122780c883275d2fb3b650f00 (V67). Pinned v.o2 index a7e64ad8b071c557a0194f26e811dcfc460a1b50. The existing bootstrap checks local raw rule hashes.

## Implementation and produced results
- Added raw/index-checked STR_WASTELAND_SORCERESS mixed event, requiring STR_WEIRDNESS, minimum difficulty 1, first month 5, negative STR_WASTELAND_SORCERESS trigger, 23% script execution odds, native interruptResearch, and all six fixed item rewards. The event is used once, in the explicitly modeled month-five scenario. No isolated sample injection.
- Added opt-in conditionalMonthFive transition and monotonic policy expansion. It requires the prior modeled month-two school event; rating zero and passage of three months are assumptions. Income, upkeep, survival and intervening events are omitted, not simulated. The unchanged V25 state hashes are replayed before expanding.
- V26: 1050 states, 2243 edges, 247 distinct completed research IDs, 1042 frontier states, maximum depth 100, zero rejected actions, both node/depth bounds reached. 561 new states and 927 new edges over V25. The four-graph union (V19/V20/V21/V26) has 444 distinct completed IDs with active resolved witnesses, +100 over V67. These are independent paths, including automatic and free research awards, not one simultaneously researched campaign.
- Actual tail: 487 -> 489 (conditional month 5) -> 490 (sorceress event) -> 491 (STR_LINGERIE research and zero-cost STR_LINGERIE_DEP cascade) -> 492 (STR_SOCIALIZING pending free award) -> 493 (conditional free STR_BEASTMEN, completes STR_SOCIALIZING) -> 546 (STR_CONTACT_NEKOMIMI, CULT available) -> 652 (STR_CATGIRL_RECRUITMENT). Eight resolved active recruitment states reached; state 652 selected for career replay.
- direct:STR_SOLDIER_NEKOMIMI, cost 50000: 158/158 successful paths, 158 distinct ordered placements, 16 effective vectors, 16 ordered training sequences including the empty sequence, no failures/unprocessed. Best total 1118: initial cap growth, STR_HONORED_WARRIOR_TRAINING, STR_BASIC_FIREARMS_TRAINING, STR_NEPOTISM. Effective vector TU 110, stamina 127, health 48, bravery 100, reactions 125, firing 130, throwing 90, strength 42, psiStrength 70, psiSkill 70, melee 140, mana 66. Equal best observed total to outlaw Catgirl; not a global optimum. Minimum birth and max transformation roll endpoint, unlimited finance, conditional promotions and growth.
- Enabled maxTrainings=0 only when includeUntrained=true. Baseline-only ledger from state 652: peasant birth 415 / cap growth 1087, outlaw Catgirl birth 605 / cap growth 1095; four successes, no failures. Training intentionally excluded (four depth-bound paths), not a proof that no training exists.
- V68 catalog: 11 source indexes, 10 profiles, 8 bodies, 4860 graph-scoped route identities, 12 Pareto vectors. Added revision 68 while preserving 66/67 modes. HTML script syntax and embedded JSON equality checked; browser execution and deployment not tested. Canonical shared registry remains unintegrated.

## Artifact hashes (SHA-256)
- campaign-forward-tree-v26-cat-contact.json: 2884dff2ac4d425d9c3cf2804ea8308f079499436a9101069aeb0b2831f9ba9c
- career-growth-v68-catgirl.json.gz: 1cd00ba2f7252b4be0bd8796489c7eeeca0ea574b60ff9388683a958fc7cb845
- career-growth-v68-catgirl-index.json: 4520ad663654af5d55fa21a75dbb09b924456ce3d00e5201a4870494e7f51c35
- career-growth-v68-baselines.json.gz: bc437a0d40d9497ef82cb432942f17c8eed047a2634b723b7bc46bd1d5d9eaab
- career-growth-v68-baselines-index.json: 53607f1a8a74efed253c0b86510c036e67ff38306350e37db6de92e380d0996b
- career-catalog-v68.json: 205125490b27a793bbdf2068f568f5ca4a13f766c3e4e043623e30c7180dcdc7
- career-catalog-v68.html: d2e3c76a71489675e4cbf4ac9fb31b473deee45dccd27030952da7d07f0dbba5
- research-witness-v68-cat-contact-index.json: a87ed2ff2b87e3c97b3570de3b62712264a6131c1ef427ed3d316b8733284fcd

## Reproduce
Requires Node.js, js-yaml and hash-checked local v.o2 source. Use fresh output names to preserve existing production.
```sh
node tools/atlas-v54-forward-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardOut=campaign-forward-tree-v26-cat-contact.json --forwardResume=campaign-forward-tree-v25-school-supply.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=100 --forwardNodes=1050 --forwardFocusNodes=487 --forwardPriorityResearch=STR_WASTELAND_SORCERESS,STR_LINGERIE,STR_LINGERIE_DEP,STR_SOCIALIZING,STR_CONTACT_NEKOMIMI,STR_CATGIRL_RECRUITMENT --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --forwardFocusFacilities=STR_MESS_HALL --forwardAllowEventExpansion=1
node tools/atlas-v53-career-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardManufacture=1 --forwardRecruitment=1 --graph=campaign-forward-tree-v26-cat-contact.json --growthSearch=1 --careerOut=career-growth-v68-catgirl.json --states=652 --profiles=direct:STR_SOLDIER_NEKOMIMI --maxTrainings=4 --maxAttempts=1000 --financeMode=unlimited --conditionalPromotion=1 --rollBand=max --includeUntrained=1
node tools/atlas-v53-career-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardManufacture=1 --forwardRecruitment=1 --graph=campaign-forward-tree-v26-cat-contact.json --growthSearch=1 --careerOut=career-growth-v68-baselines.json --states=652 --profiles=direct:STR_SOLDIER_PEASANT,direct:STR_SOLDIER_NEKOMIMI_O --maxTrainings=0 --maxAttempts=100 --financeMode=unlimited --conditionalPromotion=0 --rollBand=max --includeUntrained=1
node tools/atlas-v58-career-growth-index.mjs career-growth-v68-catgirl.json campaign-forward-tree-v26-cat-contact.json career-growth-v68-catgirl.json.gz career-growth-v68-catgirl-index.json
node tools/atlas-v58-career-growth-index.mjs career-growth-v68-baselines.json campaign-forward-tree-v26-cat-contact.json career-growth-v68-baselines.json.gz career-growth-v68-baselines-index.json
node tools/atlas-v66-career-catalog.mjs career-catalog-v68.json career-catalog-v68.html 68
node tools/atlas-v63-research-witness-index.mjs research-witness-v68-cat-contact-index.json campaign-forward-tree-v19-month-one.json campaign-forward-tree-v20-hybrid-medicine.json campaign-forward-tree-v21-cat-twilight.json campaign-forward-tree-v26-cat-contact.json
```

Next: expand depth bound explicitly beyond 100; follow the newly reached cat ways and advanced cat profiles and additional training dependencies; integrate route-level conditional registry without promotion to certified status. Direct hybrid recruitment, native replay, complete regression and shared site deployment remain pending. Used DevSpace Node.js for raw rule access; no local Python.
