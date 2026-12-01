# OXCE 8.7.1 native research core (migration stage 1)

The functions in the two .inc files are copied without body changes from MeridianOXC/OpenXcom commit f0134ef8065799c7723953d64b565f7832bfd782, whose src/version.h reports Extended 8.7.1.0. The files remain GPL-3.0-or-later; see LICENSE.txt. SavedGame.cpp blob: 9ca9637aec16f21ced23521b71f47ba0c64cd2dc; GeoscapeState.cpp blob: 6b4e79d44c4645116966467c20cb0c8417e41194. Original source: https://github.com/MeridianOXC/OpenXcom/tree/f0134ef8065799c7723953d64b565f7832bfd782.

This executable is a research-state **slice**, not the original complete game binary. The C++ adapter supplies indexed RuleResearch fields and an explicit single-base snapshot. The original availability function, finish queue, disables/reenables, free ticket selection and base-completion order run directly. RNG tickets enumerate conditional outcomes rather than predict them. Research-only forward BFS uses the available frontier, not reverse dependency recursion. It deliberately omits event/mission availability, full campaign initialization, time, recruitment, manufacturing, full base lifecycle, corpse return (retainCorpses=false), and spawned rewards. Opaque lab effects are skipped. Diary/score are not modeled. Protected award group order must be preserved by the source index; no claim of parity when that data is missing. Missing references fail closed. A bounded or exhausted result is not proof of impossibility in the full game.

Build and run:
```sh
g++ -std=c++17 -O2 tools/oxce-native/research.cpp -o /tmp/oxce-research
node tools/oxce-native/bridge.mjs /tmp/oxce-research --smoke
node tools/oxce-native/bridge.mjs /tmp/oxce-research STR_OGRE_RECRUITMENT initial.json
```

initial.json is an explicit scenario, e.g. {"items":{"STR_REBEL_BRUTE":1},"researched":[],"disabled":[],"baseFunctions":[],"activeResearch":[]}. It is not a verified X-Piratez campaign start. The bridge reads the existing v.o2 index and checks source hashes. Results are native research-only witnesses, not certified careers. Do not replace the canonical site pack with these results until full game state, events, stock, original action preservation and equivalent chronology are integrated. The destination remains the existing research and soldier pages / canonical normalized pack, not a parallel public website.
