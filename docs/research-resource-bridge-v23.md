# V23 resource bridge production

Baseline V22: 2,866/4,654 discoveries; 496 registered routes. V22 published 23 new topics / 20 routes, all in the LAB category. V23 keeps those witnesses and expands the existing resource model rather than admitting unverified v.o2 source fields.

The manufacture planner had two incomplete search behaviors: a later intermediate may consume an earlier input and the planner did not replenish it; an available finite grant smaller than the needed amount was discarded. The opt-in V23 path applies each partial grant through existing source evidence validation, fills remaining deficits using existing source rules, and bounds input replenishment. Legacy defaults remain unchanged. The producer also tries reverse input order and an already-supported random manufacture alternative; it ranks individually replayed parent inventories instead of joining campaign states. Existing resource/cash/mission assumptions, all input consumption and source limits remain enforced. A resource score is only a search hint.

V23 publishes a separate adaptive-expansions-v23.json and research-gaps-v23.json. The checked-in resource-bridge-targets-v23.json is calculated from the actual V22 gap pack and lists known modeled supplies. It is not a route witness. New paths must pass complete independent suffix and origin replay, preserve parent active research and match all registered fingerprints. The default soft deadline is 600 seconds and may be exceeded by an individual legacy planning attempt. V19 missing delivery/personnel/purchase fields remain unresolved; no V19 candidates are admitted automatically.

Run: node tools/expand-resource-bridge-forward-v23.mjs --targets=220 --parents=5 --max-routes=80 --follow-rounds=1 --seconds=600
