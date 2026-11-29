// Public v.o2 source projections: actionable triage, never a resource grant.
import {assertIndexSource,TARGET_SCHEMA} from './vo2-specimen-evidence-core.mjs';
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const arr=x=>Array.isArray(x)?x:[];
const positive=x=>Number.isSafeInteger(x)&&x>0;
const ord=(a,b)=>a<b?-1:a>b?1:0;
const select=(x,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(x,k)).map(k=>[k,x[k]]));
const flags=['randomProducedItems','multipleRandomProducts','spawnedItem','craft','craftProduced','specialType','refund','producedItem','item'];
const gates=['requires','requiresBaseFunc','requiredItems','cost','time','multipleRandomProducts','specialType','refund','craft','craftProduced','spawnedItem','producedItem','item'];
export const CANDIDATE_SCHEMA='XPZ_VO2_PUBLIC_SPECIMEN_SOURCE_CANDIDATES_V1';
export function buildPublicSpecimenCandidates({manifest,manifestHash,inventory,items,research,manufacture}){
 for(const [index,schema] of [[items,'xpiratez-v2-mod-items/v1'],[research,'xpiratez-v2-mod-research/v1'],[manufacture,'xpiratez-v2-mod-manufacture/v1']])
  assertIndexSource(index,manifest,manifestHash,schema);
 if(inventory?.schema!==TARGET_SCHEMA||inventory.sourceVersion!=='v.o2'||inventory.sourceManifestSha256!==manifestHash||!Array.isArray(inventory.targets))
  throw Error('Invalid specimen inventory');
 for(const [rows,count] of [[items.items,items.meta.itemCount],[research.entries,research.meta.count],[manufacture.entries,manufacture.meta.count]])
  if(!Array.isArray(rows)||rows.length!==count||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Source count or duplicate ID mismatch');
 const targets=new Map(inventory.targets.map(r=>[r.item,r])),candidates=new Map();
 if(targets.size!==inventory.targets.length)throw Error('Duplicate target item');
 const sourceFiles=new Set(manifest.files.filter(f=>f.path.startsWith('Ruleset/')).map(f=>f.path.slice(8)));
 const validRow=r=>rec(r.fields)&&arr(r.sourceFiles).length&&r.sourceFiles.every(x=>sourceFiles.has(x));
 const add=(item,row,kind,fields,extra={})=>{
  if(!targets.has(item))return;
  if(!validRow(row))throw Error('Invalid source row '+row.id);
  const xs=candidates.get(item)||[];
  xs.push({kind,sourceId:row.id,sourceFiles:row.sourceFiles,koName:row.koName??null,fields,...extra,disposition:'CANDIDATE_ONLY'});
  candidates.set(item,xs);
 };
 for(const row of items.items){
  const f=row.fields||{};
  if(positive(f.costBuy))add(row.id,row,'PURCHASE_PARTIAL_PROJECTION',select(f,['costBuy','requiresBuy','requires']),{missingGateEvidence:['buyRequiresBaseFunc','buyRequirements','buyRequiresCountry']});
 }
 for(const row of research.entries){
  const f=row.fields||{};
  if(typeof f.spawnedItem==='string')add(f.spawnedItem,row,'RESEARCH_SPAWN_REFERENCE',select(f,['spawnedItem','cost','requires','dependencies','getOneFree','getOneFreeProtected','lookup','needItem','neededItem','destroyItem']));
 }
 for(const row of manufacture.entries){
  const f=row.fields||{},fixed=rec(f.producedItems)?Object.entries(f.producedItems):[];
  const special=flags.filter(k=>Object.hasOwn(f,k));
  const common=select(f,gates);
  for(const [item,q] of fixed)if(positive(q))
   add(item,row,'EXPLICIT_FIXED_OUTPUT',common,{quantity:q,allOutputs:f.producedItems,specialFields:special});
  const draws=arr(f.randomProducedItems);
  // Do not infer probabilities for unsupported/mixed draw semantics.
  const fullValid=draws.length>0&&draws.every(d=>Array.isArray(d)&&d.length===2&&positive(d[0])&&rec(d[1])&&Object.values(d[1]).every(positive));
  const total=fullValid?draws.reduce((n,d)=>n+d[0],0):null;
  for(const [outcomeIndex,d] of draws.entries()){
   if(!Array.isArray(d)||d.length!==2||!positive(d[0])||!rec(d[1]))continue;
   for(const [item,q] of Object.entries(d[1]))if(positive(q))
    add(item,row,'EXPLICIT_RANDOM_OUTCOME',common,{quantity:q,allOutcomeOutputs:d[1],outcomeIndex,rawWeight:d[0],
     rawTableWeightSum:positive(total)?total:null,specialFields:special});
  }
  if(!fixed.length&&!draws.length&&targets.has(row.id))
   add(row.id,row,'RECIPE_ID_MATCH_ONLY',common,{specialFields:special});
 }
 const order={'EXPLICIT_FIXED_OUTPUT':0,'RESEARCH_SPAWN_REFERENCE':1,'EXPLICIT_RANDOM_OUTCOME':2,'PURCHASE_PARTIAL_PROJECTION':3,'RECIPE_ID_MATCH_ONLY':4};
 const rows=inventory.targets.map(t=>{
  const sourceCandidates=(candidates.get(t.item)||[]).sort((a,b)=>order[a.kind]-order[b.kind]||ord(a.sourceId,b.sourceId)||(a.outcomeIndex??0)-(b.outcomeIndex??0));
  const mismatched=t.research.some(r=>r.itemRuleMatches===false);
  const status=mismatched?'RESEARCH_ITEM_RULE_MISMATCH':!t.unmodeledResearch?'ALREADY_MODELED':
   sourceCandidates.length?'PUBLIC_SOURCE_CANDIDATES':t.itemKnownInMod?'MOD_ITEM_NO_PUBLIC_SOURCE':'NO_MOD_ITEM_RULE';
  return {...t,status,sourceCandidates};
 }).sort((a,b)=>Number(b.status==='PUBLIC_SOURCE_CANDIDATES')-Number(a.status==='PUBLIC_SOURCE_CANDIDATES')||
  b.directUnmodeledResearch-a.directUnmodeledResearch||b.unmodeledResearch-a.unmodeledResearch||ord(a.item,b.item));
 const counts={},kinds={},unmodeledKinds={};
 for(const r of rows){
  counts[r.status]=(counts[r.status]||0)+1;
  const unique=new Set(r.sourceCandidates.map(c=>c.kind));
  for(const k of unique){kinds[k]=(kinds[k]||0)+1;if(r.unmodeledResearch)unmodeledKinds[k]=(unmodeledKinds[k]||0)+1;}
 }
 const summary={targetItems:rows.length,unmodeledTargetItems:rows.filter(r=>r.unmodeledResearch).length,
  unmodeledWithPublicCandidates:rows.filter(r=>r.status==='PUBLIC_SOURCE_CANDIDATES').length,
  candidateRecords:rows.reduce((n,r)=>n+r.sourceCandidates.length,0),statusCounts:counts,itemsByCandidateKind:kinds,unmodeledItemsByCandidateKind:unmodeledKinds};
 return {schema:CANDIDATE_SCHEMA,sourceVersion:'v.o2',sourceManifestSha256:manifestHash,sourceHash:inventory.sourceHash,libraryHash:inventory.libraryHash,
  actualGameCertified:false,policy:'Literal references and price projections only; each remains CANDIDATE_ONLY; no automatic inventory grants or research claims.',summary,rows};
}
