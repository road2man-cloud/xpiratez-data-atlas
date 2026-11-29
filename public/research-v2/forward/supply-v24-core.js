// Add newly admitted recipes only after all V23 and earlier packs have been merged.
const arr=x=>Array.isArray(x)?x:[],obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),pos=x=>Number.isSafeInteger(x)&&x>0;
export function bindV24Supply(data,pack){
 if(data.supplyV24||!data.specimenSupplement||pack?.schema!=='XPZ_VO2_SUPPLY_ADMISSION_V24'||pack.sourceVersion!=='v.o2'||pack.sourceManifestSha256!==data.specimenSupplement.sourceManifestSha256||!Array.isArray(pack.recipes)||pack.recipes.length!==pack.summary?.admissibleRecipes||!Array.isArray(pack.sourceFiles)||!Array.isArray(data.meta?.source?.rules))throw Error('V24 source pack mismatch');
 const files=new Map(pack.sourceFiles.map(f=>[f.path,f.sha256])),rules=data.meta.source.rules;
 if(files.size!==18||rules.length!==16||rules.some(r=>files.get('Ruleset/'+r.file)!==r.sha256)||data.meta.source.metadataSha256&&files.get('metadata.yml')!==data.meta.source.metadataSha256)throw Error('V24 source SHA mismatch');
 const supply={...data.itemSupply},added=[],seen=new Set(),known=id=>data.sourceItemIds?.has(id)&&supply[id]?.exists===true;
 let skippedMissing=0,skippedExisting=0;
 for(const r of pack.recipes){
  if(typeof r.id!=='string'||typeof r.item!=='string'||seen.has(r.id)||!pos(r.quantity)||!pos(r.time)||!Number.isSafeInteger(r.cost)||r.cost<0||!['V24_EXPLICIT_SINGLE_OUTPUT','V24_DEFAULT_SAME_ID_OUTPUT'].includes(r.sourceKind)||r.implicit!==(r.sourceKind==='V24_DEFAULT_SAME_ID_OUTPUT')||r.implicit&&(r.item!==r.id||r.quantity!==1)||!Array.isArray(r.requires)||r.requires.some(id=>!data.researchRules[id])||!Array.isArray(r.requiresBaseFunc)||r.requiresBaseFunc.some(fn=>typeof fn!=='string'||!fn)||!obj(r.requiredItems)||!Object.values(r.requiredItems).every(pos)||!r.sourceFiles?.length||r.sourceFiles.some(f=>!files.has('Ruleset/'+f)))throw Error('Invalid V24 recipe '+r.id);
  seen.add(r.id);
  if(!known(r.item)||Object.keys(r.requiredItems).some(id=>!known(id))){skippedMissing++;continue;}
  const s=supply[r.item];if(arr(s.manufacture).some(x=>x.id===r.id)||arr(s.randomManufacture).some(x=>x.id===r.id)||arr(data.randomSpecimenRecipes?.[r.item]).some(x=>x.id===r.id)){skippedExisting++;continue;}
  const entry={id:r.id,quantity:r.quantity,implicit:r.implicit,requires:r.requires,requiresBaseFunc:r.requiresBaseFunc,requiredItems:r.requiredItems,cost:r.cost,sourceFiles:r.sourceFiles,sourceKind:r.sourceKind};
  supply[r.item]={...s,manufacture:[...arr(s.manufacture),entry]};added.push({item:r.item,id:r.id});
 }
 return {...data,itemSupply:supply,supplyV24:{schema:'XPZ_VO2_SUPPLY_BOUND_V24',sourceManifestSha256:pack.sourceManifestSha256,projectionSha256:pack.projectionSha256,added,summary:{addedRecipes:added.length,addedOutputItems:new Set(added.map(r=>r.item)).size,skippedMissing,skippedExisting}}};
}
