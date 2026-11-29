# V19: engine-faithful v.o2 manufacture candidates

This worker branch starts from V18.1 and leaves V17/V18 source branches untouched.

## Output semantics captured
- The OXCE RuleManufacture constructor defaults producedItems to one output with the manufacture ID. An explicit producedItems map overrides that default.
- Production completion adds deterministic outputs and then independently performs one weighted randomProducedItems set; every item in the selected set is added.
- refund restores required items/cost when a project is cancelled. It does not suppress output on successful completion.
- transferTimes.front() delays delivery. Until that field is present in the published v.o2 projection, a recipe is retained as a candidate but cannot be marked engine-model-ready.
- spawned-person outputs, crafts, special types, unrecognized multipleRandomProducts, missing item inputs, and delayed transfers remain non-routable.

References: Ruleset Reference Nightly (OpenXcom), MeridianOXC/OpenXcom RuleManufacture.cpp and Production.cpp. The source links point to the current oxce-plus branch; exact local OXCE 8.7 binary/source identity has not been matched. Do not represent this reference as proof of the installed build.

## Source projection improvements
The v.o2 item builder now projects purchase gate and live-alien containment fields. The v.o2 manufacture builder now projects transferTimes and spawned-person fields and records the projected field list in index metadata. Existing published indexes are not silently rewritten; the new candidate output explicitly records when a required field was not captured.

## Production
Run:
node --test tools/test-vo2-manufacture-semantics.mjs
node tools/build-vo2-manufacture-semantics.mjs

The generated specimen-manufacture-semantics-v19.json is a candidate index, not a registered route. It never grants items or research. Route eligibility here means only that the source row is complete enough for the existing campaign replay engine to attempt a conditional route; actual campaign replay remains mandatory.
