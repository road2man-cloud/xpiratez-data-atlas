// Compact incremental records for the existing normalized career replay. All entries must pass the same current replay and original-action admission checks; no final certification is stored here.
export const directCareerMetadata = 'a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
export const directCareerRows = {
  "alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0": {
    "hash": "3932186a8055f5ea5cb55e53a3f9f7eabd363ffcbdb79148d59ecfeb08fc2fbc",
    "origin": "event:STR_START_COUNTRY_NIGERIA_EVENT",
    "body": "STR_SOLDIER_SLAVE",
    "order": [
      "STR_BASIC_FIREARMS_TRAINING",
      "STR_PROUD_WARRIOR",
      "STR_GLADIATOR_TRAINING",
      "STR_ASSIGN_STASIS_POD"
    ],
    "kind": "repaired",
    "actions": [
      {
        "type": "recruit",
        "soldier": "origin",
        "profile": "event:STR_START_COUNTRY_NIGERIA_EVENT",
        "band": "min",
        "script": "STR_START_COUNTRY_NIGERIA_EVENT",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_RECRUIT_PEASANTS"
      },
      {
        "type": "research",
        "id": "STR_UBER_WHEAT"
      },
      {
        "type": "eventResearch",
        "event": "STR_CAPTAIN_PERSONALITY_TEST",
        "script": "STR_CAPTAIN_PERSONALITY_TEST",
        "research": "STR_CAPTAIN_PERSONALITY_TEST",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_CAPTAIN_JACKASS"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_CODEX_GOLD": 1
        },
        "functions": [
          "CPU"
        ],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_CODEX_GOLD",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_CODEX_GOLD"
      },
      {
        "type": "freeResearch",
        "source": "STR_CODEX_GOLD",
        "research": "STR_SHADOW_PLOT",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_JACKSTOWN_SCOUTING"
      },
      {
        "type": "freeResearch",
        "source": "STR_JACKSTOWN_SCOUTING",
        "research": "CIV_ARMOR_LOKNAR_1",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_WAT_DO"
      },
      {
        "type": "research",
        "id": "STR_LOOT_DISTRIBUTION"
      },
      {
        "type": "research",
        "id": "STR_RECRUITMENT"
      },
      {
        "type": "freeResearch",
        "source": "STR_RECRUITMENT",
        "research": "STR_DIVERGING_PATHS",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_GALS_ARE_SUPERIOR_PREQ"
      },
      {
        "type": "conditionalCapGrowth",
        "soldier": "origin",
        "assumption": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_COLT45": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_COLT45",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_COLT45"
      },
      {
        "type": "research",
        "id": "STR_PISTOLS_SUMMARY"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ASMG": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ASMG",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_ASMG"
      },
      {
        "type": "research",
        "id": "STR_SMGS_SUMMARY"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_AUTO_RIFLE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_AUTO_RIFLE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_AUTO_RIFLE"
      },
      {
        "type": "research",
        "id": "STR_RIFLES_SUMMARY"
      },
      {
        "type": "research",
        "id": "STR_PIRATE_STYLE"
      },
      {
        "type": "research",
        "id": "STR_KULTUR"
      },
      {
        "type": "research",
        "id": "STR_SURVIVAL"
      },
      {
        "type": "research",
        "id": "STR_BASIC_FIREARMS_TRAINING"
      },
      {
        "type": "freeResearch",
        "source": "STR_BASIC_FIREARMS_TRAINING",
        "research": "STR_TRAININGS",
        "assumeOutcome": false
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [],
        "funds": 5000,
        "reason": "Conditional growth continuation STR_BASIC_FIREARMS_TRAINING",
        "assumption": true
      },
      {
        "type": "transform",
        "soldier": "origin",
        "transform": "STR_BASIC_FIREARMS_TRAINING"
      },
      {
        "type": "research",
        "id": "STR_BOW_H"
      },
      {
        "type": "research",
        "id": "STR_BOWS_SUMMARY"
      },
      {
        "type": "research",
        "id": "STR_VIOLENCE"
      },
      {
        "type": "research",
        "id": "STR_MELEE_SUMMARY"
      },
      {
        "type": "research",
        "id": "STR_PRIMITIVE_WEAPONS"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SKULL": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SKULL",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SKULL"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_BIG_BONE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_BIG_BONE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_BIG_BONE"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SHAMBLER_CORPSE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SHAMBLER_CORPSE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SHAMBLER_CORPSE"
      },
      {
        "type": "research",
        "id": "STR_WARRIOR_CULTURE"
      },
      {
        "type": "freeResearch",
        "source": "STR_WARRIOR_CULTURE",
        "research": "STR_PROUD_WARRIOR",
        "assumeOutcome": false
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_GLAMOUR": 25
        },
        "functions": [],
        "funds": 5000,
        "reason": "Conditional growth continuation STR_PROUD_WARRIOR",
        "assumption": true
      },
      {
        "type": "transform",
        "soldier": "origin",
        "transform": "STR_PROUD_WARRIOR"
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "LIB"
        ],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_GLADIATOR_TRAINING",
        "assumption": true
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "CULT"
        ],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SALVAGE",
        "assumption": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_COUNSELLOR": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_COUNSELLOR",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_ACADEMY_COUNSELLOR"
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_COUNSELLOR",
        "research": "STR_PORN",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_ALIEN_ORIGINS"
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "SHOP"
        ],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_INSPECT_MACHINERY",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_INSPECT_MACHINERY"
      },
      {
        "type": "freeResearch",
        "source": "STR_INSPECT_MACHINERY",
        "research": "STR_WELL",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_FARMING"
      },
      {
        "type": "research",
        "id": "STR_CUNNING"
      },
      {
        "type": "freeResearch",
        "source": "STR_CUNNING",
        "research": "STR_GROG_BARREL",
        "assumeOutcome": false
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_GLAMOUR": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_GLAMOUR",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_GLAMOUR"
      },
      {
        "type": "research",
        "id": "STR_SALVAGE"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SLAVE_GLADIATRIX": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SLAVE_GLADIATRIX",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SLAVE_GLADIATRIX"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_BOUNTY_HUNTING_PRIZE_MARTIAL_ARTS"
      },
      {
        "type": "research",
        "id": "STR_WEIRDNESS"
      },
      {
        "type": "freeResearch",
        "source": "STR_WEIRDNESS",
        "research": "STR_LABORATORY",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_MUTANT_ABILITIES"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SECTOID_MEDIC": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SECTOID_MEDIC",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SECTOID_MEDIC"
      },
      {
        "type": "freeResearch",
        "source": "STR_SECTOID_MEDIC",
        "research": "STR_OLD_BOOKS",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_MUTANT_ORIGINS"
      },
      {
        "type": "research",
        "id": "STR_SOLDIER_TYPE_BASIC"
      },
      {
        "type": "research",
        "id": "STR_GYMNASTICS"
      },
      {
        "type": "freeResearch",
        "source": "STR_GYMNASTICS",
        "research": "STR_GYM_OUTFIT",
        "assumeOutcome": false
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_DAMSEL_VICTIM": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_DAMSEL_VICTIM",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_DAMSEL_VICTIM"
      },
      {
        "type": "freeResearch",
        "source": "STR_DAMSEL_VICTIM",
        "research": "STR_CUISINE",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_HARDWARE_SHOPPING"
      },
      {
        "type": "research",
        "id": "STR_SCHOOLING_1"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_COUNSELLOR": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_COUNSELLOR",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_ACADEMY_COUNSELLOR",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_COUNSELLOR",
        "research": "STR_MEDICAL_SUPPLIES",
        "assumeOutcome": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_COUNSELLOR": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_COUNSELLOR",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_ACADEMY_COUNSELLOR",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_COUNSELLOR",
        "research": "STR_SECTOWEED",
        "assumeOutcome": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SECTOID_MEDIC": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SECTOID_MEDIC",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_SECTOID_MEDIC",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_SECTOID_MEDIC",
        "research": "STR_CRACK",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_THE_PHARMACIST"
      },
      {
        "type": "research",
        "id": "STR_MEDICINE"
      },
      {
        "type": "research",
        "id": "STR_GYM_ADVANCE"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SLAVE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SLAVE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SLAVE"
      },
      {
        "type": "research",
        "id": "STR_SLAVE_SOLDIERS"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_GUILD_CORPSE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_GUILD_CORPSE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_GUILD_CORPSE"
      },
      {
        "type": "research",
        "id": "STR_SMITHING"
      },
      {
        "type": "research",
        "id": "STR_GUN_SHOPPING"
      },
      {
        "type": "research",
        "id": "STR_CONTACT_GENERAL_SUPPLIES"
      },
      {
        "type": "research",
        "id": "STR_PRIMITIVE_WEAPONS_2"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_SUPER_STAPLER": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SUPER_STAPLER",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_SUPER_STAPLER"
      },
      {
        "type": "research",
        "id": "STR_DURATHREAD_WORKING"
      },
      {
        "type": "research",
        "id": "STR_PIROMAN_ARMOR"
      },
      {
        "type": "research",
        "id": "STR_EXPLORE_TUNNELS"
      },
      {
        "type": "research",
        "id": "STR_EXCAVATION"
      },
      {
        "type": "research",
        "id": "STR_DOGE_PROCUREMENT"
      },
      {
        "type": "research",
        "id": "STR_ANIMAL_TAMING"
      },
      {
        "type": "research",
        "id": "STR_BEAST_DEN"
      },
      {
        "type": "research",
        "id": "STR_GLADIATOR_TRAINING"
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "DEN"
        ],
        "funds": 25000,
        "reason": "Conditional growth continuation STR_GLADIATOR_TRAINING",
        "assumption": true
      },
      {
        "type": "transform",
        "soldier": "origin",
        "transform": "STR_GLADIATOR_TRAINING"
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "MED"
        ],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_SLEEPING_BEAUTY_PROJECT",
        "assumption": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_COUNSELLOR": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_COUNSELLOR",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_ACADEMY_COUNSELLOR",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_COUNSELLOR",
        "research": "STR_ALIEN_HABITAT",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_MED_BAY"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_SCIENTIST": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_SCIENTIST",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_ACADEMY_SCIENTIST"
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_SCIENTIST",
        "research": "STR_VESSEL_LABSHIP_BLUEPRINT",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_CONTACT_BUILDERS"
      },
      {
        "type": "research",
        "id": "STR_BASIC_INCENDIARIES"
      },
      {
        "type": "research",
        "id": "STR_FLINTLOCKS_PRODUCTION"
      },
      {
        "type": "research",
        "id": "STR_SCI_REP"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ACADEMY_SCIENTIST": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본·기지 기능: STR_ACADEMY_SCIENTIST",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_ACADEMY_SCIENTIST",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_ACADEMY_SCIENTIST",
        "research": "STR_WRENCH",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_STEAM_POWER"
      },
      {
        "type": "research",
        "id": "STR_WORKSHOP"
      },
      {
        "type": "research",
        "id": "STR_ENGINEER_PLUS"
      },
      {
        "type": "research",
        "id": "STR_PROTECTIVE_GEAR"
      },
      {
        "type": "research",
        "id": "STR_PATIENT_OUTFIT"
      },
      {
        "type": "research",
        "id": "STR_SLEEPING_BEAUTY_PROJECT"
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_ALIEN_HABITAT": 1
        },
        "functions": [],
        "funds": 1000,
        "reason": "Conditional growth continuation STR_ASSIGN_STASIS_POD",
        "assumption": true
      },
      {
        "type": "transform",
        "soldier": "origin",
        "transform": "STR_ASSIGN_STASIS_POD"
      },
      {
        "type": "research",
        "id": "STR_NEPOTISM"
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [],
        "funds": 100000,
        "reason": "Conditional growth continuation STR_NEPOTISM",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_CONTACT_TIGER_TRANSPORT"
      },
      {
        "type": "research",
        "id": "STR_CADILLAC"
      },
      {
        "type": "research",
        "id": "STR_BIG_BIRD"
      },
      {
        "type": "research",
        "id": "STR_EXPEDITIONS"
      },
      {
        "type": "research",
        "id": "STR_QUESTION_OF_DRILL"
      },
      {
        "type": "research",
        "id": "STR_PARTY"
      },
      {
        "type": "freeResearch",
        "source": "STR_PARTY",
        "research": "CIVILIAN_YOUNG_UBER",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_CAMOUFLAGE"
      },
      {
        "type": "freeResearch",
        "source": "STR_CAMOUFLAGE",
        "research": "STR_CAMO_PAINT",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_SKINNING"
      },
      {
        "type": "research",
        "id": "STR_MONSTER_HUNT"
      },
      {
        "type": "research",
        "id": "STR_CRAFT_WEAPONS_SUMMARY"
      },
      {
        "type": "freeResearch",
        "source": "STR_CRAFT_WEAPONS_SUMMARY",
        "research": "STR_CRAFT_PIR_CANNON_UC",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_CRAFT_AUXILARY_SYSTEMS"
      },
      {
        "type": "freeResearch",
        "source": "STR_CRAFT_AUXILARY_SYSTEMS",
        "research": "STR_CRAFT_BATTERY_PACK",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_HUMVEE"
      },
      {
        "type": "research",
        "id": "STR_ARMORED_CORSET"
      },
      {
        "type": "research",
        "id": "STR_FIRST_AID_KIT_SMALL"
      },
      {
        "type": "research",
        "id": "STR_ANIMAL_RIDING"
      },
      {
        "type": "research",
        "id": "STR_BOW_QUIVER_STUN"
      },
      {
        "type": "advanceMonth",
        "month": 1
      },
      {
        "type": "eventResearch",
        "event": "STR_CAPTAINS_RANK_01",
        "script": "STR_CAPTAINS_RANK_01",
        "research": "STR_CAPTAINS_RANK_01",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_LOKNAR_RECRUITMENT"
      },
      {
        "type": "research",
        "id": "STR_LOKNAR_ORIGINS"
      },
      {
        "type": "research",
        "id": "STR_UNDERGROUND_HUNTING"
      },
      {
        "type": "research",
        "id": "STR_UNDERGROUND_MISSIONS"
      },
      {
        "type": "freeResearch",
        "source": "STR_UNDERGROUND_MISSIONS",
        "research": "STR_UNDERGROUND_ANOMALY",
        "assumeOutcome": false
      },
      {
        "type": "advanceMonth",
        "month": 2
      },
      {
        "type": "eventResearch",
        "event": "STR_CAPTAINS_RANK_02",
        "script": "STR_CAPTAINS_RANK_02",
        "research": "STR_CAPTAINS_RANK_02",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_SMALL_RADAR_SYSTEM"
      },
      {
        "type": "research",
        "id": "STR_COMMUNICATIONS"
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_HUMAN_MALE_3",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_MALE_3",
        "research": "STR_GOVT_CORPSE",
        "assumeOutcome": true
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_2",
        "research": "STR_HUMAN_CLERK",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_CLERK",
        "research": "STR_PADD",
        "assumeOutcome": true
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_3",
        "research": "STR_SMUGGLER_ENGINEER",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_SMUGGLER_ENGINEER",
        "research": "STR_STUN_BATON",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_BOUNTY_HUNTING"
      },
      {
        "type": "eventItem",
        "event": "STR_BLACKMARCH_GNOME_EVENT",
        "script": "STR_BLACKMARCH_GNOME_EVENT_1",
        "assumeOutcome": true
      },
      {
        "type": "collectItemReward",
        "sourceType": "event",
        "source": "STR_BLACKMARCH_GNOME_EVENT",
        "sourceIndex": 177,
        "script": "STR_BLACKMARCH_GNOME_EVENT_1",
        "receiptKey": "event:STR_BLACKMARCH_GNOME_EVENT",
        "assumeDelivery": true
      },
      {
        "type": "research",
        "id": "STR_GNOME"
      },
      {
        "type": "freeResearch",
        "source": "STR_GNOME",
        "research": "STR_SHADOWS",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_SOLDIER_TYPE_GNOME"
      },
      {
        "type": "repeatResearch",
        "id": "STR_GNOME",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_GNOME",
        "research": "STR_SC_WIRE",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_PERSONAL_LABS"
      },
      {
        "type": "advanceMonth",
        "month": 4
      },
      {
        "type": "externalInputs",
        "items": {},
        "functions": [
          "LAB",
          "STUDY"
        ],
        "funds": 0,
        "reason": "개인 연구실 STR_PERSONAL_LABS 건설 완료 가정: 원본 건설비 $950000·28일·CPU 필요. 기존 자금 외 건설비 조달/지출 및 유지비는 재생 미모델링",
        "assumption": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_GNOME",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_GNOME",
        "research": "STR_SCHOOL_BOOKS_ITEM",
        "assumeOutcome": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_GNOME",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_GNOME",
        "research": "STR_CHOCOLATE",
        "assumeOutcome": true
      },
      {
        "type": "manufacture",
        "item": "STR_DATA_DISK_B",
        "recipe": "STR_GNOME_RECRUITMENT",
        "count": 1
      },
      {
        "type": "research",
        "id": "STR_DATA_DISK_B"
      },
      {
        "type": "freeResearch",
        "source": "STR_DATA_DISK_B",
        "research": "STR_ACADEMY_CORPSE",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_BASIC_ELECTRONICS"
      },
      {
        "type": "research",
        "id": "STR_HIDEOUT_DETECTOR"
      },
      {
        "type": "research",
        "id": "STR_CONTACT_CAR_THIEVES"
      },
      {
        "type": "research",
        "id": "STR_DATA_MINING"
      },
      {
        "type": "research",
        "id": "STR_MESS_HALL"
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_HUMAN_MALE_3",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_MALE_3",
        "research": "STR_MONEY_PURSE",
        "assumeOutcome": true
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_2",
        "research": "STR_HUMAN_CLERK",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_CLERK",
        "research": "STR_CASH_BAG",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_GAMBLING"
      },
      {
        "type": "freeResearch",
        "source": "STR_GAMBLING",
        "research": "STR_TROPHY_TARGET_50_JACK",
        "assumeOutcome": false
      },
      {
        "type": "research",
        "id": "STR_GNOME_TECH"
      },
      {
        "type": "research",
        "id": "STR_LARGE_RADAR_SYSTEM"
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_3",
        "research": "STR_SMUGGLER_ENGINEER",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_SMUGGLER_ENGINEER",
        "research": "STR_ELECTRONIC_PIECES",
        "assumeOutcome": true
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_SMUGGLER_ENGINEER",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_SMUGGLER_ENGINEER",
        "research": "STR_UFO_NAVIGATION",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_OPTRONICS_BASICS"
      },
      {
        "type": "research",
        "id": "STR_TACTICS"
      },
      {
        "type": "research",
        "id": "STR_NIGHT_OPS_ARMOR"
      },
      {
        "type": "research",
        "id": "STR_LIBRARY"
      },
      {
        "type": "research",
        "id": "STR_SCHOOLING_2"
      },
      {
        "type": "research",
        "id": "STR_OPTRONICS"
      },
      {
        "type": "research",
        "id": "STR_SEA_TRANSPORT"
      },
      {
        "type": "research",
        "id": "STR_LOGISTICS"
      },
      {
        "type": "advanceMonth",
        "month": 5
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_HUMAN_MALE_3",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_MALE_3",
        "research": "STR_VODKA",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 6
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_2",
        "research": "STR_HUMAN_CLERK",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_CLERK",
        "research": "STR_BEER",
        "assumeOutcome": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_DATA_DISK_B",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_DATA_DISK_B",
        "research": "STR_BIKINI",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_SOCIALIZING"
      },
      {
        "type": "freeResearch",
        "source": "STR_SOCIALIZING",
        "research": "STR_BEASTMEN",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 7
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_HUMAN_MALE_3",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_MALE_3",
        "research": "STR_HUMANS",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_PIRATEZ_HIERARCHY"
      },
      {
        "type": "advanceMonth",
        "month": 8
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_3",
        "research": "STR_SMUGGLER_ENGINEER",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_SMUGGLER_ENGINEER",
        "research": "STR_LAPUTA",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 9
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_MELON",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 10
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_2",
        "research": "STR_EGGPLANT",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 11
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_3",
        "research": "STR_BANANAS",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 12
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_PUMPKIN",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 13
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_2",
        "research": "STR_RED_PEPPER",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 14
      },
      {
        "type": "eventResearch",
        "event": "STR_COOKING_EVENT_RECIPES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_3",
        "research": "STR_GRAPES",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 15
      },
      {
        "type": "eventResearch",
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "script": "STR_CAPTAIN_GOLD_EVENTS_1",
        "research": "STR_HUMAN_MALE_3",
        "assumeOutcome": true
      },
      {
        "type": "freeResearch",
        "source": "STR_HUMAN_MALE_3",
        "research": "STR_ORANGE",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 16
      },
      {
        "type": "eventResearch",
        "event": "STR_GNOME_TECH_EVENT",
        "script": "STR_GNOME_TECH_EVENT",
        "research": "STR_ALIEN_ALLOYS",
        "assumeOutcome": true
      },
      {
        "type": "repeatResearch",
        "id": "STR_DATA_DISK_B",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_DATA_DISK_B",
        "research": "STR_ADVANCED_WEAPONS",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 17
      },
      {
        "type": "eventResearch",
        "event": "STR_GNOME_TECH_EVENT",
        "script": "STR_GNOME_TECH_EVENT",
        "research": "STR_PARTS_LASER_CRYSTAL",
        "assumeOutcome": true
      },
      {
        "type": "advanceMonth",
        "month": 18
      },
      {
        "type": "eventResearch",
        "event": "STR_GNOME_TECH_EVENT",
        "script": "STR_GNOME_TECH_EVENT",
        "research": "STR_PARTS_LASER_LENS",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_WE_NEED_CRAFT_WEAPONS"
      },
      {
        "type": "research",
        "id": "STR_BALLISTICS"
      },
      {
        "type": "research",
        "id": "STR_ENGINE_OVERCHARGER"
      },
      {
        "type": "research",
        "id": "STR_HYPERWAVES"
      },
      {
        "type": "research",
        "id": "STR_CRAFT_COMBAT_RADAR"
      },
      {
        "type": "research",
        "id": "STR_ENGINE_NITRO"
      },
      {
        "type": "research",
        "id": "STR_CHEM_FUEL_TANK"
      },
      {
        "type": "research",
        "id": "STR_HULL_REINFORCEMENT_BASIC"
      },
      {
        "type": "research",
        "id": "STR_IRRADIATOR_TOWER"
      },
      {
        "type": "research",
        "id": "STR_GENERAL_STORES_LARGE"
      },
      {
        "type": "research",
        "id": "STR_ESTABLISHING_HIDEOUTS"
      },
      {
        "type": "research",
        "id": "STR_TREASURE_HUNTING"
      },
      {
        "type": "research",
        "id": "STR_HUEY"
      },
      {
        "type": "research",
        "id": "STR_LITTLE_BIRD_ASSEMBLY"
      },
      {
        "type": "research",
        "id": "STR_BIKES"
      },
      {
        "type": "research",
        "id": "STR_BASIC_ARMOR"
      },
      {
        "type": "research",
        "id": "STR_LEATHER_ARMOR"
      },
      {
        "type": "research",
        "id": "STR_MEDIPACK"
      },
      {
        "type": "research",
        "id": "STR_TECH_KNIFE"
      },
      {
        "type": "research",
        "id": "STR_OLD_EARTH_VOODOO"
      },
      {
        "type": "research",
        "id": "STR_RAIDER_CORPSE"
      },
      {
        "type": "research",
        "id": "STR_INTERSTELLAR_TRAVEL_SUMMARY"
      },
      {
        "type": "research",
        "id": "STR_LOKNAR_EXAMINATION"
      },
      {
        "type": "research",
        "id": "STR_MISSION_GUILD_OUTPOST"
      },
      {
        "type": "research",
        "id": "STR_TRAP_ROOM"
      },
      {
        "type": "research",
        "id": "STR_BLACKMAIL"
      },
      {
        "type": "research",
        "id": "STR_MILITARIZING_GNOMES"
      },
      {
        "type": "research",
        "id": "STR_SOLDIER_M_RECRUITMENT"
      },
      {
        "type": "research",
        "id": "STR_SOLDIER_TYPE_SS"
      },
      {
        "type": "research",
        "id": "STR_SOLDIER_TYPE_PEA"
      },
      {
        "type": "research",
        "id": "STR_GNOME_EXPERIMENT_OUTFIT"
      },
      {
        "type": "research",
        "id": "STR_HEATVISION"
      },
      {
        "type": "research",
        "id": "STR_CHROMATIC_PSYCHOLOGY"
      },
      {
        "type": "research",
        "id": "STR_ARISTOCRACY"
      },
      {
        "type": "research",
        "id": "STR_TIGER_TOURS"
      }
    ],
    "repairChanges": [
      {
        "kind": "moved",
        "id": "STR_RECRUIT_PEASANTS",
        "from": 51,
        "before": 1,
        "reason": "initial-primary-research"
      },
      {
        "kind": "moved",
        "id": "STR_UBER_WHEAT",
        "from": 52,
        "before": 1,
        "reason": "root-replayed-after-peasant-research"
      },
      {
        "kind": "inserted",
        "id": "STR_CONTACT_TIGER_TRANSPORT",
        "reason": "source-bound-forward-extension",
        "sourceNode": 5
      },
      {
        "kind": "inserted",
        "id": "STR_CADILLAC",
        "reason": "source-bound-forward-extension",
        "sourceNode": 6
      },
      {
        "kind": "inserted",
        "id": "STR_BIG_BIRD",
        "reason": "source-bound-forward-extension",
        "sourceNode": 7
      },
      {
        "kind": "inserted",
        "id": "STR_EXPEDITIONS",
        "reason": "source-bound-forward-extension",
        "sourceNode": 18
      },
      {
        "kind": "inserted",
        "id": "STR_QUESTION_OF_DRILL",
        "reason": "source-bound-forward-extension",
        "sourceNode": 21
      },
      {
        "kind": "inserted",
        "id": "STR_PARTY",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "CIVILIAN_YOUNG_UBER",
        "reason": "common-forward-replay-extension",
        "source": "STR_PARTY"
      },
      {
        "kind": "inserted",
        "id": "STR_CAMOUFLAGE",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CAMO_PAINT",
        "reason": "common-forward-replay-extension",
        "source": "STR_CAMOUFLAGE"
      },
      {
        "kind": "inserted",
        "id": "STR_SKINNING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_MONSTER_HUNT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CRAFT_WEAPONS_SUMMARY",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CRAFT_PIR_CANNON_UC",
        "reason": "common-forward-replay-extension",
        "source": "STR_CRAFT_WEAPONS_SUMMARY"
      },
      {
        "kind": "inserted",
        "id": "STR_CRAFT_AUXILARY_SYSTEMS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CRAFT_BATTERY_PACK",
        "reason": "common-forward-replay-extension",
        "source": "STR_CRAFT_AUXILARY_SYSTEMS"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMVEE",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ARMORED_CORSET",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_FIRST_AID_KIT_SMALL",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ANIMAL_RIDING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BOW_QUIVER_STUN",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 1,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CAPTAINS_RANK_01",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LOKNAR_RECRUITMENT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LOKNAR_ORIGINS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_UNDERGROUND_HUNTING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_UNDERGROUND_MISSIONS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_UNDERGROUND_ANOMALY",
        "reason": "common-forward-replay-extension",
        "source": "STR_UNDERGROUND_MISSIONS"
      },
      {
        "kind": "inserted",
        "month": 2,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CAPTAINS_RANK_02",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SMALL_RADAR_SYSTEM",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_COMMUNICATIONS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_MALE_3",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_GOVT_CORPSE",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_MALE_3"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_CLERK",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_PADD",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_CLERK"
      },
      {
        "kind": "inserted",
        "id": "STR_SMUGGLER_ENGINEER",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_STUN_BATON",
        "reason": "common-forward-replay-extension",
        "source": "STR_SMUGGLER_ENGINEER"
      },
      {
        "kind": "inserted",
        "id": "STR_BOUNTY_HUNTING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BLACKMARCH_GNOME_EVENT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BLACKMARCH_GNOME_EVENT",
        "reason": "common-forward-replay-extension",
        "source": "STR_BLACKMARCH_GNOME_EVENT"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SHADOWS",
        "reason": "common-forward-replay-extension",
        "source": "STR_GNOME"
      },
      {
        "kind": "inserted",
        "id": "STR_SOLDIER_TYPE_GNOME",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SC_WIRE",
        "reason": "common-forward-replay-extension",
        "source": "STR_GNOME"
      },
      {
        "kind": "inserted",
        "id": "STR_PERSONAL_LABS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 4,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "functions": [
          "LAB",
          "STUDY"
        ],
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME_RECRUITMENT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_DATA_DISK_B",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ACADEMY_CORPSE",
        "reason": "common-forward-replay-extension",
        "source": "STR_DATA_DISK_B"
      },
      {
        "kind": "inserted",
        "id": "STR_BASIC_ELECTRONICS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HIDEOUT_DETECTOR",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CONTACT_CAR_THIEVES",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_DATA_MINING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_MESS_HALL",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_MALE_3",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_MONEY_PURSE",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_MALE_3"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_CLERK",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_CASH_BAG",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_CLERK"
      },
      {
        "kind": "inserted",
        "id": "STR_GAMBLING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_TROPHY_TARGET_50_JACK",
        "reason": "common-forward-replay-extension",
        "source": "STR_GAMBLING"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME_TECH",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LARGE_RADAR_SYSTEM",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SMUGGLER_ENGINEER",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ELECTRONIC_PIECES",
        "reason": "common-forward-replay-extension",
        "source": "STR_SMUGGLER_ENGINEER"
      },
      {
        "kind": "inserted",
        "id": "STR_SMUGGLER_ENGINEER",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_UFO_NAVIGATION",
        "reason": "common-forward-replay-extension",
        "source": "STR_SMUGGLER_ENGINEER"
      },
      {
        "kind": "inserted",
        "id": "STR_OPTRONICS_BASICS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME",
        "reason": "common-forward-replay-extension",
        "beforeOriginalIndex": 187
      },
      {
        "kind": "inserted",
        "id": "STR_SCHOOL_BOOKS_ITEM",
        "reason": "common-forward-replay-extension",
        "source": "STR_GNOME",
        "beforeOriginalIndex": 187
      },
      {
        "kind": "inserted",
        "id": "STR_TACTICS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_NIGHT_OPS_ARMOR",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LIBRARY",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SCHOOLING_2",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_OPTRONICS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SEA_TRANSPORT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LOGISTICS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 5,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_MALE_3",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_VODKA",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_MALE_3"
      },
      {
        "kind": "inserted",
        "month": 6,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_CLERK",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BEER",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_CLERK"
      },
      {
        "kind": "inserted",
        "id": "STR_DATA_DISK_B",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BIKINI",
        "reason": "common-forward-replay-extension",
        "source": "STR_DATA_DISK_B"
      },
      {
        "kind": "inserted",
        "id": "STR_SOCIALIZING",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BEASTMEN",
        "reason": "common-forward-replay-extension",
        "source": "STR_SOCIALIZING"
      },
      {
        "kind": "inserted",
        "month": 7,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_MALE_3",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMANS",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_MALE_3"
      },
      {
        "kind": "inserted",
        "id": "STR_PIRATEZ_HIERARCHY",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 8,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_SMUGGLER_ENGINEER",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_LAPUTA",
        "reason": "common-forward-replay-extension",
        "source": "STR_SMUGGLER_ENGINEER"
      },
      {
        "kind": "inserted",
        "id": "STR_GNOME",
        "reason": "common-forward-replay-extension",
        "beforeOriginalIndex": 189
      },
      {
        "kind": "inserted",
        "id": "STR_CHOCOLATE",
        "reason": "common-forward-replay-extension",
        "source": "STR_GNOME",
        "beforeOriginalIndex": 189
      },
      {
        "kind": "inserted",
        "month": 9,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_MELON",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 10,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_EGGPLANT",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 11,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_BANANAS",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 12,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_PUMPKIN",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 13,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_RED_PEPPER",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 14,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_GRAPES",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "month": 15,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_HUMAN_MALE_3",
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ORANGE",
        "reason": "common-forward-replay-extension",
        "source": "STR_HUMAN_MALE_3"
      },
      {
        "kind": "inserted",
        "month": 16,
        "reason": "common-forward-replay-extension"
      },
      {
        "kind": "inserted",
        "id": "STR_ALIEN_ALLOYS",
        "reason": "common-forward-replay-extension"
      }
    ],
    "actualGameCertified": false,
    "finalAdmission": false,
    "completionUncertain": true,
    "sourceIndexBlob": "0520f8e511e2496b7ad1358b99ac07f039981d14",
    "scope": "DIRECT_PRIMARY_ROOT_REPAIR_AND_FORWARD_EXTENSION_CANDIDATE",
    "extensionEvidence": {
      "sourcePath": "public/research-v2/forward/generated/root-routes-batch-004.json",
      "sourceBlob": "cb6849d17a77d6c4d9e7e4f59413f1857e3c82d9",
      "root": "STR_RECRUIT_PEASANTS",
      "nodes": [
        1,
        5,
        6,
        7,
        18,
        21
      ],
      "sourceRulePath": "public/data/choice-research-gates.json",
      "sourceRuleBlob": "b100b757c1dfd7430e153b50ac133016b2f55514",
      "fullCareerReplayVerified": false,
      "actualGameCertified": false
    },
    "extensionReplay": {
      "sourceIndexBlob": "256b053b36e95e8eb0c73038662e722bb8b6449a",
      "sourceCommit": "4755bc471ee22d7452f27034b2c6a0b44f2ecb56",
      "baseActions": 253,
      "addedActions": 41,
      "replayedActions": 294,
      "conditionalReplay": true,
      "discoveredResearchCount": 377,
      "originalActiveResearchLost": 0,
      "pendingFree": false,
      "originEvidence": "acquisitionEventScripts projected from same modern index; not signed origin archive",
      "calendarVerified": false,
      "scoreVerified": false,
      "rankObligations": [
        {
          "id": "STR_CAPTAINS_RANK_01",
          "firstMonth": 1,
          "minScore": 2000,
          "scoreProven": false
        },
        {
          "id": "STR_CAPTAINS_RANK_02",
          "firstMonth": 2,
          "minScore": 3000,
          "scoreProven": false
        }
      ],
      "unresolvedGates": [
        {
          "id": "STR_CAPTAINS_RANK_03",
          "missing": [
            "STR_ANY_BASIC_TROPHY_UNLOCKED"
          ]
        },
        {
          "id": "STR_CAPTAINS_RANK_04",
          "missing": [
            "STR_NEWSPAPER",
            "STR_CAPTAINS_RANK_03"
          ]
        },
        {
          "id": "STR_SC_WIRE_USE",
          "missing": [
            "STR_LASER_KNOWLEDGE",
            "STR_TINKERING"
          ]
        },
        {
          "id": "STR_STUDY_ROOM",
          "missing": [
            "STR_ALCHEMY"
          ]
        },
        {
          "id": "STR_PERSUASION",
          "missing": [
            "STR_CEREMONY_DEP",
            "STR_MOST_COMMON_POWER",
            "STR_WENCH_OUTFIT",
            "STR_BOOK_OF_SERMONS"
          ]
        },
        {
          "id": "STR_TINKERING",
          "missing": [],
          "missingBaseFunctions": [
            "WORKS"
          ]
        },
        {
          "id": "STR_TROPHY_GAMBLER",
          "missingItem": "STR_TROPHY_GAMBLER",
          "deliverySourceUnindexed": true
        }
      ],
      "originalLedgerAdmissionVerified": false,
      "actualGameCertified": false,
      "finalAdmission": false,
      "sourceBoundSpecimenResearch": [
        "STR_GOVT_CORPSE",
        "STR_PADD",
        "STR_STUN_BATON",
        "STR_ACADEMY_CORPSE"
      ],
      "newExternalItemGrants": 0,
      "resolvedGates": [
        "STR_BASIC_ELECTRONICS",
        "STR_HIDEOUT_DETECTOR",
        "STR_CONTACT_CAR_THIEVES",
        "STR_DATA_MINING",
        "STR_SHADOWS",
        "STR_GAMBLING",
        "STR_TROPHY_TARGET_50_JACK",
        "STR_GNOME_TECH",
        "STR_LARGE_RADAR_SYSTEM",
        "STR_OPTRONICS_BASICS",
        "STR_SCHOOL_BOOKS_ITEM",
        "STR_SCHOOL_BOOKS",
        "STR_TACTICS",
        "STR_NIGHT_OPS_ARMOR",
        "STR_LIBRARY",
        "STR_SCHOOLING_2",
        "STR_OPTRONICS",
        "STR_SEA_TRANSPORT",
        "STR_LOGISTICS",
        "STR_VODKA",
        "STR_BEER",
        "STR_BIKINI",
        "STR_LINGERIE_DEP",
        "STR_SOCIALIZING",
        "STR_BEASTMEN",
        "STR_HUMANS",
        "STR_PIRATEZ_HIERARCHY",
        "STR_LAPUTA",
        "STR_MELON",
        "STR_EGGPLANT",
        "STR_BANANAS",
        "STR_PUMPKIN",
        "STR_RED_PEPPER",
        "STR_GRAPES",
        "STR_ORANGE",
        "STR_CHOCOLATE",
        "STR_TROPHY_GAMBLER_PREQ",
        "STR_ALIEN_ALLOYS",
        "AUX_GNOME_NEEDLE",
        "STR_ADVANCED_WEAPONS",
        "STR_ARISTOCRACY",
        "STR_BALLISTICS",
        "STR_BALLISTICS_ZZZ",
        "STR_BASIC_ARMOR",
        "STR_BIKES",
        "STR_BLACKMAIL",
        "STR_CHEM_FUEL_TANK",
        "STR_CHROMATIC_PSYCHOLOGY",
        "STR_CRAFT_COMBAT_RADAR",
        "STR_ENGINE_NITRO",
        "STR_ENGINE_OVERCHARGER",
        "STR_ESTABLISHING_HIDEOUTS",
        "STR_GENERAL_STORES_LARGE",
        "STR_GNOME_EXPERIMENT_OUTFIT",
        "STR_HEATVISION",
        "STR_HUEY",
        "STR_HULL_REINFORCEMENT_BASIC",
        "STR_HYPERWAVES",
        "STR_INTERSTELLAR_TRAVEL_SUMMARY",
        "STR_IRRADIATOR_TOWER",
        "STR_LEATHER_ARMOR",
        "STR_LITTLE_BIRD",
        "STR_LITTLE_BIRD_ASSEMBLY",
        "STR_LOKNAR_EXAMINATION",
        "STR_LOOTBOX_SCAVENGING",
        "STR_MEDIPACK",
        "STR_MILITARIZING_GNOMES",
        "STR_MISSION_GUILD_OUTPOST",
        "STR_OLD_AIRCRAFT_REPAIRED",
        "STR_OLD_EARTH_VOODOO",
        "STR_PARTS_LASER_CRYSTAL",
        "STR_PARTS_LASER_LENS",
        "STR_PERSONAL_ARMOR_PREQ",
        "STR_RAIDER_CORPSE",
        "STR_RECRUITMENT_DEP",
        "STR_SOLDIER_M_RECRUITMENT",
        "STR_SOLDIER_TYPE_PEA",
        "STR_SOLDIER_TYPE_SS",
        "STR_TECH_KNIFE",
        "STR_TIGER_TOURS",
        "STR_TRAP_ROOM",
        "STR_TREASURE_HUNTING",
        "STR_WE_NEED_CRAFT_WEAPONS"
      ],
      "facilityObligation": {
        "id": "STR_PERSONAL_LABS",
        "requires": [
          "CPU"
        ],
        "provides": [
          "LAB",
          "STUDY"
        ],
        "buildCost": 950000,
        "buildTimeDays": 28,
        "monthlyCost": 60000,
        "constructionProven": false,
        "costDebited": false
      },
      "eventObligation": {
        "id": "STR_BLACKMARCH_GNOME_EVENT",
        "script": "STR_BLACKMARCH_GNOME_EVENT_1",
        "country": "STR_GERMANY",
        "countryProven": false
      },
      "manufacture": {
        "id": "STR_GNOME_RECRUITMENT",
        "cost": 60000,
        "consumed": {
          "STR_GNOME": 1
        },
        "output": {
          "STR_DATA_DISK_B": 3
        },
        "remainingDisk": 0,
        "modeledFunds": 40000,
        "facilityConstructionNotIncluded": true
      },
      "repeatedEventObligations": {
        "event": "STR_GOLD_AT_SEANS_NEW_FACES",
        "addedOccurrences": 4,
        "calendarVerified": false,
        "randomOutcomesVerified": false,
        "sourceResearchAlreadyDiscovered": true,
        "latestAddedOccurrences": 4,
        "latestMonths": [
          5,
          6,
          7,
          8
        ]
      },
      "trophyDistinction": {
        "obtained": "STR_TROPHY_TARGET_50_JACK",
        "qualifiesForBasicTrophyGate": false,
        "requiredAlternatives": [
          "STR_TROPHY_GAMBLER",
          "STR_TROPHY_TARGET_150_JACK",
          "STR_TROPHY_TARGET_200_JACK",
          "STR_TROPHY_TARGET_50_MUTANT_ALLIANCE",
          "STR_TROPHY_TARGET_75_MUTANT_ALLIANCE"
        ]
      },
      "remainingDisk": 0,
      "forwardCoreBlob": "8971c9f22c509e947e3f801327d8f2987d2871f4",
      "schoolBookRepair": {
        "source": "STR_GNOME",
        "award": "STR_SCHOOL_BOOKS_ITEM",
        "lookup": "STR_SCHOOL_BOOKS",
        "insertBeforeOriginalIndex": 187,
        "retainedSpecimen": 1,
        "addedSpecimen": 0,
        "protectedBy": "STR_OLD_BOOKS",
        "freeAwardTickets": 91,
        "newlyClosedResearch": [
          "STR_GDX_190_PREQ"
        ],
        "preservedOriginalActions": 208,
        "actualGameCertified": false
      },
      "socializingExtension": {
        "firstMonth": 5,
        "lastMonth": 8,
        "eventOccurrences": 4,
        "calendarVerified": false,
        "randomOutcomesVerified": false,
        "source": "STR_DATA_DISK_B",
        "freeAward": "STR_BIKINI",
        "lookupGate": "STR_LINGERIE_DEP",
        "remainingDisk": 1,
        "freeAwardTickets": 512
      },
      "foodExtension": {
        "gnomeAward": "STR_CHOCOLATE",
        "beforeOriginalIndex": 189,
        "retainedSpecimen": 1,
        "freeAwardTickets": 90,
        "cookingEvent": "STR_COOKING_EVENT_RECIPES",
        "resultMode": "oneRandomResearch",
        "awards": [
          "STR_MELON",
          "STR_EGGPLANT",
          "STR_BANANAS",
          "STR_PUMPKIN",
          "STR_RED_PEPPER",
          "STR_GRAPES"
        ],
        "assumedMonths": [
          9,
          10,
          11,
          12,
          13,
          14
        ],
        "eventExecutionOddsPercent": 15,
        "orangeMonth": 15,
        "orangeAwardTickets": 48,
        "calendarVerified": false,
        "randomOutcomesVerified": false,
        "prerequisiteCompleted": true,
        "trophyItemReceived": false
      },
      "gnomeTechExtension": {
        "event": "STR_GNOME_TECH_EVENT",
        "award": "STR_ALIEN_ALLOYS",
        "assumedMonth": 16,
        "eventExecutionOddsPercent": 75,
        "randomOutcomesVerified": false
      },
      "sourceUncompressedIndexBlob": "270fd95ec03e1c8b64d6d538173afec6f86fb1ed",
      "technologyExtension": {
        "priorActionCount": 253,
        "priorDiscovered": 332,
        "addedActions": 41,
        "discoveredResearch": [
          "AUX_GNOME_NEEDLE",
          "STR_ADVANCED_WEAPONS",
          "STR_ARISTOCRACY",
          "STR_BALLISTICS",
          "STR_BALLISTICS_ZZZ",
          "STR_BASIC_ARMOR",
          "STR_BIKES",
          "STR_BLACKMAIL",
          "STR_CHEM_FUEL_TANK",
          "STR_CHROMATIC_PSYCHOLOGY",
          "STR_CRAFT_COMBAT_RADAR",
          "STR_ENGINE_NITRO",
          "STR_ENGINE_OVERCHARGER",
          "STR_ESTABLISHING_HIDEOUTS",
          "STR_GENERAL_STORES_LARGE",
          "STR_GNOME_EXPERIMENT_OUTFIT",
          "STR_HEATVISION",
          "STR_HUEY",
          "STR_HULL_REINFORCEMENT_BASIC",
          "STR_HYPERWAVES",
          "STR_INTERSTELLAR_TRAVEL_SUMMARY",
          "STR_IRRADIATOR_TOWER",
          "STR_LEATHER_ARMOR",
          "STR_LITTLE_BIRD",
          "STR_LITTLE_BIRD_ASSEMBLY",
          "STR_LOKNAR_EXAMINATION",
          "STR_LOOTBOX_SCAVENGING",
          "STR_MEDIPACK",
          "STR_MILITARIZING_GNOMES",
          "STR_MISSION_GUILD_OUTPOST",
          "STR_OLD_AIRCRAFT_REPAIRED",
          "STR_OLD_EARTH_VOODOO",
          "STR_PARTS_LASER_CRYSTAL",
          "STR_PARTS_LASER_LENS",
          "STR_PERSONAL_ARMOR_PREQ",
          "STR_RAIDER_CORPSE",
          "STR_RECRUITMENT_DEP",
          "STR_SOLDIER_M_RECRUITMENT",
          "STR_SOLDIER_TYPE_PEA",
          "STR_SOLDIER_TYPE_SS",
          "STR_TECH_KNIFE",
          "STR_TIGER_TOURS",
          "STR_TRAP_ROOM",
          "STR_TREASURE_HUNTING",
          "STR_WE_NEED_CRAFT_WEAPONS"
        ],
        "preservedOriginalActions": 253,
        "remainingDiskBefore": 1,
        "remainingDiskAfter": 0,
        "diskAward": "STR_ADVANCED_WEAPONS",
        "diskAwardTickets": 506,
        "gnomeEventAwards": [
          {
            "month": 17,
            "research": "STR_PARTS_LASER_CRYSTAL"
          },
          {
            "month": 18,
            "research": "STR_PARTS_LASER_LENS"
          }
        ],
        "calendarVerified": false,
        "randomOutcomesVerified": false,
        "newExternalItemGrants": 0,
        "sourceIndexBlob": "270fd95ec03e1c8b64d6d538173afec6f86fb1ed",
        "sourceCatalogBlob": "4e761bbc46bfe65d1743d468dc3a44c696f809b7",
        "replayCoreBlob": "8971c9f22c509e947e3f801327d8f2987d2871f4",
        "replayModules": 15,
        "finalAdmission": false
      }
    }
  }
};
