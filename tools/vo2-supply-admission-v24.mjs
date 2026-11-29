export function compileSupplyV24({projection,manufacture,items,research,gaps,digest,projectionSha256}){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),pos=x=>Number.isSafeInteger(x)&&x>0,nonneg=x=>Number.isSafeInteger(x)&&x>=0,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sort=x=>[...x].sort((a,b)=>a.localeCompare(b,'en'));
 const mf=projection.sourceManifestSha256,files=projection.sourceFiles;
 if(projection.schema!=='XPZ_VO2_SUPPLY_GATE_PROJECTION_V24'||projection.sourceVersion!=='v.o2'||projection.verifiedFileCount!==18||!Array.isArray(files)||files.length!==18||new Set(files.map(f=>f.path)).size!==18)throw Error('Invalid projection');
 const fileSet=new Set(files.filter(f=>f.path.startsWith('Ruleset/')).map(f=>f.path.slice(8)));
 for(const [index,schema,rows,count] of [[manufacture,'xpiratez-v2-mod-manufacture/v1',manufacture.entries,manufacture.meta.count],[items,'xpiratez-v2-mod-items/v1',items.items,items.meta.itemCount],[research,'xpiratez-v2-mod-research/v1',research.entries,research.meta.count]]){
  if(index.meta.schema!==schema||index.meta.sourceVersion!=='v.o2'||index.meta.sourceManifestSha256!==mf||!eq(index.meta.sourceFiles,files)||!Array.isArray(rows)||rows.length!==count||new Set(rows.map(r=>r.id)).size!==count)throw Error('Index/source mismatch: '+schema);
 }
 function overlay(section,rows,expected){
  const p=projection.sections[section],byId=new Map(rows.map(r=>[r.id,r]));
  if(p.count!==rows.length||digest(JSON.stringify(sort(rows.map(r=>r.id))))!==p.idsSha256||!eq(p.projectedFields,expected))throw Error('ID set or projected fields mismatch '+section);
  const sparse=new Map(),counts=Object.fromEntries(expected.map(k=>[k,0]));
  for(const r of p.rows){
   if(sparse.has(r.id)||!byId.has(r.id)||!obj(r.fields)||!Object.keys(r.fields).length||!eq(r.sourceFiles,byId.get(r.id).sourceFiles)||!r.sourceFiles.every(f=>fileSet.has(f)))throw Error('Projection row mismatch '+r.id);
   for(const [k,v] of Object.entries(r.fields)){if(!expected.includes(k)||v===null||k==='spawnedSoldier'&&v!==true)throw Error('Invalid field '+k);counts[k]++;if(Object.hasOwn(byId.get(r.id).fields,k)&&!eq(byId.get(r.id).fields[k],v))throw Error('Existing field mismatch '+r.id+' '+k);}
   sparse.set(r.id,r.fields);
  }
  if(!eq(counts,p.fieldCounts))throw Error('Projection counts mismatch '+section);
  for(const r of rows)for(const k of expected)if(Object.hasOwn(r.fields,k)&&!Object.hasOwn(sparse.get(r.id)||{},k))throw Error('Existing field absent '+r.id+' '+k);
  return sparse;
 }
 const mp=overlay('manufacture',manufacture.entries,['transferTimes','spawnedPersonType','spawnedPersonName','spawnedSoldier','multipleRandomProducts']),ip=overlay('items',items.items,['requiresBuy','requiresBuyBaseFunc','requiresBuyCountry','buyRequirements','monthlyBuyLimit','transferTime','liveAlien','prisonType']);
 const itemById=new Map(items.items.map(r=>[r.id,r])),known=new Set(itemById.keys()),researchIds=new Set(research.entries.map(r=>r.id));
 const stringArray=x=>Array.isArray(x)&&x.every(v=>typeof v==='string'&&v.length>0);
 const recipes=[],blocked={},purchases=[];
 for(const row of manufacture.entries){
  const f={...row.fields,...mp.get(row.id)},explicit=Object.hasOwn(f,'producedItems'),out=explicit?f.producedItems:{[row.id]:1};
  const reasons=[],inputs=f.requiredItems??{},requires=f.requires??[],functions=f.requiresBaseFunc??[];
  if(!row.sourceFiles?.length||!row.sourceFiles.every(x=>fileSet.has(x)))reasons.push('PROVENANCE');
  if(f.category==='STR_CRAFT'||['craft','craftProduced','specialType','spawnedItem','producedItem','item'].some(k=>Object.hasOwn(f,k)))reasons.push('SPECIAL_OR_CRAFT');
  if(f.spawnedPersonType||f.spawnedPersonName||f.spawnedSoldier)reasons.push('PERSONNEL');
  if(Object.hasOwn(f,'transferTimes')&&(!Array.isArray(f.transferTimes)||f.transferTimes.some(x=>x!==0)))reasons.push('TRANSFER');
  if((Object.hasOwn(f,'randomProducedItems')&&(!Array.isArray(f.randomProducedItems)||f.randomProducedItems.length))||f.multipleRandomProducts)reasons.push('RANDOM');
  if(f.refund!==undefined&&f.refund!==false)reasons.push('REFUND_NOT_ADMITTED');
  if(!obj(out)||Object.keys(out).length!==1||!Object.entries(out).every(([id,n])=>known.has(id)&&pos(n)))reasons.push('NOT_SINGLE_ITEM_OUTPUT');
  if(!obj(inputs)||!Object.entries(inputs).every(([id,n])=>known.has(id)&&pos(n)))reasons.push('INPUT_NOT_INDEXED');
  if(!stringArray(requires)||requires.some(id=>!researchIds.has(id))||!stringArray(functions))reasons.push('GATE_NOT_INDEXED');
  if(!nonneg(f.cost??0)||!pos(f.time)||!nonneg(f.space??0))reasons.push('COST_TIME_SPACE');
  if(reasons.length){for(const k of new Set(reasons))blocked[k]=(blocked[k]||0)+1;continue;}
  const [item,quantity]=Object.entries(out)[0];
  recipes.push({item,id:row.id,quantity,implicit:!explicit,requires,requiresBaseFunc:functions,requiredItems:inputs,cost:f.cost??0,time:f.time,space:f.space??0,sourceFiles:row.sourceFiles,sourceKind:explicit?'V24_EXPLICIT_SINGLE_OUTPUT':'V24_DEFAULT_SAME_ID_OUTPUT'});
 }
 for(const row of items.items){
  const f={...row.fields,...ip.get(row.id)};if(!pos(f.costBuy))continue;
  purchases.push({item:row.id,koName:row.koName,buyCost:f.costBuy,requiresBuy:f.requiresBuy??[],requiresBuyBaseFunc:f.requiresBuyBaseFunc??[],requiresBuyCountry:f.requiresBuyCountry??null,buyRequirements:f.buyRequirements??[],monthlyBuyLimit:f.monthlyBuyLimit??null,transferTime:f.transferTime??null,liveAlien:f.liveAlien??null,prisonType:f.prisonType??null,sourceFiles:row.sourceFiles,routeAdmission:'DEFERRED_PURCHASE_DELIVERY_MODEL'});
 }
 if(gaps.schema!=='XPZ_VO2_RESEARCH_GAPS_V1'||gaps.remaining!==gaps.rows.length||gaps.discovered+gaps.remaining!==gaps.sourceResearchCount||new Set(gaps.rows.map(r=>r.id)).size!==gaps.rows.length)throw Error('Gap pack mismatch');
 // The effective campaign catalogue includes base-game topics not in the mod-only index.
 const byOutput=new Map();for(const r of recipes){const list=byOutput.get(r.item)||[];list.push(r);byOutput.set(r.item,list);}
 const targets=gaps.rows.filter(g=>g.item&&byOutput.has(g.item)).map(g=>({research:g.id,item:g.item,koName:itemById.get(g.item)?.koName??null,category:g.category,previousSupply:g.supply,recipeIds:byOutput.get(g.item).map(r=>r.id)}));
 const purchaseIds=new Set(purchases.map(p=>p.item));
 return {schema:'XPZ_VO2_SUPPLY_ADMISSION_V24',sourceVersion:'v.o2',sourceManifestSha256:mf,projectionSha256,sourceFiles:files,sourceHash:gaps.sourceHash,libraryHash:gaps.libraryHash,actualGameCertified:false,
  policy:'Conservative mod-defined single deterministic outputs only. No inventory grants. Purchases are informational pending delivery model. Excludes random bundles, personnel, refund, craft and special outputs. Exact installed engine build not verified.',
  summary:{sourceManufacture:manufacture.entries.length,sourceItems:items.items.length,modResearch:research.entries.length,effectiveResearch:gaps.sourceResearchCount,admissibleRecipes:recipes.length,admissibleOutputItems:byOutput.size,implicitRecipes:recipes.filter(r=>r.implicit).length,explicitRecipes:recipes.filter(r=>!r.implicit).length,blockedRecipes:manufacture.entries.length-recipes.length,blockingReasons:blocked,remainingResearchTargets:targets.length,previouslyNoModeledSupply:targets.filter(r=>!r.previousSupply.length).length,distinctTargetItems:new Set(targets.map(r=>r.item)).size,purchaseCandidates:purchases.length,unresolvedPurchaseTargets:gaps.rows.filter(r=>r.item&&purchaseIds.has(r.item)&&!r.supply.includes('PURCHASE')).length},
  recipes,purchases,targets};
}
