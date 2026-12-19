// XPZ-C-0001 Rev34: stock-prefix differential, read-only evidence.
// A owns integration. No production, publication, rule changes or admission.
// Observed in JS isolate on exact fetched Git blobs. Node reproduction wrapper not run.
// Raw soldiers-modern-index, no runtime projection/forward replay. Map fixture is synthetic, based on real indexed witness.
// Next: A should preserve current seed and run mandatory gates on refreshed combined candidate;
// do not rerun existing candidate/replay checks unless relevant inputs change.
import {execFileSync} from 'node:child_process';
const A="77c4b59f6a2839c7c95e198174ea0aca6b398a8e",M="9b4fdf1779b640990111a1d6b051d3ef7ff4414d";
const paths={
  "engine": "public/soldiers/modern/logical-research-route.js",
  "seed": "public/soldiers/modern/precomputed-research-seeds-v10.js",
  "priority": "public/soldiers/modern/research-seed-priority-prefixes.js",
  "supply": "public/soldiers/modern/specimen-supply.js",
  "proof": "public/soldiers/modern/campaign-proof.js",
  "data": "public/data/soldiers-modern-index.json"
};
const expected={
  "engine": "7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7",
  "seedA": "6247b26fd7a3f15b8c58d28df415bed588f65b1b",
  "seedM": "caa2ce4890ee6d12b2812723d3d5455f5f68cf7f",
  "priority": "010a98af9a0e5726641b87a3aceeb01bb0c624ed",
  "supply": "09d50354f298399314a1948975908f3ba3ba3820",
  "proof": "fe6849c5eb7802b8632f236510f6779b066fedb8",
  "data": "270fd95ec03e1c8b64d6d538173afec6f86fb1ed"
};
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const get=(ref,path,sha)=>{const obj=ref+':'+path;if(git('rev-parse',obj).trim()!==sha)throw Error('blob mismatch '+obj);return git('show',obj);};
const input={engine:get(A,paths.engine,expected.engine),seedA:get(A,paths.seed,expected.seedA),seedM:get(M,paths.seed,expected.seedM),priority:get(M,paths.priority,expected.priority),supply:get(A,paths.supply,expected.supply),proof:get(A,paths.proof,expected.proof),data:get(A,paths.data,expected.data)};
function run(input){
 const assert=(p,msg)=>{if(!p)throw Error(msg)};
 const parse=s=>JSON.parse(s.slice(s.indexOf("{"),s.lastIndexOf("}")+1));
 const slice=(source,start,end)=>{const lines=source.split("\n"),i=lines.findIndex(x=>x.startsWith(start)),j=lines.findIndex((x,k)=>k>=i&&x.startsWith(end));assert(i>=0&&j>=i,"missing source: "+start);return lines.slice(i,j+1).join("\n")};
 const block=(source,name)=>slice(source,"export function "+name+"(","}").replace(/^export /,"");
 const program=[slice(input.engine,"const priorityRows = {};","const RESEARCH_SEED_PACK ="),input.supply.replace(/^export /gm,""),input.proof.split("\n").find(x=>x.startsWith("const arr=")),slice(input.proof,"const fixedProductionCache=","export function indexedFixedProduction(").replace(/\nexport function indexedFixedProduction\([^\n]*$/,""),block(input.proof,"indexedFixedProduction"),block(input.engine,"indexedStockPrefixes"),"return {pack:RESEARCH_SEED_PACK,indexedStockPrefixes,mapSpecimenRoutes};"].join("\n");
 const build=new Function("BASE_RESEARCH_SEED_PACK","PRIORITY_RESEARCH_PREFIXES",program);
 const a=build(parse(input.seedA),parse(input.priority)),b=build(parse(input.seedM),parse(input.priority)),data=JSON.parse(input.data);
 assert(a.pack.sourceMetadataSha256===data.meta.source.metadataSha256&&b.pack.sourceMetadataSha256===data.meta.source.metadataSha256,"source metadata");
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const ids=Object.keys(data.itemSupply).sort(),results=[],opts=[["default",{}],["filtered-diverse",{maxActions:128,maxCandidates:3,diverse:true,allowMapSpecimens:true,acceptCandidate:r=>!r.steps.some(s=>s.type==="externalInputs"&&!s.mapLootEvidence)}],["map-diverse",{maxActions:512,maxCandidates:6,diverse:true,allowMapSpecimens:true}]];
 for(const [label,options] of opts){
  let checks=0,nonempty=0,candidates=0,types={};
  for(const id of ids){
   const x=a.indexedStockPrefixes(a.pack,data,id,options),y=b.indexedStockPrefixes(b.pack,data,id,options);checks++;
   assert(same(x,y),label+" difference "+id);
   if(x.length)nonempty++;
   candidates+=x.length;
   for(const row of x){const t=row.steps.at(-1).type;types[t]=(types[t]||0)+1}
  }
  results.push({label,checks,nonempty,candidates,types});
 }
 const check=(label,x,y)=>{assert(same(x,y),"negative/fixture "+label);return label};
 const probe=ids.find(id=>a.indexedStockPrefixes(a.pack,data,id).length);assert(probe,"no real stock prefixes");
 const negative=[check("wrong metadata",b.indexedStockPrefixes({...b.pack,sourceMetadataSha256:"invalid"},data,probe),[]),check("absent item",b.indexedStockPrefixes(b.pack,data,"__XPZ_MISSING_ITEM__"),[]),check("zero maxActions",b.indexedStockPrefixes(b.pack,data,probe,{maxActions:0}),[]),check("reject all candidates",b.indexedStockPrefixes(b.pack,data,probe,{acceptCandidate:()=>false}),[])];
 let witness=null;for(const id of ids){const r=b.mapSpecimenRoutes(data,id,1,0)[0];if(r){witness=r;break;}}
 assert(witness,"no actual map witness");
 const item=witness.evidence.item,step={type:"externalInputs",assumption:true,items:{[item]:1},functions:[],funds:0,mapLootEvidence:witness.evidence};
 const fixture={sourceMetadataSha256:b.pack.sourceMetadataSha256,rows:{TEST:{steps:[step]}}};
 const option={allowMapSpecimens:true};
 const valid=b.indexedStockPrefixes(fixture,data,item,option);assert(valid.length===1&&same(valid[0].steps,[step]),"indexed witness not recognized");
 const wrong={...step,mapLootEvidence:{...step.mapLootEvidence,script:"__XPZ_INVALID_SCRIPT__"}};
 const withStep=s=>({...fixture,rows:{TEST:{steps:[s]}}});
 const mapChecks=[check("map disabled",b.indexedStockPrefixes(fixture,data,item),[]),check("unindexed script",b.indexedStockPrefixes(withStep(wrong),data,item,option),[]),check("mixed funds",b.indexedStockPrefixes(withStep({...step,funds:1}),data,item,option),[]),check("mixed items",b.indexedStockPrefixes(withStep({...step,items:{...step.items,__OTHER__:1}}),data,item,option),[]),check("missing assumption",b.indexedStockPrefixes(withStep({...step,assumption:false}),data,item,option),[])];
 return {status:"pass",scope:"exact extracted stock-prefix function and dependencies on pinned raw index; not full runtime replay",rows:Object.keys(b.pack.rows).length,ids:ids.length,results,comparisons:results.reduce((n,r)=>n+r.checks,0),differences:0,negative,probe,mapWitness:witness.evidence,mapPositive:valid.length,mapChecks,actualGameCertified:false,production:false};
}
const observed={
  "status": "pass",
  "scope": "exact extracted stock-prefix function and dependencies on pinned raw index; not full runtime replay",
  "rows": 495,
  "ids": 1041,
  "results": [
    {
      "label": "default",
      "checks": 1041,
      "nonempty": 86,
      "candidates": 201,
      "types": {
        "collectItemReward": 114,
        "purchaseSpecimen": 40,
        "manufacture": 47
      }
    },
    {
      "label": "filtered-diverse",
      "checks": 1041,
      "nonempty": 22,
      "candidates": 22,
      "types": {
        "collectItemReward": 22
      }
    },
    {
      "label": "map-diverse",
      "checks": 1041,
      "nonempty": 86,
      "candidates": 201,
      "types": {
        "collectItemReward": 113,
        "purchaseSpecimen": 40,
        "manufacture": 48
      }
    }
  ],
  "comparisons": 3123,
  "differences": 0,
  "negative": [
    "wrong metadata",
    "absent item",
    "zero maxActions",
    "reject all candidates"
  ],
  "probe": "CIVILIAN_YOUNG_UBER",
  "mapWitness": {
    "item": "STR_ACADEMY_CORPSE",
    "terrain": "CATACOMBS",
    "block": "CATACOMBS_15",
    "deployment": "STR_LOC_CATACOMBS_COIN_HUNT",
    "mission": "STR_LOC_CATACOMBS_COIN_HUNT",
    "script": "CatacombsCoinHunt",
    "placement": "randomOnBlock",
    "month": 0
  },
  "mapPositive": 1,
  "mapChecks": [
    "map disabled",
    "unindexed script",
    "mixed funds",
    "mixed items",
    "missing assumption"
  ],
  "actualGameCertified": false,
  "production": false
};
const actual=run(input);if(JSON.stringify(actual)!==JSON.stringify(observed))throw Error('observed result mismatch');
console.log(JSON.stringify(actual));
