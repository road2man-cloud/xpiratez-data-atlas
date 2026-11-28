# V65 — Twilight manufactured origin and Outlaw Catgirl

Parent publication: 9d5badd38c3a3dc4b52ebd505a4be642328cf504 (V64). Source index: a7e64ad8b071c557a0194f26e811dcfc460a1b50, v.o2. The existing bootstrap checks local source hashes.

## Produced research graph
V20 state 63 was projected into a 58-node, 57-edge seed, retaining the witnessed parent chain and source hashes. V21 extends that seed to 450 states and 877 edges, with 119 completed research IDs, zero rejected actions, 268 frontier states, maximum reached depth 71. This is a bounded focused graph, not the replacement of V19/V20. Across V19, V20 and V21 there are 324 distinct completed research IDs, each with an active resolved witness, 18 more than V63's union. Different research branches are not merged into one campaign.

The existing fixed-item event executor now participates in this graph via STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT / STR_KNOCK_KNOCK_0. The event yields one STR_HYBRID_OF_TWILIGHT, with execution odds 23% and positive month weight. Three event edges represent alternatives, not repeated awards in one campaign. State 65 is the Twilight research witness. State 190 is the Outlaw Catgirl witness. Its actual path includes STR_SMALL_RADAR_SYSTEM, STR_COMMUNICATIONS, the Twilight event, STR_HYBRID_OF_TWILIGHT, free STR_HYBRID_HUMAN_LEGACY, repeat STR_HYBRID_OF_TWILIGHT, conditional free STR_RET_HYBRID, STR_ALIEN_ORIGINS, STR_CAT_PATH_PREQ and free STR_NEKOMIMI; lookup resolves STR_CAT_PATH. The cat path disables the eight competing path research IDs.

## Manufactured Twilight profile
The raw recipe STR_HYBRID_OF_TWILIGHT_RECRUITMENT consumes one Twilight specimen, costs 5000, requires 100 manufacture hours, produces one STR_LOOTBOX_PREPPER and spawns STR_SOLDIER_HYBRID. The prior manufacture validator and arrival action now validate the complete multi-trait map and pre-existing transformation history rather than assuming a single trait. Exact raw template: armor STR_HYBRID_ARMOR_THINMAN_UC; bonuses STR_REVOLUTIONARY, STR_SUN_WARRIOR and STR_BEEFY_TRAIT, one each; previous transformations STR_REVOLUTIONARY_TRAINING and STR_SUN_WARRIORS_TRAINING, one each. The prior history is retained by the conditional arrival. The raw source hash is ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6 (Piratez.rul). The nominal 24-hour transfer is conditional, not actually simulated.

Twilight production: 10 attempted, 4 successful, 6 rejected, 0 pending. The six rejections all concern STR_NEPOTISM, whose forbiddenPreviousTransformations includes STR_SUN_WARRIORS_TRAINING. This is a genuine eligibility restriction, not a defect to bypass. Best witnessed total 1015 after conditional growth and STR_BASIC_FIREARMS_TRAINING, with 81 mana. Two distinct final vectors, one distinct ordered training sequence.

## Outlaw Catgirl
direct:STR_SOLDIER_NEKOMIMI_O requires STR_CAT_PATH, unlike the standard Catgirl requiring STR_CATGIRL_RECRUITMENT. The selected state 190 satisfies the former, not the latter. Cost 30000; indexed direct hire time 96 hours. 24/24 successful, four ordered training sequences, six distinct effective vectors. Best total 1111: conditional growth, basic firearms training and nepotism at conditional rank 3. Final vector: TU 110, stamina 125, health 45, bravery 100, reactions 125, firing 130, throwing 90, strength 40, psiStrength 70, psiSkill 70, melee 140, mana 66.

Both ledgers use min birth vector, unlimited finance and explicit conditional growth/promotion, with max endpoint roll policy. Native battle growth, recruitment transfer and monthly event schedules have not been certified. Neither total is a global optimum. Existing V64 profiles still pass source-template validation when the manufactured-origin mode runs; the full V64 career suite has not been rerun.

