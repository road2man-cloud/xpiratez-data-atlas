// Explicit priority research routes, sharing canonical step storage.
// checkpoint: true refers to an exact existing prefixIndex entry; replay remains authoritative.
// anchor + suffix: manually composed new conditional actions, not replay-certified.
export const PRIORITY_RESEARCH_PREFIXES = {
  "STR_POLTERGEIST_EMBODIMENT": {
    "source": "STR_FORMER_ZOMBIE_TRAIT",
    "end": 361
  },
  "STR_GLAMOUR": {
    "source": "STR_THE_GREAT_CAUSE",
    "end": 4
  },
  "STR_PEREGRINES": {
    "source": "STR_ABDUCTOR_BLUEPRINT",
    "end": 5
  },
  "STR_ART_OF_TROUNCING": {
    "source": "STR_CAT_WAYS",
    "end": 211
  },
  "STR_BASIC_FIREARMS_TRAINING": {
    "source": "STR_PARIAH_TRAINING",
    "end": 28
  },
  "STR_BOOT_CAMP_TRAINING": {
    "source": "STR_MILITARY_DRILL_TRAINING",
    "end": 157
  },
  "STR_BRIDES_TO_THE_QUEEN": {
    "source": "STR_PSI_EXCESS",
    "end": 460
  },
  "STR_CENOBITE_TRAINING": {
    "source": "STR_REALM_OF_VOID",
    "end": 363
  },
  "STR_CHARMY_DANCE_TRAINING": {
    "source": "STR_NINJA_ENDURING",
    "end": 293
  },
  "STR_GLADIATOR_TRAINING": {
    "source": "STR_BEASTMEN_TAMING",
    "end": 154
  },
  "STR_GUN_KATA_TRAINING": {
    "source": "STR_ARMS_AUTHORITY",
    "end": 375
  },
  "STR_HERBALIST_TRAINING": {
    "source": "STR_MEDI_KIT",
    "end": 293
  },
  "STR_HOLY_WARRIORS": {
    "source": "STR_SQUIRE",
    "end": 111
  },
  "STR_NEKO_BODYBUILDER_TRAINING": {
    "source": "STR_ORANGE_ROBE",
    "end": 191
  },
  "STR_PEASANT_MILITIA": {
    "source": "STR_THE_GREAT_CAUSE",
    "end": 91
  },
  "STR_PEOPLES_ARMY_PREQ": {
    "source": "STR_THE_GREAT_CAUSE",
    "end": 118
  },
  "STR_PERSONAL_ATTENTION": {
    "source": "STR_MISSION_SMUGGLING",
    "end": 127
  },
  "STR_SIVALINGA_RESURRECTION": {
    "source": "STR_LIFTER",
    "end": 56
  },
  "STR_SLEEPING_BEAUTY_PROJECT": {
    "source": "STR_IV_STAND",
    "end": 77
  },
  "STR_CATGIRL_VICTIM": {
    "source": "STR_HONORED_WARRIOR_TRAINING",
    "end": 4,
    "checkpoint": true
  },
  "STR_GLAMOUR_RECRUITMENT": {
    "source": "STR_NINJA_ENDURING",
    "end": 200,
    "checkpoint": true
  },
  "STR_SOLDIER_V_RECRUITMENT": {
    "source": "STR_NINJA_JETBIKES",
    "end": 263,
    "checkpoint": true
  },
  "STR_TURANIAN_UBER_RECRUITMENT": {
    "source": "STR_DREAMLINK_TRAINING",
    "end": 81,
    "checkpoint": true
  },
  "STR_ELEMENTALISTA": {
    "source": "STR_SEER",
    "end": 495,
    "checkpoint": true
  },
  "STR_HIGH_MAGOS": {
    "source": "STR_SEER",
    "end": 495,
    "checkpoint": true
  },
  "STR_PSI_INITIATION": {
    "source": "STR_DREAMLINK_TRAINING",
    "end": 70,
    "checkpoint": true
  },
  "STR_SARGEANT_TRAINING": {
    "source": "STR_OFFICER_TRAINING",
    "end": 134,
    "checkpoint": true
  },
  "STR_SHAKEUP_CEREMONY": {
    "source": "STR_FROG_INTERCEPTOR",
    "end": 74,
    "checkpoint": true
  },
  "STR_XENOMANCER": {
    "source": "STR_SEER",
    "end": 495,
    "checkpoint": true
  },
  "STR_HERO_RED_TRAINING": {
    "source": "STR_VIP_CLUB",
    "end": 401,
    "anchor": {
      "type": "research",
      "id": "STR_MISSION_SET_THE_WORLD_ON_FIRE"
    },
    "suffix": [
      {
        "type": "eventResearch",
        "event": "STR_KNOCK_KNOCK_PENITENT",
        "script": "STR_KNOCK_KNOCK_0",
        "research": "STR_HERO",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_HERO_RED_TRAINING"
      }
    ]
  },
  "STR_HERO_GREEN_TRAINING": {
    "source": "STR_ZOMBIFICATION",
    "end": 400,
    "anchor": {
      "type": "freeResearch",
      "source": "STR_ZOMBIE_MEDICINE",
      "research": "STR_ZOMBIE_COCKTAIL",
      "assumeOutcome": false
    },
    "suffix": [
      {
        "type": "repeatResearch",
        "id": "STR_CODEX_GREEN",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_CODEX_GREEN",
        "research": "STR_GODS_E3",
        "assumeOutcome": true
      },
      {
        "type": "eventResearch",
        "event": "STR_KNOCK_KNOCK_PENITENT",
        "script": "STR_KNOCK_KNOCK_0",
        "research": "STR_HERO",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_HERO_GREEN_TRAINING"
      }
    ]
  },
  "STR_HERO_GOLD_TRAINING": {
    "source": "STR_PSI_EXCESS",
    "end": 458,
    "anchor": {
      "type": "eventResearch",
      "event": "STR_CODEX_GOLD_AWAKENS",
      "script": "STR_CODEX_GOLD_AWAKENS",
      "research": "STR_CODEX_GOLD_AWAKENED",
      "assumeOutcome": true
    },
    "suffix": [
      {
        "type": "repeatResearch",
        "id": "STR_CODEX_GOLD",
        "assumeAvailability": true
      },
      {
        "type": "freeResearch",
        "source": "STR_CODEX_GOLD",
        "research": "STR_GODS_E1",
        "assumeOutcome": true
      },
      {
        "type": "externalInputs",
        "items": {
          "STR_DOOM_HUMAN_CORPSE": 1
        },
        "functions": [],
        "funds": 0,
        "reason": "연구 표본의 외부 확보 가정: STR_DOOM_HUMAN_CORPSE",
        "assumption": true
      },
      {
        "type": "research",
        "id": "STR_DOOM_HUMAN_CORPSE"
      },
      {
        "type": "eventResearch",
        "event": "STR_KNOCK_KNOCK_PENITENT",
        "script": "STR_KNOCK_KNOCK_0",
        "research": "STR_HERO",
        "assumeOutcome": true
      },
      {
        "type": "research",
        "id": "STR_HERO_GOLD_TRAINING"
      }
    ]
  }
};
