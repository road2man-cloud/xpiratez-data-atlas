// v.o2 tactical specimen evidence. Evidence is NOT an inventory grant.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const arr=x=>Array.isArray(x)?x:[];
const ord=(a,b)=>a<b?-1:a>b?1:0;
const uniq=xs=>[...new Set(xs)].sort(ord);
const sha=/^[0-9a-f]{64}$/;
const validId=x=>typeof x==='string'&&x.length>0;
const copy=x=>structuredClone(x);
export const TARGET_SCHEMA='XPZ_VO2_SPECIMEN_TARGET_INVENTORY_V1';
export const TACTICAL_SCHEMA='XPZ_VO2_TACTICAL_SPECIMEN_EVIDENCE_V1';
export function assertIndexSource(index,manifest,manifestHash,schema){
 const m=index?.meta;
 if(manifest?.sourceVersion!=='v.o2'||!sha.test(manifestHash)||m?.schema!==schema||m.sourceVersion!=='v.o2'||m.sourceManifestSha256!==manifestHash)
  throw Error('Incompatible v.o2 index: '+schema);
 const expected=new Map(manifest.files.map(x=>[x.path,x.sha256])),seen=new Set();
 if(!Array.isArray(m.sourceFiles)||m.sourceFiles.length!==expected.size)throw Error('Incomplete index source list');
 for(const f of m.sourceFiles){
  if(seen.has(f.path)||expected.get(f.path)!==f.sha256)throw Error('Index source mismatch: '+f.path);
  seen.add(f.path);
 }
}
export function buildSpecimenTargetInventory({manifest,manifestHash,items,research,gaps}){
 assertIndexSource(items,manifest,manifestHash,'xpiratez-v2-mod-items/v1');
 assertIndexSource(research,manifest,manifestHash,'xpiratez-v2-mod-research/v1');
 if(gaps?.schema!=='XPZ_VO2_RESEARCH_GAPS_V1'||!sha.test(gaps.sourceHash)||!sha.test(gaps.libraryHash)||
  !Array.isArray(gaps.rows)||gaps.rows.length!==gaps.remaining||gaps.sourceResearchCount!==gaps.discovered+gaps.remaining)
  throw Error('Gap pack shape or source fingerprint invalid');
 const itemById=new Map(items.items.map(r=>[r.id,r])),researchById=new Map(research.entries.map(r=>[r.id,r]));
 if(itemById.size!==items.items.length||researchById.size!==research.entries.length)throw Error('Duplicate source IDs');
 const byItem=new Map(),seen=new Set(),mismatch=[];
 for(const g of gaps.rows){
  if(!validId(g.id)||seen.has(g.id))throw Error('Duplicate/invalid gap ID');
  seen.add(g.id);
  const r=researchById.get(g.id),expected=r?.fields?.needItem?(r.fields.neededItem||r.id):null;
  if(r&&expected!==(g.item||null))mismatch.push({research:g.id,modItem:expected,gapItem:g.item||null});
  if(!validId(g.item))continue;
  const row=byItem.get(g.item)||{item:g.item,koName:itemById.get(g.item)?.koName??null,
   itemKnownInMod:itemById.has(g.item),sourceFiles:itemById.get(g.item)?.sourceFiles||[],research:[]};
  row.research.push({id:g.id,koName:r?.koName??null,category:g.category,modeledSupply:uniq(arr(g.supply)),
   functions:uniq(arr(g.functions)),modResearchKnown:!!r,itemRuleMatches:r?expected===g.item:null,
   planningStatus:g.planningStatus,eligibleParents:g.eligibleParents});
  byItem.set(g.item,row);
 }
 const targets=[...byItem.values()].map(row=>{
  row.research.sort((a,b)=>ord(a.id,b.id));
  row.unmodeledResearch=row.research.filter(r=>!r.modeledSupply.length).length;
  row.directUnmodeledResearch=row.research.filter(r=>r.category==='SPECIMEN_UNMODELED').length;
  return row;
 }).sort((a,b)=>b.directUnmodeledResearch-a.directUnmodeledResearch||b.unmodeledResearch-a.unmodeledResearch||b.research.length-a.research.length||ord(a.item,b.item));
 const summary={remainingResearch:gaps.remaining,specimenResearch:targets.reduce((n,r)=>n+r.research.length,0),distinctSpecimens:targets.length,
  unmodeledResearch:targets.reduce((n,r)=>n+r.unmodeledResearch,0),unmodeledSpecimens:targets.filter(r=>r.unmodeledResearch>0).length,
  modItemUnknown:targets.filter(r=>!r.itemKnownInMod).length,sourceRuleMismatches:mismatch.length};
 return {schema:TARGET_SCHEMA,sourceVersion:'v.o2',sourceManifestSha256:manifestHash,sourceHash:gaps.sourceHash,libraryHash:gaps.libraryHash,
  actualGameCertified:false,policy:'Prioritize unresolved specimen demand; no new supply or research permission is granted.',summary,mismatch,targets};
}
const SECTIONS={units:'type',armors:'type',alienRaces:'id',alienDeployments:'type',alienMissions:'type',missionScripts:'type',ufos:'type',items:'type',events:'name',research:'name'};
function merge(a,b){
 if(!obj(a)||!obj(b))return copy(b);
 const out=copy(a);
 for(const [k,v] of Object.entries(b))Object.defineProperty(out,k,{value:Object.hasOwn(out,k)?merge(out[k],v):copy(v),enumerable:true,writable:true,configurable:true});
 return out;
}
function flatten(entry,depth=0){
 if(!obj(entry))return copy(entry);
 if(depth>32)throw Error('refNode depth exceeded');
 const {refNode,...child}=entry;
 if(refNode==null)return copy(child);
 if(!obj(refNode))throw Error('Unsupported refNode');
 return merge(flatten(refNode,depth+1),child);
}
export function mergeTacticalDocuments(records){
 const sections=Object.fromEntries(Object.keys(SECTIONS).map(k=>[k,new Map()]));
 const diagnostics=[];
 for(const {file,docs} of records)for(const doc of docs){
  if(!obj(doc))continue;
  for(const [section,idField] of Object.entries(SECTIONS)){
   if(!Object.hasOwn(doc,section))continue;
   if(!Array.isArray(doc[section]))throw Error('Unsupported section: '+file+' / '+section);
   for(const raw of doc[section]){
    if(!obj(raw))throw Error('Non-object rule: '+file+' / '+section);
    const table=sections[section];
    if(validId(raw.delete)){table.delete(raw.delete);continue;}
    if(!validId(raw[idField])){
     diagnostics.push({kind:'RULE_WITHOUT_ID',file,section,idField});continue;
    }
    const id=raw[idField],before=table.get(id);
    table.set(id,{id,rule:before?merge(before.rule,raw):copy(raw),sourceFiles:uniq([...(before?.sourceFiles||[]),file])});
   }
  }
 }
 for(const table of Object.values(sections))for(const r of table.values())r.rule=flatten(r.rule);
 return {sections,diagnostics};
}
function literalStrings(x,path,out=[]){
 if(validId(x))out.push({id:x,field:path});
 else if(Array.isArray(x))x.forEach((v,i)=>literalStrings(v,path+'.'+i,out));
 return out;
}
const select=(rule,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(rule,k)).map(k=>[k,copy(rule[k])]));
const label=(ko,id)=>typeof ko[id]==='string'?ko[id]:null;
function raceMembers(race,rank){
 if(!race||!Number.isSafeInteger(rank)||rank<0)return [];
 const random=arr(race.rule.membersRandom)[rank];
 if(Array.isArray(random)&&random.length)return random.every(validId)?uniq(random):[];
 const fixed=arr(race.rule.members)[rank];
 return validId(fixed)?[fixed]:[];
}
export function extractTacticalEvidence({records,ko={},targetInventory}){
 if(targetInventory?.schema!==TARGET_SCHEMA||targetInventory.sourceVersion!=='v.o2'||!sha.test(targetInventory.sourceManifestSha256))throw Error('Missing v.o2 target inventory');
 const {sections:s,diagnostics}=mergeTacticalDocuments(records);
 const targets=new Map(targetInventory.targets.map(r=>[r.item,r])),byItem=new Map(),unresolved=[];
 const add=(item,evidence)=>{
  if(!targets.has(item))return;
  const rows=byItem.get(item)||[];
  rows.push({...evidence,disposition:'CANDIDATE_ONLY'});byItem.set(item,rows);
 };
 const evidence=(owner,field,extra={})=>({owner:owner.id,ownerKoName:label(ko,owner.id),field,sourceFiles:owner.sourceFiles,...extra});
 const unitFields=['builtInWeapons','builtInWeaponSets','meleeWeapon','psiWeapon'];
 const armorFields=['corpseItem','corpseBattle','corpseGeo'];
 for(const unit of s.units.values()){
  // Same ID is an identity hint, not proof of a live capture item.
  add(unit.id,evidence(unit,'type',{kind:'UNIT_ITEM_ID_MATCH',capturable:unit.rule.capturable??null,armor:unit.rule.armor??null}));
  for(const field of unitFields)for(const hit of literalStrings(unit.rule[field],field))
   add(hit.id,evidence(unit,hit.field,{kind:'UNIT_EQUIPMENT_REFERENCE',livingWeapon:unit.rule.livingWeapon??null}));
  const armor=s.armors.get(unit.rule.armor);
  if(!armor)continue;
  for(const field of armorFields)for(const hit of literalStrings(armor.rule[field],field))
   add(hit.id,evidence(armor,hit.field,{kind:'ARMOR_CORPSE_REFERENCE',unit:unit.id,unitSourceFiles:unit.sourceFiles,corpseFields:select(armor.rule,armorFields)}));
 }
 const unitsByDeployment=[];
 for(const dep of s.alienDeployments.values()){
  const raceId=validId(dep.rule.race)?dep.rule.race:null,race=s.alienRaces.get(raceId);
  for(const [i,row] of arr(dep.rule.data).entries()){
   if(!obj(row))continue;
   const custom=validId(row.customUnitType)?row.customUnitType:null;
   const members=custom?[custom]:raceMembers(race,row.alienRank);
   const occurrence={deployment:dep.id,race:raceId,rank:row.alienRank??null,row:i,customUnit:custom,units:members,
    quantityFields:select(row,['lowQty','medQty','highQty','dQty','extraQty']),sourceFiles:dep.sourceFiles,
    raceSourceFiles:custom?[]:race?.sourceFiles||[],kind:custom?'CUSTOM_UNIT':members.length?'EXPLICIT_RACE_RANK':'UNRESOLVED_RACE_RANK'};
   unitsByDeployment.push(occurrence);
   if(!members.length)unresolved.push({deployment:dep.id,row:i,reason:occurrence.kind});
   for(const field of ['itemSets','extraRandomItems'])for(const hit of literalStrings(row[field],'data.'+i+'.'+field))
    add(hit.id,evidence(dep,hit.field,{kind:'DEPLOYMENT_EQUIPMENT_REFERENCE',row:i,race:raceId,unitCandidates:members,quantityFields:occurrence.quantityFields}));
  }
 }
 const missionLinks=[];
 for(const m of s.alienMissions.values()){
  if(validId(m.rule.siteType))missionLinks.push({mission:m.id,deployment:m.rule.siteType,field:'siteType',sourceFiles:m.sourceFiles,
   knownDeployment:s.alienDeployments.has(m.rule.siteType),raceWeights:m.rule.raceWeights??null});
 }
 for(const dep of s.alienDeployments.values())if(validId(dep.rule.customUfo))
  missionLinks.push({deployment:dep.id,customUfo:dep.rule.customUfo,field:'customUfo',sourceFiles:dep.sourceFiles,knownUfo:s.ufos.has(dep.rule.customUfo)});
 for(const ufo of s.ufos.values()){
  if(validId(ufo.rule.missionCustomDeploy))missionLinks.push({ufo:ufo.id,deployment:ufo.rule.missionCustomDeploy,field:'missionCustomDeploy',sourceFiles:ufo.sourceFiles});
  for(const [race,bonus] of Object.entries(obj(ufo.rule.raceBonus)?ufo.rule.raceBonus:{}))
   if(validId(bonus?.missionCustomDeploy))missionLinks.push({ufo:ufo.id,race,deployment:bonus.missionCustomDeploy,field:'raceBonus.'+race+'.missionCustomDeploy',sourceFiles:ufo.sourceFiles});
 }
 const missionScripts=[...s.missionScripts.values()].map(r=>({id:r.id,sourceFiles:r.sourceFiles,fields:select(r.rule,
  ['missionWeights','raceWeights','researchTriggers','itemTriggers','facilityTriggers','baseFunctionTriggers','firstMonth','lastMonth','executionOdds','label','conditionals','maxRuns'])}));
 const occurrencesByUnit=new Map();
 for(const row of unitsByDeployment)for(const id of row.units){const a=occurrencesByUnit.get(id)||[];a.push({deployment:row.deployment,row:row.row,kind:row.kind});occurrencesByUnit.set(id,a);}
 const specimens=targetInventory.targets.map(t=>{
  const candidates=(byItem.get(t.item)||[]).map(e=>{
   const id=e.unit||(['UNIT_ITEM_ID_MATCH','UNIT_EQUIPMENT_REFERENCE'].includes(e.kind)?e.owner:null);
   return id?{...e,explicitDeploymentCandidates:occurrencesByUnit.get(id)||[]}:e;
  });
  return {item:t.item,koName:t.koName,research:t.research.map(r=>r.id),candidates};
 });
 const counts={};for(const [section,table] of Object.entries(s))counts[section]=table.size;
 return {schema:TACTICAL_SCHEMA,sourceVersion:'v.o2',sourceManifestSha256:targetInventory.sourceManifestSha256,
  sourceHash:targetInventory.sourceHash,libraryHash:targetInventory.libraryHash,actualGameCertified:false,
  policy:'Literal rule evidence only. No guaranteed spawn, survival, capture, loot, recovery or research access. Never grant a specimen from this index alone.',
  summary:{ruleCounts:counts,targetSpecimens:specimens.length,withCandidate:specimens.filter(x=>x.candidates.length).length,
   evidenceCount:specimens.reduce((n,x)=>n+x.candidates.length,0),deploymentRows:unitsByDeployment.length,unresolvedDeploymentRows:unresolved.length},
  specimens,unitsByDeployment,missionLinks,missionScripts,unresolved,diagnostics};
}