## Artifacts and SHA-256
- campaign-forward-tree-v20-cat-seed.json: fd7ffd59ec626fbb40b9b034def5579a4a77520eb8042bdecacf08200518bfda
- campaign-forward-tree-v21-cat-twilight.json: 5998651c25ce0dcf3650e2621e00cb506362acda42e9bf3188931426af72aec6
- career-growth-v65-twilight.json.gz: b5faf80fd4be40289fa4c6cdd7198be56005172ec70b1e56ada4cefa17b5c78d
- career-growth-v65-twilight-index.json: 534d40bf6c66a3da09af95fcceac49f89fe505ea48075aa0df65fcda4812cc9d
- career-growth-v65-outlaw-catgirl.json.gz: c4756213cbd494db18c0bae869feda21393de8007ca9a9645a521420278037d3
- career-growth-v65-outlaw-catgirl-index.json: 5d99f3bd6b1573eed5864502bd499da21bcf9b857465050b1c3a829601d4e673
- research-witness-v65-cat-twilight-index.json: ffadeb1cff09a9343eb03493a6572bad36e173461fb6d497788c7445a0c9f223

## Reproduce
Requires the local v.o2 source, Node.js and js-yaml. Use fresh filenames when preserving published artifacts.
```sh
node tools/atlas-v63-focus-seed.mjs campaign-forward-tree-v20-hybrid-medicine.json campaign-forward-tree-v20-cat-seed.json 63
node tools/atlas-v54-forward-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardOut=campaign-forward-tree-v21-cat-twilight.json --forwardResume=campaign-forward-tree-v20-cat-seed.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=90 --forwardNodes=450 --forwardFocusNodes=57 --forwardPriorityResearch=STR_HYBRID_OF_TWILIGHT,STR_HYBRID_HUMAN_LEGACY,STR_RET_HYBRID,STR_ALIEN_ORIGINS,STR_SMALL_RADAR_SYSTEM,STR_COMMUNICATIONS,STR_CAT_PATH_PREQ,STR_CAT_PATH,STR_SOLDIER_TYPE_NEKOMIMI,STR_PEREGRINES --forwardPriorityOnly=1 --forwardBlessings=1 --forwardMonthScenario=1 --forwardAllowEventExpansion=1 --forwardPreferSupply=0
node tools/atlas-v53-career-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardManufacture=1 --forwardRecruitment=1 --graph=campaign-forward-tree-v21-cat-twilight.json --growthSearch=1 --careerOut=career-growth-v65-twilight.json --states=65 --profiles=manufacture:STR_HYBRID_OF_TWILIGHT_RECRUITMENT --maxTrainings=4 --maxAttempts=1000 --financeMode=unlimited --conditionalPromotion=1 --rollBand=max --manufacturedOrigins=1
node tools/atlas-v53-career-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardManufacture=1 --forwardRecruitment=1 --graph=campaign-forward-tree-v21-cat-twilight.json --growthSearch=1 --careerOut=career-growth-v65-outlaw-catgirl.json --states=190 --profiles=direct:STR_SOLDIER_NEKOMIMI_O --maxTrainings=4 --maxAttempts=1000 --financeMode=unlimited --conditionalPromotion=1 --rollBand=max
node tools/atlas-v58-career-growth-index.mjs career-growth-v65-twilight.json campaign-forward-tree-v21-cat-twilight.json career-growth-v65-twilight.json.gz career-growth-v65-twilight-index.json
node tools/atlas-v58-career-growth-index.mjs career-growth-v65-outlaw-catgirl.json campaign-forward-tree-v21-cat-twilight.json career-growth-v65-outlaw-catgirl.json.gz career-growth-v65-outlaw-catgirl-index.json
node tools/atlas-v63-research-witness-index.mjs research-witness-v65-cat-twilight-index.json campaign-forward-tree-v19-month-one.json campaign-forward-tree-v20-hybrid-medicine.json campaign-forward-tree-v21-cat-twilight.json
```

Next: standard Catgirl contact/CULT facility and socializing prerequisites, additional psychic training, and shared comparison registry/UI. Native replay and complete regression remain pending. Existing local DevSpace Node.js used for raw source access; no local Python.
