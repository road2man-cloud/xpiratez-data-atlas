// Supplement missing research specimen supply entries from the independent
// v.o2 item and manufacture indexes. Never modify an existing supply entry.
// The item projection omits buyRequirements / country / facility gates:
// a positive costBuy is diagnostic only for newly indexed items.
const arr=x=>Array.isArray(x)?x:[];
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const pos=x=>Number.isSafeInteger(x)&&x>0;
const key=x=>JSON.stringify(x);
function verify(data,index,schema,rows,count){
 const m=index?.meta,rules=data.meta?.source?.rules;
 if(m?.schema!==schema||m.sourceVersion!=='v.o2'||!Array.isArray(rules)||!rules.length||
   !Array.isArray(m.sourceFiles)||!Array.isArray(rows)||rows.length!==count||
   new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('연구 표본 색인 형식/버전 불일치');
 const files=m.sourceFiles.filter(f=>f.path.startsWith('Ruleset/'));
 if(files.length!==rules.length||new Set(files.map(x=>x.path)).size!==files.length||
   rules.some(f=>files.find(x=>x.path==='Ruleset/'+f.file)?.sha256!==f.sha256)||
   data.meta.source.metadataSha256&&m.sourceFiles.find(f=>f.path==='metadata.yml')?.sha256!==data.meta.source.metadataSha256)
   throw Error('연구 표본 색인 원본 SHA-256 불일치');
 return new Set(files.map(x=>x.path.slice('Ruleset/'.length)));
}
function validRow(row,files){return typeof row.id==='string'&&rec(row.fields)&&arr(row.sourceFiles).length>0&&row.sourceFiles.every(f=>files.has(f));}
const stringArray=x=>Array.isArray(x)&&x.every(v=>typeof v==='string'&&v.length>0);
export function bindSpecimenSupply(data,items,manufacture){
 if(data.specimenSupplement)throw Error('표본 보완 색인은 기존 묶음 결합 후 한 번만 적용');
 const itemRows=items?.items,recipes=manufacture?.entries;
 const itemFiles=verify(data,items,'xpiratez-v2-mod-items/v1',itemRows,items?.meta?.itemCount);
 const recipeFiles=verify(data,manufacture,'xpiratez-v2-mod-manufacture/v1',recipes,manufacture?.meta?.count);
 if(items.meta.sourceManifestSha256!==manufacture.meta.sourceManifestSha256||
   key(items.meta.sourceFiles)!==key(manufacture.meta.sourceFiles))throw Error('아이템/제조 색인의 원본 목록 불일치');
 const known=new Map(itemRows.filter(x=>validRow(x,itemFiles)&&data.sourceItemIds?.has(x.id)).map(x=>[x.id,x]));
 const fixed=new Map();
 for(const row of recipes){
  if(!validRow(row,recipeFiles))continue;
  const f=row.fields,outputs=Object.entries(f.producedItems||{}),inputs=f.requiredItems??{},requires=f.requires??[],functions=f.requiresBaseFunc??[];
  // Admit only explicit, single item output. No name-based output default,
  // random, spawned-soldier, craft, special or refund interpretations.
  if(outputs.length!==1||!known.has(outputs[0][0])||!pos(outputs[0][1])||
    ['randomProducedItems','multipleRandomProducts','spawnedItem','craft','craftProduced','specialType','refund','producedItem','item'].some(k=>Object.hasOwn(f,k))||
    !rec(inputs)||!Object.entries(inputs).every(([id,n])=>known.has(id)&&pos(n))||
    !stringArray(requires)||!requires.every(id=>data.researchRules[id])||!stringArray(functions)||
    !Number.isSafeInteger(f.cost??0)||(f.cost??0)<0)continue;
  const [id,quantity]=outputs[0],rows=fixed.get(id)||[];
  rows.push({id:row.id,quantity,implicit:false,requires,requiresBaseFunc:functions,requiredItems:inputs,cost:f.cost??0,
    sourceFiles:row.sourceFiles,sourceKind:'V2_EXPLICIT_FIXED_OUTPUT'});fixed.set(id,rows);
 }
 const additions={},old=data.itemSupply||{};
 // Include all missing known item rows, so multi-stage ingredients can be
 // checked without pretending that a missing entry was a missing item rule.
 for(const [id,row] of [...known].sort(([a],[b])=>a.localeCompare(b,'en'))){
  if(Object.hasOwn(old,id))continue;
  const f=row.fields;
  additions[id]={exists:true,buyCost:Number.isSafeInteger(f.costBuy)?f.costBuy:0,
    buyRequires:arr(f.requiresBuy),buyRequiresBaseFunc:[],buyRequirements:['V2_PURCHASE_GATES_NOT_EXTRACTED'],buyRequiresCountry:null,
    generalRequires:arr(f.requires),manufacture:(fixed.get(id)||[]).sort((a,b)=>a.id.localeCompare(b.id,'en')),
    randomManufacture:[],researchGrants:[],eventGrants:[],mapLoot:{sources:[],sourceCount:0,possiblyTruncated:false},
    sourceKind:'V2_ITEM_INDEX_SUPPLEMENT',sourceFiles:row.sourceFiles,purchaseGateStatus:'INCOMPLETE_PROJECTION'};
 }
 const specimenSupplement={schema:'XPZ_VO2_SPECIMEN_SOURCE_SUPPLEMENT_V1',sourceManifestSha256:items.meta.sourceManifestSha256,
   items:additions};
 return {...data,itemSupply:{...old,...additions},specimenSupplement};
}
export function specimenSourceInventory(data,covered=new Set()){
 const rows=[];
 for(const [id,r] of Object.entries(data.researchRules)){
  if(!r.needItem||covered.has(id))continue;
  const item=r.neededItem||id,s=data.itemSupply?.[item],extra=data.specimenSupplement?.items?.[item];
  rows.push({id,item,itemExists:!!s?.exists,previouslyUnindexed:!!extra,
    indexedFixedRecipes:arr(s?.manufacture).map(x=>x.id),mapBlocks:arr(s?.mapLoot?.sources).map(x=>({terrain:x.terrain,block:x.block,placement:x.placement})),
    purchaseGatesIncomplete:extra?.purchaseGateStatus==='INCOMPLETE_PROJECTION',positiveBuyPrice:!!(s?.buyCost>0),
    status:!s?.exists?'ITEM_RULE_NOT_INDEXED':extra&&arr(extra.manufacture).length?'NEW_FIXED_MANUFACTURE':
      extra?'ITEM_FOUND_SUPPLY_UNRESOLVED':'EXISTING_SUPPLY_ENTRY'});
 }
 return rows.sort((a,b)=>a.id.localeCompare(b.id,'en'));
}
