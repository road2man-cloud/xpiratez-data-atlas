# V67 — cultural supply, second-month event, and untrained career baselines

Parent: abfc8192a98c0d3d72b2edd375fac2bfb0078694 (V66). Pinned rules index: a7e64ad8b071c557a0194f26e811dcfc460a1b50. The local v.o2 source hashes were checked by the existing bootstrap.

## Production
- V24: 190 states, 384 edges, 130 distinct completed research IDs, zero rejected actions. Added the STR_VOLLEYBALL_MATCH source-checked fixed bundle: STR_PORN x3 and STR_GLAMOUR x3, +125 points, first month 0, 23% execution odds, STR_GYMNASTICS and STR_HANGAR required. Both item routes and the raw event/script are checked. The entire bundle is credited once, not a chosen item in isolation.
- V25: 489 states, 1316 edges, 139 research IDs, zero rejected actions, 489 frontier states, maximum depth 93. 48 second-month edges and 84 STR_DELINQUENT_SCHOOL_GOOD edges in alternative paths. The latter gives one STR_GOVT_CORPSE and one explicitly selected research from the 58-entry original list; score window -300..999, 85% script odds, weight 100 of 1000. The new path requires prior month-one sports event and explicit month-two rating-zero scenario; no second draw in the same modeled month. This is an assumed calendar transition, not native time or rating proof.
- Source-backed research witness union: 344 distinct completed IDs with resolved active witnesses across V19/V20/V21/V25, up from 335. The union is not a simultaneously completed state. V25 node 487 (depth 93, month 2) has active STR_GOVT_CORPSE, STR_PORN, STR_GLAMOUR, STR_BEER and STR_VODKA. The sole missing dependency of STR_SOCIALIZING at that node is STR_LINGERIE_DEP. General Catgirl contact and recruitment still not reached.
- Added explicit includeUntrained option for career replay/search. It includes hiring-only and cap-growth-only paths, and retains the existing default training requirement. STR_SOLDIER_DOGE at state 487: two successes, zero rejected or pending, two effective vectors; min birth total 635, conditional cap-growth total 875. Mana 120 to 220; no training or promotion assumed. The sparse bonus map is normalized to a dense zero-filled vector in the witness index, with raw/effective relationship checked.
- V67 catalog: 9 selected source indexes, 9 origin profiles, 7 body types, 4698 graph-scoped route identities, 11 Pareto vectors. The V66 catalog producer accepts explicit revision 67, preserving default revision 66. The HTML embeds the data and the existing filters and witness detail. These totals are conditional, not native-certified or global optima. Browser execution and full regression are not claimed.

## Artifacts (SHA-256)
- campaign-forward-tree-v24-cultural-supply.json: 2a327c42b74249ea22bd4d4b7ccb6d83178147b0b38a3059b0b05de5fc80ae96
- campaign-forward-tree-v25-school-supply.json: e3a1dc7e504f1efb2d67078aafd1e5bd3fce7bed8edc2108c69469da301c50ed
- career-growth-v67-doge-baseline.json.gz: be3a602a31fccd5e2e10977e721651864a687e2fa95358fb6bdea13fd6f1a2f8
- career-growth-v67-doge-baseline-index.json: ec46bcba9bc002c519e1f33db9204905102e454f893e3594ba660f7002a01fa1
- career-catalog-v67.json: 99f5fbe87ac659a7268fc9cb56d871158003dd21e8885b7f037a77edb002d5fb
- career-catalog-v67.html: 1844f99c76d94814c6bc508ba01b4b9f9e841f4f03b67ac1b5ffa3f7bb00ebb9
- research-witness-v67-culture-school-index.json: 2f4ac343ba65dee9203ff1047ab8dc9bf97e4d39836d25e74113a2328012739a

## Reproduction
Node.js and js-yaml with the original local v.o2 rules are required. Keep existing output files and use fresh names for replays.
```sh
node tools/atlas-v54-forward-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardOut=campaign-forward-tree-v25-school-supply.json --forwardResume=campaign-forward-tree-v24-cultural-supply.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=100 --forwardNodes=550 --forwardFocusNodes=189 --forwardPriorityResearch=STR_PINUP_002,STR_GOVT_CORPSE,STR_BASIC_ELECTRONICS,STR_DATA_MINING,STR_SOCIALIZING,STR_CONTACT_NEKOMIMI,STR_CATGIRL_RECRUITMENT,STR_WASTELAND_PRIESTESS,STR_MUTANT_BLESSINGS,STR_RIBBON,STR_HUMANS,STR_SWIMSUIT_PRODUCTION,STR_MEDICAL_SUPPLIES,STR_MEDICINE,STR_SOLDIER_TYPE_PEA,STR_PIRATEZ_HIERARCHY,STR_OLD_EARTH_VOODOO,STR_MOST_COMMON_POWER,STR_LAMIA_RECRUITMENT --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --forwardFocusFacilities=STR_MESS_HALL --forwardAllowEventExpansion=1
node tools/atlas-v53-career-run.mjs --ref=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardManufacture=1 --forwardRecruitment=1 --graph=campaign-forward-tree-v25-school-supply.json --growthSearch=1 --careerOut=career-growth-v67-doge-baseline.json --states=487 --profiles=direct:STR_SOLDIER_DOGE --maxTrainings=4 --maxAttempts=100 --financeMode=unlimited --conditionalPromotion=1 --rollBand=max --includeUntrained=1
node tools/atlas-v58-career-growth-index.mjs career-growth-v67-doge-baseline.json campaign-forward-tree-v25-school-supply.json career-growth-v67-doge-baseline.json.gz career-growth-v67-doge-baseline-index.json
node tools/atlas-v66-career-catalog.mjs career-catalog-v67.json career-catalog-v67.html 67
node tools/atlas-v63-research-witness-index.mjs research-witness-v67-culture-school-index.json campaign-forward-tree-v19-month-one.json campaign-forward-tree-v20-hybrid-medicine.json campaign-forward-tree-v21-cat-twilight.json campaign-forward-tree-v25-school-supply.json
```

The V24 graph is a retained input for the reproducible V25 command; its output hash is listed above. Earlier graph files are preserved. Node.js in DevSpace accessed raw local rules; no local Python was used. General Catgirl recruitment, native calendar and gameplay certification, full regression and shared canonical registry/site integration remain incomplete.
