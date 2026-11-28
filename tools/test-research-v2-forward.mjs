import assert from 'node:assert/strict';
import {createForwardResearch} from '../public/research-v2/forward/core.mjs';
const sample=[
  {
    "id": "ROOT",
    "fields": {
      "cost": 10,
      "unlocks": [
        "B",
        "ZERO"
      ],
      "disables": [
        "RIVAL"
      ],
      "getOneFree": [
        "GIFT"
      ],
      "getOneFreeProtected": {
        "GUARD": [
          "PROTECTED"
        ]
      }
    }
  },
  {
    "id": "B",
    "fields": {
      "cost": 5,
      "dependencies": [
        "MISSING"
      ]
    }
  },
  {
    "id": "ZERO",
    "fields": {
      "cost": 0,
      "requires": [
        "ROOT"
      ]
    }
  },
  {
    "id": "LATE",
    "fields": {
      "cost": 4,
      "dependencies": [
        "B",
        "ZERO"
      ],
      "needItem": true,
      "neededItem": "SAMPLE",
      "requiresBaseFunc": [
        "LAB"
      ]
    }
  },
  {
    "id": "RIVAL",
    "fields": {
      "cost": 7
    }
  },
  {
    "id": "GIFT",
    "fields": {
      "cost": 9,
      "dependencies": [
        "OTHER"
      ]
    }
  },
  {
    "id": "GUARD",
    "fields": {
      "cost": 4
    }
  },
  {
    "id": "PROTECTED",
    "fields": {
      "cost": 1,
      "dependencies": [
        "OTHER"
      ]
    }
  },
  {
    "id": "NO_COST",
    "fields": {}
  },
  {
    "id": "REQ_POS",
    "fields": {
      "cost": 5,
      "requires": [
        "ROOT"
      ]
    }
  },
  {
    "id": "LOOK_SOURCE",
    "fields": {
      "cost": 8,
      "lookup": "LOOK"
    }
  },
  {
    "id": "LOOK",
    "fields": {
      "cost": 0
    }
  },
  {
    "id": "REOPEN",
    "fields": {
      "cost": 2,
      "reenables": [
        "RIVAL"
      ]
    }
  }
];
const g=createForwardResearch(sample);
const tests=[
  ["initial manual root",g=>g.evaluate({activeResearch:[]}).rows.find(r=>r.id==="ROOT").status==="manual-candidate"],
  ["unknown activity conditional",g=>g.evaluate().rows.find(r=>r.id==="ROOT").status==="manual-conditional"],
  ["explicit unlock bypasses dependencies",g=>g.evaluate({researched:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="B").status==="manual-candidate"],
  ["requires never manual",g=>g.evaluate({researched:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="REQ_POS").status==="automatic-conditional"],
  ["zero-cost automatic only",g=>g.evaluate({researched:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="ZERO").status==="automatic-conditional"],
  ["AND gate",g=>g.evaluate({researched:["B"],activeResearch:[]}).rows.find(r=>r.id==="LATE").status==="manual-blocked"],
  ["material and base function conditional",g=>g.evaluate({researched:["B","ZERO"],activeResearch:[]}).rows.find(r=>r.id==="LATE").status==="manual-conditional"],
  ["material and function known",g=>g.evaluate({researched:["B","ZERO"],activeResearch:[],items:{SAMPLE:1},baseFunctions:["LAB"]}).rows.find(r=>r.id==="LATE").status==="manual-candidate"],
  ["free not auto-granted",g=>g.evaluate({researched:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="GIFT").status==="manual-blocked"],
  ["protected free guard",g=>g.evaluate({researched:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="PROTECTED").grantSources[0].guardSatisfied===false],
  ["closed excludes manual",g=>g.evaluate({disabled:["RIVAL"],activeResearch:[]}).rows.find(r=>r.id==="RIVAL").status==="closed"],
  ["closed source not bypass",g=>g.evaluate({researched:["ROOT"],disabled:["ROOT"],activeResearch:[]}).rows.find(r=>r.id==="B").status==="manual-blocked"],
  ["missing cost not root",g=>g.evaluate({activeResearch:[]}).rows.find(r=>r.id==="NO_COST").status==="unknown-cost"],
  ["lookup not synthesized",g=>g.evaluate({researched:["LOOK_SOURCE"],activeResearch:[]}).rows.find(r=>r.id==="LOOK").status==="automatic-conditional"],
  ["delta newly open and closed",g=>{const d=g.delta({activeResearch:[]},{researched:["ROOT"],disabled:["RIVAL"],activeResearch:[]});return d.newManual.some(r=>r.id==="B")&&d.newlyClosed.some(r=>r.id==="RIVAL")&&!d.newlyCompleted.some(r=>r.id==="GIFT")}],
  ["reopened only on observation",g=>g.delta({disabled:["RIVAL"],activeResearch:[]},{activeResearch:[]}).reenabled.some(r=>r.id==="RIVAL")],
  ["invalid overlapping snapshot",g=>g.evaluate({researched:["ROOT"],disabled:["ROOT"]}).conflicts.includes("ROOT")],
  ["active blocks repeat",g=>g.evaluate({activeResearch:["ROOT"]}).rows.find(r=>r.id==="ROOT").status==="manual-blocked"]
];
for(const [name,fn] of tests){assert(fn(g),name);console.log('PASS '+name);}
console.log(tests.length+' forward frontier cases passed');
