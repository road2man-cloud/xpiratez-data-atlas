// Compressed static assets work on hosts without Content-Encoding configuration.
// Older browsers fetch the equivalent JSON. Failed requests are retryable.
const requests=new Map();
const fallbacks={
  "crafts-runtime":"progression","soldiers-runtime":"soldiers-index","soldiers-builds":"soldiers-index",
  "trainings-runtime":"trainings-index","training-raw-rules":"trainings-index",
  "manufacture-search":"manufacture-index","manufacture-runtime":"manufacture-index","soldier-research-labels":"progression-research"
};
// The career index covers a narrower subset than the full manufacture index.
// Admit only independently resolved, source-matched trophy item recipes.
// These are ordinary paid/consuming manufactures, not external item grants.
// v.o2 legacy itemSupply rows contain event IDs but can omit the actual
// item-only trigger scripts. All six routes below are witnessed by
// public/data/event-chunks/f.json.gz (STR_SCAVENGING_OPERATIONS).
// Only enrich matching positive randomOneOf grants; do not add inventory.
function restoreScavengingEventRoutes(data){
  const event='STR_SCAVENGING_OPERATIONS';
  const regionIds=['ARCTIC','ANTARCTICA','SIBERIA','NORTH_ATLANTIC','EUROPE','NORTH_AMERICA','SOUTH_AMERICA','NORTH_AFRICA','SOUTHERN_AFRICA','CENTRAL_ASIA','SOUTH_EAST_ASIA','AUSTRALASIA','PACIFIC'];
  const verified=[
    ['STR_SCAVENGING_OPERATIONS_1',23,['STR_CONTACT_SCAVENGERS']],
    ['STR_SCAVENGING_OPERATIONS_2',23,['STR_SCAVENGING_OPERATIONS']],
    ['STR_SCAVENGING_OPERATIONS_3',9,['STR_SCAVENGING_OPERATIONS','STR_AREAS_SOUTH']],
    ['STR_SCAVENGING_OPERATIONS_4',9,['STR_SCAVENGING_OPERATIONS','STR_AREAS_ASIA']],
    ['STR_SCAVENGING_OPERATIONS_5',9,['STR_SCAVENGING_OPERATIONS','STR_AREAS_EUROPE']],
    ['STR_SCAVENGING_OPERATIONS_6',9,['STR_SCAVENGING_OPERATIONS','STR_AREAS_AMERICA']]
  ];
  if(data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
     !data.meta?.source?.rules?.some(x=>x.file==='Piratez_Events.rul'||x.file?.endsWith('/Piratez_Events.rul')||x.file?.endsWith('\\\\Piratez_Events.rul'))||
     Object.values(data.eventResearchSources||data.researchEventSources||{}).some(xs=>Array.isArray(xs)&&xs.some(x=>x.event===event)))return;
  const scriptIds=Array.from({length:6},(_,i)=>event+'_'+(i+1));
  for(const region of regionIds){
    const supply=data.itemSupply['STR_LOOTBOX_SCAVENGING_'+region];
    if(!supply?.exists)continue;
    for(const grant of supply.eventGrants||[]){
      if(grant.event!==event||!Array.isArray(grant.scriptIds)||grant.scriptIds.length!==6||!scriptIds.every(id=>grant.scriptIds.includes(id))||
         !Array.isArray(grant.grants)||grant.grants.length!==1||grant.grants[0].mode!=='randomOneOf'||grant.grants[0].choices!==29||
         grant.directResearchAwards!=null&&(!Array.isArray(grant.directResearchAwards)||grant.directResearchAwards.length))continue;
      const routes=verified.filter(([id,odds,gates])=>gates.every(k=>data.researchRules?.[k])).map(([script,executionOdds,researchPositive])=>({
        script,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:100}],oneTimeEarlier:[],
        oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds,researchPositive,
        researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],
        soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],
        pactPositive:[],pactNegative:[],otherConditions:{}
      }));
      const existing=Array.isArray(grant.scriptRoutes)?grant.scriptRoutes:[];
      grant.directResearchAwards=[];
      grant.scriptRoutes=[...existing,...routes.filter(r=>!existing.some(x=>x.script===r.script))];
    }
  }
}
// Restore legacy item-only script links for the actual shared ALT4 specimen
// roots. Evidence: event-chunks/2.json.gz (STR_TROUBLESEEKING_ENEMY)
// and event-chunks/d.json.gz (STR_DUMBASS_SPONSORS), v.o2. These are
// occurrences with conditional item receipts, never inventory grants.
// Red wandering monsters: event-chunks/7.json.gz, exact v.o2 projection.
// Both fixed co-products must agree before any route is restored. No stock,
// score, event occurrence, timing or research flag is granted by this repair.
export function restoreRedWanderingItemEventRoutes(data){
  const event='STR_RED_WANDERING_MONSTERS',gate='STR_CAPTAIN_RED';
  if(data.meta?.mod?.version!=='v.o2'||
     data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
     !data.researchRules?.[gate]||
     Object.values(data.eventResearchSources||{}).concat(Object.values(data.researchEventSources||{}))
       .some(xs=>Array.isArray(xs)&&xs.some(x=>x.event===event)))return 0;
  const counts={STR_MUTANT_BLESSINGS:5,STR_MUTANT_COMPLAINT:3};
  const ids=[1,2,3].map(n=>'STR_CAPTAIN_RED_EVENTS_'+n);
  const routes=ids.map(script=>({script,mode:'weighted',monthWeights:[{month:0,weight:100,totalWeight:800}],
    oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:15,
    researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[],facilityPositive:[],facilityNegative:[],
    soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],
    pactPositive:[],pactNegative:[],otherConditions:{}}));
  const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
  const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
  const all=Object.entries(data.itemSupply||{}).flatMap(([item,supply])=>
    (Array.isArray(supply?.eventGrants)?supply.eventGrants:[]).filter(g=>g?.event===event).map(grant=>({item,supply,grant})));
  if(all.length!==2||!Object.keys(counts).every(id=>all.filter(x=>x.item===id).length===1))return 0;
  for(const {item,supply,grant} of all){
    if(!supply.exists||!same(grant.grants,[{mode:'everyMulti',count:counts[item]}])||
       !Array.isArray(grant.scriptIds)||!same([...grant.scriptIds].sort(),[...ids].sort())||
       (grant.directResearchAwards!=null&&(!Array.isArray(grant.directResearchAwards)||grant.directResearchAwards.length)))return 0;
    const old=grant.scriptRoutes;
    if(old!=null&&(!Array.isArray(old)||new Set(old.map(r=>r?.script)).size!==old.length||
       old.some(r=>!routes.some(expected=>same(r,expected)))))return 0;
  }
  // Validate the entire pair and every existing script before mutating either.
  let added=0;
  for(const {grant} of all){
    const old=grant.scriptRoutes||[];
    const missing=routes.filter(r=>!old.some(x=>x.script===r.script));
    added+=missing.length;
    grant.directResearchAwards=[];
    grant.scriptRoutes=[...old,...missing];
  }
  return added;
}
function restoreBlockerItemEventRoutes(data){
  restoreRedWanderingItemEventRoutes(data);
  if(data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return;
  const specs=[
    {event:'STR_TROUBLESEEKING_ENEMY',mode:'randomOneOf',choices:73,routes:[
      ...[1,2,3].map(n=>['STR_CAPTAIN_JACKDUMB_EVENTS_'+n,0,20,50,1335,['STR_CAPTAIN_JACKDUMB'],[]]),
      ['STR_TROUBLESEEKING_2',1,23,50,525,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_JACKDUMB'],[]],
      ['STR_TROUBLESEEKING_3',1,23,50,550,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_JACKDUMB'],[]],
      ['STR_TROUBLESEEKING_4',1,23,50,675,['STR_CAPTAINS_LOG_01','STR_CAPTAIN_DUMBASS','STR_CAPTAIN_SAINT'],[]]
    ]},
    {event:'STR_DUMBASS_SPONSORS',item:'STR_TROPHY_CREDIT_GOBLIN_ZAXX',mode:'everyMulti',count:50,routes:[
      ['STR_DUMBASS_SPONSORS',1,16,100,100,['STR_CAPTAIN_DUMBASS','STR_BOUNTY_HUNTING'],['STR_MESS_HALL']]
    ]}
  ];
  const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
  const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
  for(const spec of specs){
    if(Object.values(data.eventResearchSources||data.researchEventSources||{}).some(xs=>Array.isArray(xs)&&xs.some(x=>x.event===spec.event)))continue;
    if(spec.routes.some(([, , , , ,positive])=>positive.some(id=>!data.researchRules?.[id])))continue;
    const scripts=spec.routes.map(x=>x[0]),all=[];
    for(const [item,supply] of Object.entries(data.itemSupply||{})){
      if(!supply?.exists)continue;
      for(const grant of supply.eventGrants||[])if(grant.event===spec.event)all.push({item,grant});
    }
    if(all.some(({grant})=>grant.directResearchAwards!=null&&(!Array.isArray(grant.directResearchAwards)||grant.directResearchAwards.length)))continue;
    const matches=all.filter(({item,grant})=>(!spec.item||item===spec.item)&&
      Array.isArray(grant.scriptIds)&&grant.scriptIds.length===scripts.length&&scripts.every(id=>grant.scriptIds.includes(id))&&
      Array.isArray(grant.grants)&&grant.grants.length===1&&grant.grants[0].mode===spec.mode&&
      (spec.choices==null||grant.grants[0].choices===spec.choices)&&(spec.count==null||grant.grants[0].count===spec.count));
    if(!matches.length)continue;
    for(const [script,firstMonth,executionOdds,weight,totalWeight,researchPositive,facilityPositive] of spec.routes){
      const expected={script,mode:'weighted',monthWeights:[{month:0,weight,totalWeight}],oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,
        firstMonth,lastMonth:null,executionOdds,researchPositive,researchNegative:[],itemPositive:[],itemNegative:[],
        facilityPositive,facilityNegative:[],soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],
        countryPositive:[],countryNegative:[],pactPositive:[],pactNegative:[],otherConditions:{}};
      const existing=all.flatMap(({grant})=>Array.isArray(grant.scriptRoutes)?grant.scriptRoutes.filter(r=>r.script===script):[]);
      // Preserve independently indexed routes. Inconsistent source records
      // must not be overwritten or converted into an unconditional reward.
      if(existing.some(r=>!equal(r,expected)))continue;
      const canonical=existing[0]||expected;
      for(const {grant} of matches){
        grant.directResearchAwards=[];
        const prior=Array.isArray(grant.scriptRoutes)?grant.scriptRoutes:[];
        grant.scriptRoutes=[...prior.filter(r=>r.script!==script),canonical];
      }
    }
  }
}
// v.o2 event-chunks/6.json.gz, STR_GDX_EVENT_MONSTER_IN_MY_BED.
// Its raw randomItemList contains STR_RET_MECHTOID once in 28 entries,
// and researchList contains only STR_GDX_070. The legacy event-research
// projection retained just eight of the fifteen script routes. Restore
// the missing candidate routes and specimen link without crediting stock.
function restoreMechtoidEventRoute(data,itemIndex){
  if(data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return;
  const item='STR_RET_MECHTOID',event='STR_GDX_EVENT_MONSTER_IN_MY_BED',research='STR_GDX_070';
  if(!itemIndex.has(item)||!data.researchRules?.[research])return;
  const families=[
    ['STR_GDX_EVENT_ROMANCE_',3,'','STR_DOCTOR_X_A40',27,75,975,[]],
    ['STR_GDX_EVENT_ROMANCE_',4,'_LADY','STR_DOCTOR_X_A60',27,75,1625,[]],
    ['STR_GDX_EVENT_ROMANCE_',4,'_SORCERESS','STR_DOCTOR_X_A70',27,75,1625,[]],
    ['STR_GDX_EVENT_VAMPIRE_ROUTE_',4,'','STR_DOCTOR_X_VAMPIRE',36,175,1125,['STR_GDX_067']]
  ];
  const scripts=families.flatMap(([prefix,n,suffix,gate,odds,weight,totalWeight,researchPositive])=>
    Array.from({length:n},(_,i)=>({
      script:prefix+(i+1)+suffix,mode:'weighted',monthWeights:[{month:0,weight,totalWeight}],
      oneTimeEarlier:[],oneTimeWeight:null,oneTimeTotal:null,firstMonth:0,lastMonth:null,executionOdds:odds,
      researchPositive,researchNegative:[],itemPositive:[gate],itemNegative:[],facilityPositive:[],facilityNegative:[],
      soldierTypePositive:[],soldierTypeNegative:[],regionPositive:[],regionNegative:[],countryPositive:[],countryNegative:[],
      pactPositive:[],pactNegative:[],otherConditions:{}
    })));
  const ids=scripts.map(x=>x.script),byId=new Map(scripts.map(x=>[x.script,x]));
  if(scripts.some(x=>x.itemPositive.some(k=>!itemIndex.has(k))||x.researchPositive.some(k=>!data.researchRules[k])))return;
  const sources=data.eventResearchSources||data.researchEventSources||{};
  const src=(sources[research]||[]).find(x=>x.event===event);
  const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
  const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
  if(!src||src.resultMode!=='oneRandomResearch'||src.choiceCount!==1||
     !Array.isArray(src.scripts)||!src.scripts.length||!Array.isArray(src.scriptIds)||
     src.scriptIds.some(k=>!byId.has(k))||src.scripts.some(x=>!same(x,byId.get(x.script))))return;
  // Independent existing specimen rows must witness the same event pool.
  const witness=(data.itemSupply.STR_GNOME_MAD?.eventGrants||[]).find(g=>g.event===event);
  if(!witness||!same(witness.grants,[{mode:'randomOneOf',choices:28}])||!same(witness.scriptIds,ids))return;
  const old=data.itemSupply[item]||{},grants=Array.isArray(old.eventGrants)?old.eventGrants:[];
  const existing=grants.find(g=>g.event===event);
  if(existing&&(!same(existing.grants,witness.grants)||!same(existing.scriptIds,ids)))return;
  src.scripts=[...src.scripts,...scripts.filter(x=>!src.scripts.some(y=>y.script===x.script))];
  src.scriptIds=[...new Set([...src.scriptIds,...ids])];
  if(!existing)data.itemSupply[item]={...old,exists:true,eventGrants:[...grants,{event,grants:[{mode:'randomOneOf',choices:28}],scriptIds:ids}]};
}
// The modern-data builder stores a complete script route on item grants,
// but historically capped the research source's scriptIds at eight.
// Older projections can also omit some of the corresponding script rows.
// Restore only the missing routes witnessed by the same v.o2 projection;
// an item or an event is never awarded by this repair.
export function restoreProjectedEventScriptRoutes(data,limit=100){
  if(data.meta?.mod?.version!=='v.o2'||
     data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return 0;
  const list=x=>Array.isArray(x)?x:[];
  const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?
    Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
  const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
  const researchSources=data.eventResearchSources||data.researchEventSources||{};
  const candidates=new Map();
  // Prefer the common bottlenecks in the latest ALT4 root trace.
  const priorities=new Set(['STR_WASTELAND_SORCERESS','STR_GDX_011','STR_GDX_064',
    'STR_WIZ_002','STR_LFS_001','STR_LFS_002','STR_DOCTOR_X',
    'STR_DOCTOR_X_A35','STR_DOCTOR_X_A40','STR_DOCTOR_X_A60','STR_DOCTOR_X_A70',
    'STR_DOCTOR_X_VAMPIRE','STR_NEWSPAPER','STR_SECTOID_COMMANDER','STR_MUTON_COMMANDER',
    'STR_VAMPIRE_BLOOD','STR_VAMPIRE_BAT_TERRORIST','STR_VAMPIRE_DUDE','STR_VAMPIRE_GAL',
    'STR_VAMPIRE_KNIGHT','STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD',
    'STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES','STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES_PREQ',
    'STR_TROPHY_CREDIT_WIZ_BIZ','STR_TROPHY_TARGET_100_WIZ_BIZ','STR_TEC_110',
    'STR_APOC_MARAUDER','STR_AQUAMAN_CORPSE','STR_AQUAMAN_TERRORIST',
    'STR_DOCTOR_X_KNIGHT_60','STR_EXPERIMENT_VICTIM','STR_FORTUNA_ANOMALY']);
  for(const [research,rows] of Object.entries(researchSources)){
    for(const source of list(rows)){
      // A projection may retain its explicit script IDs but omit every
      // corresponding row. It is repairable only with the complete,
      // nonconflicting same-event item-grant witness checked below.
      if(typeof source.event!=='string'||!Array.isArray(source.scriptIds)||
         !source.scriptIds.length||source.scriptIds.some(id=>typeof id!=='string'||!id)||
         source.scripts!=null&&!Array.isArray(source.scripts))continue;
      const explicitIds=new Set(list(source.scripts).map(x=>x?.script));
      if(source.scriptIds.length!==8&&explicitIds.size===source.scriptIds.length&&
         source.scriptIds.every(id=>explicitIds.has(id)))continue;
      const group=candidates.get(source.event)||{event:source.event,sources:[],priority:0};
      group.sources.push({research,source});
      if(priorities.has(research))group.priority=1;
      candidates.set(source.event,group);
    }
  }
  const witnesses=new Map();
  for(const [item,supply] of Object.entries(data.itemSupply||{})){
    if(!supply?.exists)continue;
    for(const grant of list(supply.eventGrants)){
      const group=candidates.get(grant.event);
      if(!group)continue;
      if(priorities.has(item))group.priority=1;
      if(!Array.isArray(grant.scriptRoutes)||!grant.scriptRoutes.length||
         !Array.isArray(grant.scriptIds)||!Array.isArray(grant.grants)||!grant.grants.length)continue;
      const routes=new Map();
      let ok=true;
      for(const route of grant.scriptRoutes){
        if(typeof route?.script!=='string'||!grant.scriptIds.includes(route.script)||
           routes.has(route.script)&&!same(routes.get(route.script),route)){ok=false;break;}
        routes.set(route.script,route);
      }
      if(!ok||new Set(grant.scriptIds).size!==routes.size||grant.scriptIds.some(id=>!routes.has(id)))continue;
      const old=witnesses.get(grant.event);
      if(!old)witnesses.set(grant.event,{routes,conflict:false});
      else if(old.routes.size!==routes.size||[...routes].some(([id,route])=>!same(old.routes.get(id),route)))old.conflict=true;
    }
  }
  let repaired=0;
  for(const group of [...candidates.values()].sort((a,b)=>b.priority-a.priority).slice(0,limit)){
    const witness=witnesses.get(group.event);
    // Full rows already present on a research source are direct witnesses.
    // For omitted rows require a complete matching item-grant projection.
    if(witness?.conflict)continue;
    for(const {research,source} of group.sources){
      if(!data.researchRules?.[research])continue;
      const existing=new Map();
      let ok=true;
      for(const route of list(source.scripts)){
        if(typeof route?.script!=='string'||existing.has(route.script)&&!same(existing.get(route.script),route)||
           witness&&(!witness.routes.has(route.script)||!same(witness.routes.get(route.script),route))){ok=false;break;}
        existing.set(route.script,route);
      }
      const full=witness?.routes||existing;
      if(!ok||source.scriptIds.some(id=>!full.has(id)))continue;
      // Never replace gate contents, remove an existing script, or credit
      // an occurrence. The common event validator still checks every gate.
      const additional=[...full].filter(([id])=>!existing.has(id)).map(([,route])=>route);
      const ids=[...new Set([...source.scriptIds,...full.keys()])];
      if(!additional.length&&ids.length===source.scriptIds.length)continue;
      source.scripts=[...list(source.scripts),...additional];
      source.scriptIds=ids;
      repaired++;
    }
  }
  return repaired;
}
// v.o2 enemy-force-support.json.gz: STR_ATTACK_BANDIT_RAID data row
// index 4 has one rank-1 unit at all five difficulties; every item level
// 0..4 includes STR_NEWSPAPER. enemy-force-chunks/1.json.gz supplies the
// objective wave 2 / STR_BANDIT raceBonus.missionCustomDeploy and the
// unrestricted recurringTerrorNoPenalty1 script (firstMonth 1, odds 15).
// Only the independently witnessed deployment equipment is indexed.
// Mission appearance, victory and intact item recovery remain assumptions.
export function restoreNewspaperDeploymentRoute(data,itemIndex){
  const item='STR_NEWSPAPER',deployment='STR_ATTACK_BANDIT_RAID';
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return false;
  const row=itemIndex.get(item),rule=data.researchRules?.[item];
  if(!row?.sourceFiles?.includes('Piratez.rul')||!rule?.needItem||rule.neededItem!==item||row.fields?.recover===false||row.fields?.fixedWeapon===true)return false;
  const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
  if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentItemSet'&&x.deployment===deployment&&x.deploymentRow===4))return false;
  const source={placement:'deploymentItemSet',deployment,deploymentRow:4,count:1,itemLevels:[0,1,2,3,4],
    missionPaths:[{deployment,mission:'STR_MUTANT_POGROM_DISTRESS_NO_PENALTY',script:'recurringTerrorNoPenalty1',
      race:'STR_BANDIT',wave:2,executionOdds:15,firstMonth:1,lastMonth:-1,
      monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:0},{month:3,weight:35},{month:8,weight:20}],
      researchPositive:[],researchNegative:[],itemPositive:[],itemNegative:[]}]};
  data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
  return true;
}
// v.o2 enemy-force-support: GDX duel row 1 / rank 20, quantity one
// and all five item sets contain OCCULAR and ACADEMY_CORPSE.
// enemy-force-chunks/f: gdxDuelMission is a bounded quest, not a
// recurring loot farm. Only equipment is admitted, not live captures.
// v.o2 enemy-force-support and enemy-force-chunks/3: Escape Tower
// row 2, rank 2, minimum three at every difficulty; all five item levels
// include the assassination trophy. Admit only one conditional receipt.
export function restoreEscapeTowerTrophyRoute(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return false;
  const item='STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',deployment='STR_LOC_ESCAPE_TOWER';
  const gate='STR_BOUNTY_HUNTING_C_PASS',negative='STR_BOUNTY_HUNTING_A_PASS';
  const row=itemIndex.get(item),rule=data.researchRules?.[item];
  if(!row?.sourceFiles?.includes('Piratez.rul')||row.fields?.recover===false||row.fields?.fixedWeapon===true||
     !rule?.needItem||(rule.neededItem??item)!==item||!data.researchRules?.[gate])return false;
  const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
  if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentItemSet'&&x.deployment===deployment))return false;
  const missionPaths=[{deployment,mission:deployment,script:'mageEscapeTower',race:'STR_CIVILIANZ_1',wave:1,
    executionOdds:15,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],
    researchPositive:[gate],researchNegative:[],itemPositive:[],itemNegative:[]}];
  if(data.researchRules?.[negative])missionPaths.push({...missionPaths[0],script:'mageEscapeTower1',researchNegative:[negative]});
  const source={placement:'deploymentItemSet',deployment,deploymentRow:2,count:1,itemLevels:[0,1,2,3,4],oncePerCampaign:true,missionPaths};
  data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
  return true;
}

export function restoreDoctorDuelEquipmentRoutes(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return 0;
  const deployment='STR_LOC_GDX_DUEL',positive='STR_GDX_010',negative='STR_LOC_GDX_DUEL_DONE';
  if(!data.researchRules?.[positive]||!data.researchRules?.[negative])return 0;
  let added=0;
  for(const item of ['STR_OCCULAR','STR_ACADEMY_CORPSE']){
    const row=itemIndex.get(item);
    if(!row?.sourceFiles?.some(x=>x==='Piratez.rul'||x==='Piratez_Factions.rul')||row.fields?.recover===false||row.fields?.fixedWeapon===true)continue;
    const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
    if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentItemSet'&&x.deployment===deployment&&x.deploymentRow===1))continue;
    const source={placement:'deploymentItemSet',deployment,deploymentRow:1,count:1,itemLevels:[0,1,2,3,4],oncePerCampaign:true,
      missionPaths:[{deployment,mission:deployment,script:'gdxDuelMission',race:'STR_RACE_QUEST',wave:1,
        executionOdds:70,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],
        researchPositive:[positive],researchNegative:[negative],itemPositive:[],itemNegative:[]}]};
    data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
    added++;
  }
  return added;
}
// v.o2 source projection: enemy-force-support (STR_LOC_GDX_DUEL row 1,
// rank 20, one unit at every difficulty; STR_RACE_QUEST rank 20 is
// STR_DOCTOR_X with probability 1; unit capturable is unspecified).
// OXCE defaults capturable to true and liveAlien to the matching item ID.
// Treat a successful live capture and safe return as a conditional witness,
// not a mission reward or an equipped item; do not certify the actual battle.
// The source projection does not expose an explicit liveAlien override.
export function restoreDoctorDuelCaptureRoute(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return false;
  const item='STR_DOCTOR_X',deployment='STR_LOC_GDX_DUEL',positive='STR_GDX_010',negative='STR_LOC_GDX_DUEL_DONE';
  const row=itemIndex.get(item),rule=data.researchRules?.[item];
  if(!row?.sourceFiles?.includes('Piratez_Factions.rul')||row.fields?.recover===false||row.fields?.fixedWeapon===true||
     !rule?.needItem||!rule.destroyItem||(rule.neededItem??item)!==item||
     !data.researchRules?.[positive]||!data.researchRules?.[negative])return false;
  const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
  if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentLiveCapture'&&x.deployment===deployment&&x.captureUnit===item))return false;
  const source={placement:'deploymentLiveCapture',deployment,deploymentRow:1,count:1,captureUnit:item,captureRank:20,oncePerCampaign:true,
    missionPaths:[{deployment,mission:deployment,script:'gdxDuelMission',race:'STR_RACE_QUEST',wave:1,
      executionOdds:70,firstMonth:0,lastMonth:-1,monthWeights:[{month:0,weight:100}],raceWeights:[{month:0,weight:100}],
      researchPositive:[positive],researchNegative:[negative],itemPositive:[],itemNegative:[]}]};
  data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
  return true;
}
async function completeModernSpecimenIndex(url,data){
  const recipes=[
    ['STR_BOUNTY_HUNTING_PRIZE_BANK_FAVORS',{STR_TROPHY_CREDIT_GOBLIN_ZAXX:700},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES',{STR_TROPHY_CREDIT_WIZ_BIZ:2000},[]],
    // manufacture-chunks/0.json: literal 500-credit implicit trophy output.
    ['STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD',{STR_TROPHY_CREDIT_WIZ_BIZ:500},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_SAYA',{STR_TROPHY_CREDIT_MUTANT_ALLIANCE:3750},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_DATING_SAYA',{STR_TROPHY_CREDIT_MUTANT_ALLIANCE:2000},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_ALLIANCE_FAVORS',{STR_TROPHY_CREDIT_MUTANT_ALLIANCE:600},[]],
    ['STR_BOUNTY_HUNTING_C_PASS',{STR_GLAMOUR:200},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_PEACEMAKER',{STR_TROPHY_CREDIT_JACK:300},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_EAGLE',{STR_TROPHY_CREDIT_JACK:500},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_PIRANHA',{STR_TROPHY_CREDIT_JACK:550},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_BLACK_ADDER',{STR_TROPHY_CREDIT_GOBLIN_ZAXX:150},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_MINI_SHOTGUN',{STR_TROPHY_CREDIT_GOBLIN_ZAXX:125},[]],
    ['STR_BOUNTY_HUNTING_PRIZE_HARPOON_CARBINE',{STR_TROPHY_CREDIT_GOBLIN_ZAXX:300},[]],
    ['STR_TROPHY_GAMBLER',{STR_GLAMOUR:36,STR_MELON:7,STR_EGGPLANT:7,STR_BANANAS:7,STR_PUMPKIN:7,STR_RED_PEPPER:7,STR_GRAPES:7,STR_ORANGE:7},['GAMB']]
  ];
  if(!/(?:^|\/)soldiers-modern-index\.json(?:\?|$)/.test(url)||data?.meta?.mod?.version!=='v.o2'||!data.itemSupply)return data;
  restoreScavengingEventRoutes(data);
  restoreBlockerItemEventRoutes(data);
  restoreProjectedEventScriptRoutes(data);
  const missing=recipes.filter(([id])=>!data.itemSupply[id]?.manufacture?.some(r=>r.id===id)&&data.researchRules?.[id]?.needItem===true&&data.researchRules[id].neededItem===id&&data.researchRules[id+'_PREQ']);
  const fruitIds=['STR_BOOK_OF_SERMONS','STR_MELON','STR_EGGPLANT','STR_BANANAS','STR_PUMPKIN','STR_RED_PEPPER','STR_GRAPES','STR_ORANGE'];
  const missingFruit=fruitIds.filter(id=>!data.itemSupply[id]?.exists&&data.researchRules?.[id]?.needItem===true&&data.researchRules[id].neededItem===id);
  // These specific acquisition roots have independent positive recipe
  // witnesses in the same v.o2 manufacture index. Do not grant stock here.
  const rootSpecimenRecipes=[
    ['STR_BOOK_OF_SERMONS','STR_CASINO_KUPON_1_RECLAIM','random'],
    ['STR_BOOK_OF_SERMONS','STR_CASINO_KUPON_2_RECLAIM','random'],
    ['STR_BOOK_OF_SERMONS','STR_CASINO_KUPON_3_RECLAIM','random'],
    ['STR_BOOK_OF_SERMONS','STR_LOOTBOX_EXPEDITION_EX','random'],
    ['STR_NINJA_SCROLL','STR_SPY_ON_NINJAS','random'],
    ['STR_DOCTOR_X_A60','STR_MARRY_DR_X','fixed'],
    ['STR_DOCTOR_X_C100','STR_VAMPIRIZE_DR_X','fixed'],
    // ALT4 2064: independently witnessed v.o2 fixed output in
    // manufacture-chunks/7.json. One live vampire, MED, research,
    // cost 2000 -> 13 blood, 2 teeth, 1 brain. Existing checks validate
    // every literal material, gate and coproduct before admitting a row.
    ['STR_VAMPIRE_BLOOD','STR_VAMPIRE_DUDE_EXTRACTION','fixed'],
    ['STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD','STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD','fixed'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_BIG_EX','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_AUSTRALASIA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_CENTRAL_ASIA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_EUROPE','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_NORTH_AFRICA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_NORTH_AMERICA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_NORTH_ATLANTIC','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_PACIFIC','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_SOUTH_AMERICA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_SOUTH_EAST_ASIA','random'],
    ['STR_NECROPLANE_PARTS','STR_LOOTBOX_SCAVENGING_SOUTHERN_AFRICA','random'],
    ['STR_SIDEWINDER_MISSILES','STR_LOOTBOX_SUPPLIES_EX','random'],
    ['STR_RETICULAN_LASER_GUN','STR_WASTELANDER_BACKPACK_EX','random']
  ];
  // The latest ALT4 checkpoint identifies these shared acquisition roots.
  // A material need not be a research topic to be a legitimate specimen source.
  const priorityRoots=[
    // Shared acquisition roots through ALT4 checkpoint 1529 (1118 research).
    'STR_RETICULAN_LASER_GUN','STR_WASTELANDER_BACKPACK','STR_MARSEC_BODYGUARD',
    'STR_NEWSPAPER','STR_DOCTOR_X','STR_DOCTOR_X_A70','STR_DOCTOR_X_A40',
    'STR_DOCTOR_X_A35','STR_DOCTOR_X_VAMPIRE','STR_CODE_GOVT_RET','STR_OCCULAR',
    'STR_NECROPLANE_PARTS','STR_RET_SECTOGRE','STR_OFFERING_TO_PURPLE_BLOOM','STR_MUTANT_BLESSINGS',
    ...['ARCTIC','ANTARCTICA','SIBERIA','NORTH_ATLANTIC','EUROPE','NORTH_AMERICA','SOUTH_AMERICA','NORTH_AFRICA','SOUTHERN_AFRICA','CENTRAL_ASIA','SOUTH_EAST_ASIA','AUSTRALASIA','PACIFIC'].map(region=>'STR_LOOTBOX_SCAVENGING_'+region),
    'STR_LOOTBOX_BIG','STR_TROPHY_CREDIT_GOBLIN_ZAXX','STR_GOLD_MYSTERIOUS_CAVE_STORAGE',
    'STR_BOUNTY_HUNTING_PRIZE_BANK_FAVORS','STR_GUILD_ENGINEER','STR_CHURCH_COMMANDER',
    'STR_MUTON_COMMANDER','STR_SECTOID_COMMANDER','STR_DOCTOR_X_A60','STR_GUILD_COMMANDER',
    'STR_UFO_POWER_SOURCE_SMALL','STR_REBEL_BUGEYE_TRAITOR',
    'STR_SPARTAN_CAPTAIN','STR_RET_HYBRID_BANDIT','STR_RET_PEON','STR_RET_MECHTOID'
  ];
  const missingRecipe=([item,recipe,kind])=>!data.itemSupply[item]?.[kind==='fixed'?'manufacture':'randomManufacture']?.some(r=>r.id===recipe);
  const missingRoots=rootSpecimenRecipes.filter(missingRecipe);
  const hash=data.meta.source?.metadataSha256;
  if(typeof hash!=='string'||!hash)return data;
  try{
    const response=await fetch(url.replace(/soldiers-modern-index\.json(?:\?.*)?$/,'manufacture-v2-index.json'));
    if(!response.ok)return data;
    const index=await response.json();
    if(index.meta?.sourceVersion!=='v.o2'||!index.meta.sourceFiles?.some(x=>x.path==='metadata.yml'&&x.sha256===hash))return data;
    for(const [id,materials,baseFunctions] of missing){
      const row=index.entries?.find(x=>x.id===id),f=row?.fields,links=row?.links;
      // OXCE's implicit product is the recipe ID. Require a resolved item
      // link, exact material and research evidence and a non-person output.
      if(!f||f.category!=='STR_TROPHIES'||f.producedItems!=null||f.randomProducedItems!=null||f.spawnedPersonType!=null||f.spawnedPerson!=null||
         !Array.isArray(links?.producedItems)||links.producedItems.length!==1||links.producedItems[0]!==id||
         !Array.isArray(links.unresolvedItemRefs)||links.unresolvedItemRefs.length||
         !Array.isArray(f.requires)||f.requires.length!==1||f.requires[0]!==id+'_PREQ'||
         Object.keys(f.requiredItems||{}).length!==Object.keys(materials).length||
         Object.entries(materials).some(([material,quantity])=>f.requiredItems?.[material]!==quantity)||
         !Array.isArray(links.requiredItems)||links.requiredItems.length!==Object.keys(materials).length||
         Object.keys(materials).some(material=>!links.requiredItems.includes(material))||
         !Array.isArray(f.requiresBaseFunc||[])||JSON.stringify([...(f.requiresBaseFunc||[])].sort())!==JSON.stringify([...baseFunctions].sort())||
         f.cost!==0)continue;
      // Resolved ingredient links establish the recipe, not possession or an
      // acquisition method. Missing ingredients still block normal replay.
      const old=data.itemSupply[id]||{};
      data.itemSupply[id]={...old,exists:true,manufacture:[...(old.manufacture||[]),{id,quantity:1,implicit:true,requires:f.requires,
        requiredItems:f.requiredItems,requiresBaseFunc:f.requiresBaseFunc||[],cost:f.cost}]};
    }
    // Reconnect only the inspected missing recipes. Both the item and
    // manufacture projections must match the same source metadata. No
    // implicit drops, free items or unconditional random results are added.
    if(missingRoots.length||priorityRoots.length){
      const response=await fetch(url.replace(/soldiers-modern-index\.json(?:\?.*)?$/,'items-v2-index.json'));
      if(response.ok){
        const items=await response.json();
        if(items.meta?.sourceVersion==='v.o2'&&items.meta.sourceFiles?.some(x=>x.path==='metadata.yml'&&x.sha256===hash)&&Array.isArray(items.items)){
          const itemIndex=new Map(items.items.map(x=>[x.id,x]));
          restoreMechtoidEventRoute(data,itemIndex);
          restoreNewspaperDeploymentRoute(data,itemIndex);
          restoreDoctorDuelEquipmentRoutes(data,itemIndex);
          restoreEscapeTowerTrophyRoute(data,itemIndex);
          restoreDoctorDuelCaptureRoute(data,itemIndex);
          restoreDoomTowerCaptureRoutes(data,itemIndex);
          restoreCommanderAndBogeymanCaptureRoutes(data,itemIndex);
          restoreLateCampaignCaptureRoutes(data,itemIndex);
          const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
          const ids=x=>x==null?[]:Array.isArray(x)&&x.every(k=>typeof k==='string'&&k)?[...new Set(x)].sort():null;
          const quantities=x=>x!=null&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,n])=>itemIndex.has(k)&&valid(n))?x:null;
          const same=(a,b)=>a!==null&&b!==null&&JSON.stringify(a)===JSON.stringify(b);
          const materialSignature=x=>Object.entries(x||{}).sort(([a],[b])=>a.localeCompare(b));
          // Independently indexed primary research side effects are another
          // real supply lane. The v2 projection includes the literal
          // spawnedItem but may omit spawnedItemCount. As in the modern
          // index generator (minimum one), retain only the conservative
          // one-unit lower bound unless a positive explicit count exists.
          // No inferred spawnedItemList entries, lookup awards, or stock.
          const rewardByItem=new Map();
          try{
            const response=await fetch(url.replace(/soldiers-modern-index\.json(?:\?.*)?$/,'research-v2-index.json'));
            if(response.ok){
              const research=await response.json(),manifest=index.meta?.sourceManifestSha256;
              if(typeof manifest==='string'&&manifest&&items.meta?.sourceManifestSha256===manifest&&
                 research.meta?.sourceVersion==='v.o2'&&research.meta.sourceManifestSha256===manifest&&
                 research.meta.sourceFiles?.some(x=>x.path==='metadata.yml'&&x.sha256===hash)&&Array.isArray(research.entries)){
                for(const row of research.entries){
                  const f=row.fields,item=f?.spawnedItem,rule=data.researchRules?.[row.id];
                  if(typeof item!=='string'||!itemIndex.has(item)||!rule||
                     !Array.isArray(row.sourceFiles)||!row.sourceFiles.length||
                     !same(ids(f.requires),ids(rule.requires))||!same(ids(f.dependencies),ids(rule.dependencies))||
                     !same(ids(f.requiresBaseFunc),ids(rule.requiresBaseFunc))||
                     (f.needItem??false)!==!!rule.needItem||
                     (rule.needItem&&(f.neededItem??row.id)!==(rule.neededItem??row.id)))continue;
                  const count=f.spawnedItemCount==null?1:f.spawnedItemCount;
                  if(!valid(count))continue;
                  const list=rewardByItem.get(item)||[];
                  list.push({research:row.id,count});rewardByItem.set(item,list);
                }
              }
            }
          }catch{/* Preserve independent manufacture repair if research data is unavailable. */}
          // Discover additional positive output witnesses for the bounded
          // blocker frontier and its actual material dependencies. This is
          // a supply index repair only; the existing replay still decides
          // whether a recipe is reachable, including mutually exclusive gates.
          const byOutput=new Map();
          const rows=new Map(index.entries.map(row=>[row.id,row]));
          // v.o2: the three omitted manufacture costs use the engine's
          // zero default. Match exact literal drill rules before restoring
          // that default; leave all other missing-cost recipes untouched.
          const anomalyDrillRecipes=new Map([
            ['STR_USE_DRILL_GRAY',['STR_CHOOSE_GRAY_QUERY','STR_FORTUNA_ANOMALY']],
            ['STR_USE_DRILL_GOLD',['STR_CHOOSE_GOLD_QUERY','STR_FUEGO_ANOMALY']],
            ['STR_USE_DRILL_RED',['STR_CHOOSE_RED_QUERY','STR_METALLO_ANOMALY']],
            ['STR_USE_DRILL_GREEN',['STR_CHOOSE_GREEN_QUERY','STR_VENTURA_ANOMALY']]
          ]);
          const recipeFields=row=>{
            const f=row?.fields,spec=anomalyDrillRecipes.get(row?.id);
            if(!spec||!f||!row.sourceFiles?.includes('Piratez.rul')||
               f.category!=='STR_SPECIAL_PROJECT'||f.randomProducedItems!=null||
               f.spawnedPersonType!=null||f.spawnedPerson!=null||
               (Object.hasOwn(f,'cost')&&f.cost!==0)||f.time!==1||f.space!==70||f.refund!==true||
               !same(ids(f.requires),['STR_TINY_DRILL_INVESTIGATION_DEP',spec[0]].sort())||
               !same(ids(f.requiresBaseFunc),[])||
               !same(materialSignature(f.requiredItems),materialSignature({STR_TINY_DRILL:1,STR_MENACING_HULL:1}))||
               !same(materialSignature(f.producedItems),materialSignature({[spec[1]]:1})))return f;
            return {...f,cost:0};
          };
          // v.o2: these two recipes produce guaranteed mutant blessings
          // independently of their weighted bonus draw. OXCE Production
          // processes getProducedItems before getRandomProducedItems.
          // Keep the fixed lower bound; do not infer or credit a random roll.
          const mixedFixedRecipes=new Set(['STR_CIVILIAN_TRIBAL_BOUNTY','STR_LIZARDMAN_STATUE_EX','STR_AQUAMAN_TERRORIST_PITFIGHT']);
          const addWitness=(item,row,kind)=>{
            if(!itemIndex.has(item))return;
            const list=byOutput.get(item)||[];
            list.push([item,row.id,kind]);byOutput.set(item,list);
          };
          for(const row of index.entries){
            const f=recipeFields(row),links=row.links;
            if(!f||f.spawnedPersonType!=null||f.spawnedPerson!=null||
               !Number.isSafeInteger(f.cost)||f.cost<0||
               !Array.isArray(links?.unresolvedItemRefs)||links.unresolvedItemRefs.length)continue;
            const requires=ids(f.requires),functions=ids(f.requiresBaseFunc),materials=quantities(f.requiredItems??{});
            if(requires===null||functions===null||!materials||requires.some(k=>!data.researchRules[k])||
               !same(ids(links.requiredItems),Object.keys(materials).sort()))continue;
            if(f.randomProducedItems!=null){
              const pool=f.randomProducedItems;
              // Fixed coproducts do not invalidate an independent random
              // output. Keep their existing replay treatment unchanged.
              const fixed=quantities(f.producedItems??{});
              if(!fixed||!same(ids(links.producedItems),Object.keys(fixed).sort())||!Array.isArray(pool)||!pool.length||
                 !pool.every(x=>Array.isArray(x)&&x.length===2&&Number.isSafeInteger(x[0])&&x[0]>=0&&quantities(x[1])!==null)||
                 !valid(pool.reduce((n,x)=>n+x[0],0)))continue;
              const outputs=new Set(pool.filter(([weight])=>valid(weight)).flatMap(([,out])=>Object.keys(out)));
              // Index positive net output; actual seed inventory is required by replay.
              for(const item of outputs)if(!Object.hasOwn(fixed,item)&&pool.some(([weight,out])=>valid(weight)&&valid(out[item])&&out[item]>(materials[item]||0)))addWitness(item,row,'random');
              if(mixedFixedRecipes.has(row.id)&&f.producedItems!=null)
                for(const item of Object.keys(fixed))if(fixed[item]>(materials[item]||0))addWitness(item,row,'fixed');
            }else{
              const implicit=f.producedItems==null;
              const outputs=implicit?(itemIndex.has(row.id)?{[row.id]:1}:null):quantities(f.producedItems);
              if(!outputs||!same(ids(links.producedItems),Object.keys(outputs).sort()))continue;
              for(const item of Object.keys(outputs))if(outputs[item]>(materials[item]||0))addWitness(item,row,'fixed');
            }
          }
          const frontier=[...new Set(priorityRoots.filter(id=>itemIndex.has(id)))],seen=new Set(frontier),known=new Set(missingRoots.map(x=>x.join('|')));
          let frontierLimit=100,researchLimit=100;
          const enqueue=material=>{
            if(seen.size>=frontierLimit||seen.has(material)||!itemIndex.has(material))return;
            seen.add(material);frontier.push(material);
          };
          // Follow actual research prerequisites to their required samples.
          // These are candidate-source discovery only, not mandatory paths
          // or grants; the original forward replay still decides eligibility.
          const visitedResearch=new Set();
          const enqueueResearch=root=>{
            const todo=Array.isArray(root)?[...root]:[root];
            for(let j=0;j<todo.length&&visitedResearch.size<researchLimit;j++){
              const id=todo[j],rule=data.researchRules?.[id];
              if(!rule||visitedResearch.has(id))continue;
              visitedResearch.add(id);
              if(rule.needItem)enqueue(rule.neededItem||id);
              for(const dep of [...(ids(rule.requires)||[]),...(ids(rule.dependencies)||[])])
                if(!visitedResearch.has(dep))todo.push(dep);
            }
          };
          for(const id of ['STR_GDX_064','STR_AERODYNAMICS','STR_CYDONIA_OR_BUST','STR_MARS_CAPSULE',
            'STR_BASIC_INTERCEPTOR','STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60'])enqueueResearch(id);
          let frontierCursor=0;
          const processFrontier=()=>{
          for(;frontierCursor<frontier.length;frontierCursor++){
            const item=frontier[frontierCursor];
            const old=data.itemSupply[item]||{};
            const grants=Array.isArray(old.researchGrants)?old.researchGrants:[];
            const missingGrants=(rewardByItem.get(item)||[]).filter(g=>!grants.some(x=>x.research===g.research));
            if(missingGrants.length)data.itemSupply[item]={...old,exists:true,researchGrants:[...grants,...missingGrants]};
            for(const grant of [...grants,...missingGrants])enqueueResearch(grant.research);
            // Existing projected recipes can be valid even if their input
            // acquisition routes are absent. Follow only actual source-matched
            // recipe rows; never create inventory from an unresolved link.
            const supply=data.itemSupply[item];
            for(const existing of [...(supply?.manufacture||[]),...(supply?.randomManufacture||[])]){
              const f=rows.get(existing.id)?.fields;
              if(!f||!same(materialSignature(existing.requiredItems),materialSignature(f.requiredItems)))continue;
              for(const material of Object.keys(f.requiredItems||{}))enqueue(material);
            }
            for(const witness of byOutput.get(item)||[]){
              const key=witness.join('|');
              if(!known.has(key)&&missingRecipe(witness)){known.add(key);missingRoots.push(witness);}
              for(const material of Object.keys(rows.get(witness[1]).fields.requiredItems||{}))enqueue(material);
            }
          }
          };
          // Preserve the existing acquisition projection first: previously
          // replayed ledger actions may depend on those repaired rows.
          processFrontier();
          // ALT4 1538: industrial printer blocks both Mars capsule and
          // commander progression; the first-contact/TEC and commander
          // chains still contain unresolved specimens. Give these distinct
          // research cones a shared breadth-first pass instead of allowing
          // the old first 100 research nodes to starve every later root.
          // Only independently indexed items, recipes and reward witnesses
          // are admitted by the same checks above. Never grant stock.
          frontierLimit=seen.size+100;
          researchLimit=visitedResearch.size+100;
          for(const item of ['STR_INDUSTRIAL_PRINTER','STR_ACADEMY_PIONEER',
            'STR_AQUAMAN_CORPSE','STR_AQUAMAN_TERRORIST','STR_CHURCH_ELITE',
            'STR_REAPER_TERRORIST','STR_CIVILIAN_TRIBAL','STR_REAPER_CAVALRY_TERRORIST',
            'STR_ERIDIAN_BEASTMASTER','STR_JOURNEY_NOTES','STR_BOUNTY_HUNTING_PRIZE_JACK_FAVOR',
            'STR_BANDIT_PMC','STR_ETHEREAL_COMMANDER','STR_ETHEREAL_LEADER'])enqueue(item);
          enqueueResearch(['STR_INDUSTRIAL_PRINTER','STR_MARS_CAPSULE','STR_COMMANDER_PLUS',
            'STR_TEC_178','STR_TEC_177','STR_TEC_100','STR_TEC_183_DEP','STR_GDX_053',
            'STR_TEC_190','STR_ZAN_01','STR_DOCTOR_X_KNIGHT_60','STR_CYDONIA_OR_BUST',
            'STR_CAPTAINS_RANK_05','STR_CAPTAINS_RANK_06','STR_CHURCH_COMMANDER']);
          processFrontier();
          // ALT4 1605: preserve previous witnesses and recover two verified supply cones.
          frontierLimit=seen.size+100;
          researchLimit=visitedResearch.size+100;
          for(const recipe of ['STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES','STR_VAMPIRIZE_DR_X']){
            const f=rows.get(recipe)?.fields;
            if(!f)continue;
            enqueueResearch(ids(f.requires)||[]);
            for(const material of Object.keys(f.requiredItems||{}))enqueue(material);
          }
          for(const item of ['STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES','STR_DOCTOR_X_C100','STR_DOCTOR_X_C75','STR_DOCTOR_X_VAMPIRE','STR_TROPHY_CREDIT_WIZ_BIZ'])enqueue(item);
          enqueueResearch(['STR_DOCTOR_X_C100','STR_DOCTOR_X_VAMPIRE','STR_GDX_044','STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES_PREQ','STR_CUSTOMER_WIZ_BIZ']);
          processFrontier();
          // ALT4 1709: GDX_010 is a lookup of HOSTAGE_LOVER_OF_DR_X,
          // not a separately obtainable specimen. The v.o2 research projection
          // explicitly records GDX_009.spawnedItem = HOSTAGE_LOVER_OF_DR_X.
          // Traverse this omitted supply cone after all previous passes so
          // existing indexed witnesses and replay history remain unchanged.
          // The common rewardByItem checks match metadata, real item ID and
          // research gates; collectItemReward still requires completed research.
          frontierLimit=seen.size+32;
          researchLimit=visitedResearch.size+64;
          enqueue('STR_HOSTAGE_LOVER_OF_DR_X');
          enqueueResearch(['STR_HOSTAGE_LOVER_OF_DR_X','STR_GDX_009','STR_GDX_007','STR_GDX_190']);
          processFrontier();
          // ALT4 1709: a recipe's research gate can require a different
          // specimen cone from its ingredients. The original frontier only
          // followed materials and skipped previously visited research nodes
          // when a prior pass had exhausted its quota. Revisit these current
          // shared roots ONCE in a separately bounded dependency discovery
          // pass. Keep every previous ledger witness and the same validators.
          const gateItems=[],gateResearch=[],gateItemSeen=new Set(),gateResearchSeen=new Set();
          const addGateItem=id=>{
            if(typeof id!=='string'||!itemIndex.has(id)||gateItemSeen.has(id)||gateItems.length>=100)return;
            gateItemSeen.add(id);gateItems.push(id);
          };
          const addGateResearch=id=>{
            if(typeof id!=='string'||!data.researchRules?.[id]||gateResearchSeen.has(id)||gateResearch.length>=100)return;
            gateResearchSeen.add(id);gateResearch.push(id);
          };
          // ALT4 2020: a bounded additional discovery pass may follow
          // explicit research effects and matching legacy event script IDs.
          // Neither effect is applied here; normal replay must prove it.
          let traceChoiceEffects=false;
          const reenableParents=new Map(),disableParents=new Map(),eventGateWitnesses=new Map();
          const rememberEffect=(map,target,source)=>{
            if(!data.researchRules[target]||source===target)return;
            const found=map.get(target)||[];
            found.push(source);map.set(target,found);
          };
          const addScriptGates=script=>{
            if(!script||Number(script.executionOdds)===0)return;
            for(const id of ids(script.researchPositive)||[])addGateResearch(id);
            for(const id of ids(script.itemPositive)||[])addGateItem(id);
            if(traceChoiceEffects)for(const id of ids(script.researchNegative)||[])
              for(const source of disableParents.get(id)||[])addGateResearch(source);
          };
          // Reverse edges are discovery candidates only: lookup/free/unlock
          // never become direct grants and protected draws retain their guard.
          const grantParents=new Map();
          const addParent=(target,source,guard)=>{
            if(!data.researchRules[target]||target===source)return;
            const list=grantParents.get(target)||[];
            list.push({source,guard});grantParents.set(target,list);
          };
          for(const [source,rule] of Object.entries(data.researchRules)){
            if(typeof rule.lookup==='string')addParent(rule.lookup,source);
            for(const target of [...(ids(rule.unlocks)||[]),...(ids(rule.getOneFree)||[])])addParent(target,source);
            for(const [guard,targets] of Object.entries(rule.getOneFreeProtected||{}))
              for(const target of ids(targets)||[])addParent(target,source,guard);
          }
          // Reserve the bounded dependency frontier for current common
          // anomaly roots and the shared inputs before the older cones.
          for(const id of ['STR_FORTUNA_ANOMALY','STR_FUEGO_ANOMALY','STR_METALLO_ANOMALY','STR_VENTURA_ANOMALY','STR_TINY_DRILL','STR_MENACING_HULL','STR_CHURCH_COMMANDER'])addGateItem(id);
          for(const id of ['STR_ANOMALY_DEP','STR_TINY_DRILL_INVESTIGATION_DEP','STR_TINY_DRILL_INVESTIGATION','STR_CHOOSE_GRAY_QUERY','STR_CHOOSE_GOLD_QUERY','STR_CHOOSE_RED_QUERY','STR_CHOOSE_GREEN_QUERY'])addGateResearch(id);
          for(const id of ['STR_DOCTOR_X','STR_DOCTOR_X_A40','STR_DOCTOR_X_A35','STR_DOCTOR_X_A70',
            'STR_SECTOID_COMMANDER','STR_MUTON_COMMANDER','STR_BOGEYMAN_TERRORIST',
            'STR_DOCTOR_X_C100','STR_DOCTOR_X_C75','STR_DOCTOR_X_VAMPIRE',
            'STR_DOCTOR_X_KNIGHT_60','STR_OCCULAR','STR_ARCANE_BOOK'])addGateItem(id);
          for(const id of ['STR_GDX_011','STR_GDX_030','STR_GDX_010','STR_VIP_KIDNAPPING',
            'STR_GDX_044','STR_DOCTOR_X_KNIGHT_60','STR_TEC_190','STR_MARS_CAPSULE',
            'STR_ZAN_01','STR_CYDONIA_OR_BUST'])addGateResearch(id);
          // Restore an omitted purchase route only in the current bounded
          // blocker cone, from the same-version literal item rule. Never
          // replace an existing price or ignore opaque/country restrictions.
          let restoreGatePurchases=false;
          const emptyPurchaseRestriction=v=>v==null||v===false||
            Array.isArray(v)&&v.length===0||
            typeof v==='object'&&v!==null&&!Array.isArray(v)&&Object.keys(v).length===0;
          const restoreGatePurchase=item=>{
            const row=itemIndex.get(item),f=row?.fields,old=data.itemSupply[item]||{};
            if(!f||!Array.isArray(row.sourceFiles)||!row.sourceFiles.length||
               !index.meta?.sourceManifestSha256||items.meta?.sourceManifestSha256!==index.meta.sourceManifestSha256||
               !valid(f.costBuy)||old.buyCost!=null&&old.buyCost!==0||
               f.fixedWeapon===true||!emptyPurchaseRestriction(f.requiresBuyCountry)||
               !emptyPurchaseRestriction(f.buyRequirements)||!emptyPurchaseRestriction(old.buyRequiresCountry)||
               !emptyPurchaseRestriction(old.buyRequirements))return;
            const general=ids(f.requires),purchase=ids(f.requiresBuy),functions=ids(f.requiresBuyBaseFunc);
            if(general===null||purchase===null||functions===null||
               [...general,...purchase].some(id=>!data.researchRules[id]))return;
            // Nonempty already projected gates must agree with the literal
            // item rule; the replay continues checking every known gate.
            for(const [field,value] of [['generalRequires',general],['buyRequires',purchase],['buyRequiresBaseFunc',functions]]){
              const prior=ids(old[field]);
              if(prior===null||prior.length&&!same(prior,value))return;
            }
            data.itemSupply[item]={...old,exists:true,buyCost:f.costBuy,
              generalRequires:general,buyRequires:purchase,buyRequiresBaseFunc:functions,
              buyRequirements:[]};
          };
          const processGateFrontier=()=>{
          let gi=0,gr=0;
          while(gi<gateItems.length||gr<gateResearch.length){
            if(gr<gateResearch.length){
              const id=gateResearch[gr++],rule=data.researchRules[id];
              if(rule.needItem)addGateItem(rule.neededItem||id);
              for(const dep of [...(ids(rule.requires)||[]),...(ids(rule.dependencies)||[])])addGateResearch(dep);
              for(const {source,guard} of grantParents.get(id)||[]){
                addGateResearch(source);if(guard)addGateResearch(guard);
              }
              if(traceChoiceEffects)for(const source of reenableParents.get(id)||[])addGateResearch(source);
              for(const map of [data.eventResearchSources||data.researchEventSources,data.missionResearchSources])
                for(const row of map?.[id]||[])for(const script of row.scripts||[])addScriptGates(script);
            }
            if(gi<gateItems.length){
              const item=gateItems[gi++];
              if(restoreGatePurchases)restoreGatePurchase(item);
              const old=data.itemSupply[item]||{};
              const grants=Array.isArray(old.researchGrants)?old.researchGrants:[];
              const extra=(rewardByItem.get(item)||[]).filter(g=>!grants.some(x=>x.research===g.research));
              if(extra.length)data.itemSupply[item]={...old,exists:true,researchGrants:[...grants,...extra]};
              for(const grant of [...grants,...extra])addGateResearch(grant.research);
              // A previously indexed recipe can be absent from byOutput (for
              // example a supported mixed-output recipe). Its literal source
              // row still supplies dependency witnesses. Follow the existing
              // projection only when its material and research gates match;
              // do not add a recipe, output, credit or stock here.
              for(const existing of [...(old.manufacture||[]),...(old.randomManufacture||[])]){
                const row=rows.get(existing.id),f=recipeFields(row);
                if(!f||f.spawnedPersonType!=null||f.spawnedPerson!=null||
                   !same(materialSignature(existing.requiredItems),materialSignature(f.requiredItems))||
                   !same(ids(existing.requires),ids(f.requires))||
                   !same(ids(existing.requiresBaseFunc),ids(f.requiresBaseFunc)))continue;
                const materials=quantities(f.requiredItems??{});
                if(!materials||!same(ids(row.links?.requiredItems),Object.keys(materials).sort()))continue;
                for(const dep of ids(f.requires)||[])addGateResearch(dep);
                for(const material of Object.keys(materials))addGateItem(material);
              }
              for(const witness of byOutput.get(item)||[]){
                const key=witness.join('|');
                if(!known.has(key)&&missingRecipe(witness)){known.add(key);missingRoots.push(witness);}
                const f=rows.get(witness[1]).fields;
                for(const dep of ids(f.requires)||[])addGateResearch(dep);
                for(const material of Object.keys(f.requiredItems||{}))addGateItem(material);
              }
              for(const grant of old.eventGrants||[]){
                for(const script of grant.scriptRoutes||[])addScriptGates(script);
                if(traceChoiceEffects&&typeof grant.event==='string'){
                  const knownScripts=new Set((grant.scriptRoutes||[]).map(x=>x.script));
                  for(const scriptId of ids(grant.scriptIds)||[]){
                    if(knownScripts.has(scriptId))continue;
                    const witness=eventGateWitnesses.get(JSON.stringify([grant.event,scriptId]));
                    if(witness&&!witness.conflict)addScriptGates(witness.script);
                  }
                }
              }
              for(const source of old.mapLoot?.sources||[])
                for(const script of source.missionPaths||[])addScriptGates(script);
              for(const dep of [...(ids(old.generalRequires)||[]),...(ids(old.buyRequires)||[])])addGateResearch(dep);
            }
          }
          };
          processGateFrontier();
          // ALT4 checkpoint 1852: retain every previous witness, then give
          // the still-blocked specimen cones their own bounded gate pass.
          // A new pass deliberately revisits a prior root whose downstream
          // gates might have been omitted when the old 100-node cap was hit.
          // Only validated item/recipe/research witnesses can enter the index.
          gateItems.length=0;gateResearch.length=0;
          gateItemSeen.clear();gateResearchSeen.clear();
          for(const id of [
            'STR_ETHEREAL_COMMANDER','STR_ETHEREAL_LEADER','STR_ETHEREAL_NOVICE','STR_ETHEREAL_SOLDIER',
            'STR_ACADEMY_PIONEER','STR_ACADEMY_SCIENTIST','STR_EXPERIMENT_VICTIM','STR_BANDIT_PMC',
            'STR_AQUAMAN_CORPSE','STR_AQUAMAN_TERRORIST','STR_CHURCH_ELITE','STR_REAPER_TERRORIST',
            'STR_CIVILIAN_TRIBAL','STR_GUILD_MEDIC','STR_REAPER_CAVALRY_TERRORIST','STR_ERIDIAN_BEASTMASTER',
            'STR_BOUNTY_HUNTING_PRIZE_JACK_FAVOR','STR_UBER_BELTER','STR_SMUGGLER_NEGOTIATOR',
            'STR_SMUGGLER_NEGOTIATOR_BROKEN','STR_GDX_LAB_BLUEPRINT','STR_NAZI_MAGE',
            'STR_DOCTOR_X_KNIGHT_60','STR_DOCTOR_X_KNIGHT_50','STR_ARMOR_DOCTOR_X_KNIGHT',
            'STR_CORPSE_DOCTOR_X_KNIGHT_GEO','STR_JADE_URN','STR_VAMPIRE_ESSENCE','STR_ZOMBIE_ESSENCE',
            'STR_DOCTOR_X_VAMPIRE','STR_CORPSE_DOCTOR_X_VAMPIRE_GEO','STR_ZOMBIE_SADAKO_CORPSE',
            'STR_ZOMBIE_SADAKO_TERRORIST','STR_TINY_DRILL','STR_MENACING_HULL'
          ])addGateItem(id);
          for(const id of ['STR_ETHEREAL_COMMANDER','STR_SPACE_SURVIVAL_PREQ','STR_CYBERNETIC_INTERFACE',
            'STR_TEC_110','STR_DOCTOR_X_KNIGHT_60','STR_TINY_DRILL_INVESTIGATION_DEP',
            'STR_CHOOSE_GRAY_QUERY','STR_CHOOSE_GOLD_QUERY','STR_CHOOSE_RED_QUERY','STR_CHOOSE_GREEN_QUERY'
          ])addGateResearch(id);
          processGateFrontier();
          restoreGatePurchases=true;
          // ALT4 2007: the latest root trace identifies these independent
          // supply cones. The preceding general pass can reach its cap before
          // vampire blood or bounty prerequisites are visited. Reuse the
          // existing source-matched witness validators, not a new stock grant.
          gateItems.length=0;gateResearch.length=0;
          gateItemSeen.clear();gateResearchSeen.clear();
          for(const id of [
            'STR_VAMPIRE_BLOOD','STR_VAMPIRE_BAT_TERRORIST','STR_VAMPIRE_BAT_CORPSE',
            'STR_VAMPIRE_CORPSE','STR_VAMPIRE_DUDE','STR_VAMPIRE_GAL',
            'STR_VAMPIRE_KNIGHT_CORPSE','STR_VAMPIRE_KNIGHT',
            'STR_VAMPIRE_ESSENCE','STR_DOCTOR_X_A40','STR_DOCTOR_X_A60',
            'STR_DOCTOR_X_A70','STR_DOCTOR_X_VAMPIRE','STR_CORPSE_DOCTOR_X_VAMPIRE_GEO',
            'STR_CASINO_KUPON_1','STR_CASINO_KUPON_2','STR_CASINO_KUPON_3',
            'STR_WIZ_128','STR_KOBOLD_HUNTRESS','STR_NARLOCK_SCEPTER','STR_SPY_PISTOL'
          ])addGateItem(id);
          for(const id of ['STR_VAMPIRISM','STR_VAMPIRE_BLOOD','STR_GDX_064_PREQ',
            'STR_GDX_064','STR_GDX_067','STR_GDX_129','STR_GDX_LAB','STR_DOCTOR_X_KNIGHT_60',
            'STR_SPACE_SURVIVAL','STR_SPACE_SURVIVAL_PREQ','STR_WIZ_128'])addGateResearch(id);
          processGateFrontier();
          gateItems.length=0;gateResearch.length=0;
          gateItemSeen.clear();gateResearchSeen.clear();
          for(const id of [
            'STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD','STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES',
            'STR_TROPHY_CREDIT_WIZ_BIZ','STR_TROPHY_TARGET_100_WIZ_BIZ',
            'STR_TROPHY_TARGET_75_MUTANT_ALLIANCE','STR_TROPHY_CREDIT_MUTANT_ALLIANCE',
            'STR_AQUAMAN_CORPSE','STR_AQUAMAN_TERRORIST','STR_CHURCH_ELITE',
            'STR_REAPER_TERRORIST','STR_CIVILIAN_TRIBAL','STR_REAPER_CAVALRY_TERRORIST',
            'STR_ERIDIAN_BEASTMASTER','STR_GDX_005','STR_TEC_110'
          ])addGateItem(id);
          for(const id of ['STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD_PREQ',
            'STR_BOUNTY_HUNTING_PRIZE_WIZ_RESOURCES_PREQ','STR_CUSTOMER_WIZ_BIZ',
            'STR_TROPHY_TARGET_100_WIZ_BIZ','STR_TROPHY_TARGET_75_MUTANT_ALLIANCE',
            'STR_AQUAMAN_CORPSE','STR_GDX_005','STR_TEC_110','STR_TEC_190','STR_ZAN_01'])addGateResearch(id);
          processGateFrontier();
          // ALT4 2020: the Doctor X / house-quest roots replaced bounty
          // rewards at the top of the actual blocker trace. Index literal
          // effect edges and existing event gates, then visit these cones
          // separately so the older bounded passes retain their witnesses.
          for(const [source,rule] of Object.entries(data.researchRules)){
            for(const id of ids(rule.reenables)||[])rememberEffect(reenableParents,id,source);
            for(const id of ids(rule.disables)||[])rememberEffect(disableParents,id,source);
          }
          for(const sources of Object.values(data.eventResearchSources||data.researchEventSources||{}))
            for(const row of sources||[])for(const script of row.scripts||[]){
              if(typeof row.event!=='string'||typeof script.script!=='string')continue;
              const fields=['researchPositive','researchNegative','itemPositive','itemNegative'].map(k=>ids(script[k]));
              if(fields.some(x=>x===null))continue;
              const key=JSON.stringify([row.event,script.script]),signature=JSON.stringify([script.executionOdds,...fields]);
              const previous=eventGateWitnesses.get(key);
              if(previous){if(previous.signature!==signature)previous.conflict=true;}
              else eventGateWitnesses.set(key,{script,signature,conflict:false});
            }
          traceChoiceEffects=true;
          gateItems.length=0;gateResearch.length=0;
          gateItemSeen.clear();gateResearchSeen.clear();
          for(const id of ['STR_GDX_005','STR_DOCTOR_X_A40','STR_DOCTOR_X_A60','STR_DOCTOR_X_A70',
            'STR_ZOMBIE_CARRIE_TERRORIST','STR_ZOMBIE_CARRIE_CORPSE','STR_ZOMBIE_ESSENCE',
            'STR_DOCTOR_X_C100','STR_DOCTOR_X_C75','STR_DOCTOR_X_C70','STR_DOCTOR_X_C65',
            'STR_DOCTOR_X_VAMPIRE','STR_CORPSE_DOCTOR_X_VAMPIRE_GEO','STR_VAMPIRE_ESSENCE',
            'STR_VAMPIRE_CORPSE','STR_VAMPIRE_DUDE','STR_VAMPIRE_GAL','STR_BOOK_OF_SORCERY',
            'STR_FOWLER_SWORD','STR_OCCULAR','STR_GDX_LAB_BLUEPRINT'])addGateItem(id);
          for(const id of ['STR_GDX_005','STR_GDX_007','STR_GDX_064_PREQ','STR_LOC_GDX_HOUSE_DONE',
            'STR_DOCTOR_X_A40','STR_DOCTOR_X_C100','STR_DOCTOR_X_C75','STR_DOCTOR_X_VAMPIRE',
            'STR_DOCTOR_X_C60','STR_GDX_121','STR_CAPTAIN_LAZYASS','STR_GDX_017'])addGateResearch(id);
          processGateFrontier();
          // The two direct witnesses above can be absent from the older
          // bounded reverse dependency cone. Seed only their actual literal
          // missing gates; retain all prior repaired rows and caps.
          gateItems.length=0;gateResearch.length=0;
          gateItemSeen.clear();gateResearchSeen.clear();
          for(const recipe of ['STR_VAMPIRE_DUDE_EXTRACTION','STR_BOUNTY_HUNTING_PRIZE_LUNAR_WARD']){
            const row=rows.get(recipe),f=recipeFields(row);
            if(!f||!Array.isArray(row.sourceFiles)||!row.sourceFiles.includes('Piratez.rul'))continue;
            const materials=quantities(f.requiredItems??{}),requires=ids(f.requires);
            if(!materials||requires===null||!same(ids(row.links?.requiredItems),Object.keys(materials).sort()))continue;
            for(const id of requires)addGateResearch(id);
            for(const id of Object.keys(materials))addGateItem(id);
          }
          processGateFrontier();
          for(const [item,recipe,kind] of missingRoots){
            const row=rows.get(recipe),f=recipeFields(row),links=row?.links;
            if(!itemIndex.has(item)||!f||f.spawnedPersonType!=null||f.spawnedPerson!=null||
               !Number.isSafeInteger(f.cost)||f.cost<0||!Array.isArray(links?.unresolvedItemRefs)||links.unresolvedItemRefs.length)continue;
            const requires=ids(f.requires),functions=ids(f.requiresBaseFunc),materials=quantities(f.requiredItems??{});
            if(requires===null||functions===null||!materials||requires.some(k=>!data.researchRules[k])||
               !same(ids(links.requiredItems),Object.keys(materials).sort()))continue;
            const common={id:recipe,requires,requiredItems:materials,requiresBaseFunc:functions,cost:f.cost};
            if(kind==='random'){
              const pool=f.randomProducedItems,fixed=quantities(f.producedItems??{});
              if(!fixed||Object.hasOwn(fixed,item)||!same(ids(links.producedItems),Object.keys(fixed).sort())||
                 !Array.isArray(pool)||!pool.length||!pool.every(x=>Array.isArray(x)&&Number.isSafeInteger(x[0])&&x[0]>=0&&quantities(x[1])!==null))continue;
              const total=pool.reduce((n,x)=>n+x[0],0);
              const selected=pool.filter(([weight,output])=>valid(weight)&&valid(output[item])&&output[item]>(materials[item]||0)).sort((a,b)=>b[1][item]-a[1][item]||b[0]-a[0])[0];
              if(!valid(total)||!selected)continue;
              const old=data.itemSupply[item]||{};
              data.itemSupply[item]={...old,exists:true,randomManufacture:[...(old.randomManufacture||[]),{...common,quantity:selected[1][item],weight:selected[0],weightTotal:total}]};
            }else{
              const implicit=f.producedItems==null;
              const outputs=implicit?(itemIndex.has(recipe)?{[recipe]:1}:null):quantities(f.producedItems);
              if(!outputs||!valid(outputs[item])||outputs[item]<=(materials[item]||0)||!same(ids(links.producedItems),Object.keys(outputs).sort()))continue;
              if(f.randomProducedItems!=null){
                const pool=f.randomProducedItems;
                if(!mixedFixedRecipes.has(recipe)||implicit||!Array.isArray(pool)||!pool.length||
                   !pool.every(x=>Array.isArray(x)&&x.length===2&&Number.isSafeInteger(x[0])&&x[0]>=0&&quantities(x[1])!==null)||
                   !valid(pool.reduce((n,x)=>n+x[0],0)))continue;
                // Never change interpretation of a previously recorded
                // random manufacture step for the same output and recipe.
                if((data.itemSupply[item]?.randomManufacture||[]).some(r=>r.id===recipe)&&
                   !(data.itemSupply[item]?.manufacture||[]).some(r=>r.id===recipe))continue;
              }
              // A single normal manufacture credits every fixed coproduct
              // in the common replay. Reject conflicts with existing rows.
              const conflicts=Object.entries(data.itemSupply).some(([out,supply])=>(supply.manufacture||[]).some(r=>r.id===recipe&&
                (!valid(outputs[out])||(r.quantity??r.count??1)!==outputs[out]||
                 !same(ids(r.requires),requires)||!same(ids(r.requiresBaseFunc),functions)||
                 !same(materialSignature(r.requiredItems),materialSignature(materials))||(r.cost??0)!==f.cost||r.weight!==undefined)));
              if(conflicts)continue;
              for(const [out,quantity] of Object.entries(outputs)){
                const old=data.itemSupply[out]||{};
                if((old.manufacture||[]).some(r=>r.id===recipe))continue;
                // A conservative fixed-only route may omit a previously
                // indexed random output, but must never shadow that route.
                if(f.randomProducedItems!=null&&(old.randomManufacture||[]).some(r=>r.id===recipe))continue;
                data.itemSupply[out]={...old,exists:true,manufacture:[...(old.manufacture||[]),{...common,quantity,...(implicit?{implicit:true}:{})}]};
              }
            }
          }
        }
      }
    }
    // The v.o2 career projection omits these food specimens although the
    // full manufacture rules contain actual positive-weight outcomes.
    // Verify the independent item IDs too; never create a stock balance.
    if(missingFruit.length){
      const response=await fetch(url.replace(/soldiers-modern-index\.json(?:\?.*)?$/,'items-v2-index.json'));
      if(!response.ok)return data;
      const items=await response.json();
      if(items.meta?.sourceVersion!=='v.o2'||!items.meta.sourceFiles?.some(x=>x.path==='metadata.yml'&&x.sha256===hash)||!Array.isArray(items.items))return data;
      const itemIndex=new Map(items.items.map(x=>[x.id,x]));
      const sources=[
        ['STR_CASINO_KUPON_1_RECLAIM',['STR_GAMBLING'],['GAMB'],{STR_CASINO_KUPON_1:1}],
        ['STR_CASINO_KUPON_2_RECLAIM',['STR_GAMBLING'],['GAMB'],{STR_CASINO_KUPON_2:1}],
        ['STR_CASINO_KUPON_3_RECLAIM',['STR_GAMBLING'],['GAMB'],{STR_CASINO_KUPON_3:1}],
        ['STR_SPIN_THE_WHEEL',['STR_GAMBLING'],['GAMB'],{STR_CREDIT_CHIP_M:1,STR_TROPHY_CREDIT_JACK:1}],
        ['STR_LOOTBOX_EXPEDITION_EX',['STR_EXPEDITIONS'],[],{STR_LOOTBOX_EXPEDITION:1}],
        ['STR_LOOTBOX_SUPPLIES_EX',['STR_LOOTBOX_SUPPLIES'],[],{STR_LOOTBOX_SUPPLIES:1}]
      ];
      const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
      const sameIds=(a,b)=>Array.isArray(a||[])&&JSON.stringify([...(a||[])].sort())===JSON.stringify([...b].sort());
      const sameMaterials=(a,b)=>Object.keys(a||{}).length===Object.keys(b).length&&Object.entries(b).every(([id,n])=>a?.[id]===n);
      for(const id of missingFruit){
        const item=itemIndex.get(id),fields=item?.fields;
        if(!fields||!item.sourceFiles?.includes('Piratez.rul'))continue;
        const randomManufacture=[];
        for(const [recipe,requires,functions,materials] of sources){
          const row=index.entries?.find(x=>x.id===recipe),f=row?.fields,links=row?.links,pool=f?.randomProducedItems;
          if(!f||f.cost!==0||f.spawnedPersonType!=null||f.spawnedPerson!=null||
             !sameIds(f.requires,requires)||!sameIds(f.requiresBaseFunc,functions)||!sameMaterials(f.requiredItems,materials)||
             !sameIds(links?.requiredItems,Object.keys(materials))||!Array.isArray(links?.unresolvedItemRefs)||links.unresolvedItemRefs.length||
             !Object.keys(materials).every(k=>itemIndex.has(k)&&data.itemSupply[k]?.exists)||
             !Array.isArray(pool)||!pool.length||!pool.every(x=>Array.isArray(x)&&Number.isSafeInteger(x[0])&&x[0]>=0&&x[1]&&typeof x[1]==='object'))continue;
          const weightTotal=pool.reduce((n,x)=>n+x[0],0);
          if(!valid(weightTotal))continue;
          // Replay identifies a random recipe by its ID, using the first
          // indexed outcome. Select one real positive-weight outcome only.
          const selected=pool.filter(([weight,output])=>valid(weight)&&valid(output[id])).sort((a,b)=>b[1][id]-a[1][id]||b[0]-a[0])[0];
          if(selected)randomManufacture.push({id:recipe,quantity:selected[1][id],weight:selected[0],weightTotal,requires,requiredItems:materials,requiresBaseFunc:functions,cost:f.cost});
        }
        // Only the independently verified shop route for red pepper.
        const buy=id==='STR_RED_PEPPER'&&fields.costBuy===400&&sameIds(fields.requiresBuy,['STR_CUISINE'])&&
          !fields.requires?.length&&!fields.requiresBuyBaseFunc?.length&&!fields.requiresBuyCountry&&!fields.buyRequirements;
        if(!randomManufacture.length&&!buy)continue;
        data.itemSupply[id]={...data.itemSupply[id],exists:true,randomManufacture,...(buy?{buyCost:400,buyRequires:['STR_CUISINE'],buyRequirements:[],buyRequiresBaseFunc:[],generalRequires:[]}:{} )};
      }
    }
  }catch{/* No source-backed repair if the independent index is unavailable. */}
  return data;
}
export function loadRuntime(url){
  if(!requests.has(url))requests.set(url,(async()=>{
    if(typeof DecompressionStream!=='undefined'){
      const gzUrl=url.replace(/\.json(?=\?|$)/,'.json.gz');
      try{
        const compressed=await fetch(gzUrl);
        if(compressed.ok)return await completeModernSpecimenIndex(url,await new Response(compressed.body.pipeThrough(new DecompressionStream('gzip'))).json());
      }catch{ /* Use canonical source if gzip is unavailable or damaged. */ }
    }
    const rawUrl=url.replace(/([^/]+)\.json(?=\?|$)/,(match,name)=>(fallbacks[name]||name)+'.json');
    const response=await fetch(rawUrl);
    if(!response.ok)throw new Error(rawUrl+' HTTP '+response.status);
    const body=await response.json();
    if(url.includes('/manufacture-search.json'))return {search:Object.fromEntries(body.index.map(row=>[row.id,row.searchText]))};
    if(url.includes('/training-raw-rules.json'))return {rawRules:Object.fromEntries(body.transformations.map(t=>[t.id,t.rawRule]))};
    return completeModernSpecimenIndex(url,body);
  })().catch(error=>{requests.delete(url);throw error;}));
  return requests.get(url);
}
export function debounce(callback,ms=100){let timer;return (...args)=>{clearTimeout(timer);timer=setTimeout(()=>callback(...args),ms);};}
export async function yieldToBrowser(){
  if(globalThis.scheduler?.yield)return scheduler.yield();
  await new Promise(resolve=>setTimeout(resolve,0));
}


// Verified original v.o2 Piratez_Factions.rul SHA256:
// c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95.
// Both Dark Tower deployments contain these four ranks at positive lowQty.
// Conservative one receipt per item and deployment per campaign, not
// an assertion of mission uniqueness. Preserve all original replay gates.
function restoreDoomTowerCaptureRoutes(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return;
  const positive=['STR_BOUNTY_HUNTING_B_PASS','STR_CUSTOMER_WIZ_BIZ'];
  if(!positive.every(id=>data.researchRules?.[id]))return;
  for(const [item,rank,deploymentRow] of [['STR_DOOM_SOLDIER',5,1],['STR_DOOM_SARGE',4,2],['STR_DOOM_GUNNER',3,3],['STR_DOOM_IMP_TERRORIST',2,4]]){
    const row=itemIndex.get(item),rule=data.researchRules?.[item];
    if(!row?.sourceFiles?.includes('Piratez_Factions.rul')||row.fields?.liveAlien===false||row.fields?.recover===false||row.fields?.fixedWeapon===true||Number(row.fields?.prisonType||0)>0||!rule?.needItem||!rule.destroyItem||(rule.neededItem??item)!==item)continue;
    const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
    if(!Array.isArray(sources))continue;
    const fresh=[];
    for(const [deployment,weights] of [['STR_LOC_DARK_TOWER',[[0,100],[24,40],[40,15]]],['STR_LOC_DARK_TOWER2',[[0,0],[24,60],[40,85]]]]){
      if(sources.some(x=>x.placement==='deploymentLiveCapture'&&x.deployment===deployment&&x.captureUnit===item))continue;
      fresh.push({placement:'deploymentLiveCapture',deployment,deploymentRow,count:1,captureUnit:item,captureRank:rank,oncePerCampaign:true,
        missionPaths:[{deployment,mission:deployment,script:'darkTowerExploration',race:'STR_DOOM',wave:1,executionOdds:18,firstMonth:0,lastMonth:-1,
          monthWeights:weights.map(([month,weight])=>({month,weight})),raceWeights:[{month:0,weight:100}],
          researchPositive:positive,researchNegative:[],itemPositive:[],itemNegative:[]}]});
    }
    if(fresh.length)data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+fresh.length,sources:[...sources,...fresh]}};
  }
}

// v.o2 enemy-force-support / enemy-force-chunks 3,d: matching unit, race
// rank and positive deployment minimum at every difficulty. The selected
// script and race have positive weight; preserve zero race buckets.
// A recovery is conditional on successful live capture, containment and
// return. The source projection does not certify custom liveAlien mappings.
// Conservatively bound each item/deployment to one receipt per campaign.
export function restoreCommanderAndBogeymanCaptureRoutes(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return 0;
  const harvest='STR_ALIEN_HARVEST',sotl='STR_VESSEL_SOTL';
  const harvestRoute=(item,race,raceWeights)=>({item,race,raceWeights,mission:harvest,deployment:sotl,row:6,rank:0,wave:7,
    script:'guildAngryAdvance',odds:40,positive:['STR_GUILD_ANGRY'],monthWeights:[[0,20],[18,20],[30,30]]});
  const routes=[
    harvestRoute('STR_SECTOID_COMMANDER','STR_SECTOID',[[0,50],[8,40],[16,30],[30,20],[40,0]]),
    harvestRoute('STR_GUILD_COMMANDER','STR_FLOATER',[[0,50],[8,40],[16,30],[30,20],[40,0]]),
    harvestRoute('STR_CHURCH_COMMANDER','STR_SNAKEMAN',[[0,0],[8,20],[16,20],[30,20],[40,20]]),
    {item:'STR_MUTON_COMMANDER',race:'STR_MUTON',raceWeights:[[0,100]],mission:'STR_MISSION_BROADCAST_RETALIATION',
      deployment:'STR_VESSEL_CORVETTE',row:6,rank:0,wave:2,script:'Rank11Retaliation',odds:80,
      positive:['STR_CAPTAINS_RANK_11'],monthWeights:[[0,100]]},
    {item:'STR_BOGEYMAN_TERRORIST',race:'STR_DEMON',raceWeights:[[0,0],[12,15]],mission:'STR_LOC_TAVERN',
      deployment:'STR_LOC_TAVERN',row:1,rank:5,wave:1,script:'partyTime',odds:23,
      positive:['STR_PARTY_DRESS'],monthWeights:[[0,100]]}
  ];
  const weights=rows=>rows.map(([month,weight])=>({month,weight}));
  let added=0;
  for(const q of routes){
    const row=itemIndex.get(q.item),rule=data.researchRules?.[q.item];
    if(!row?.sourceFiles?.includes('Piratez_Factions.rul')||row.fields?.liveAlien===false||
      (typeof row.fields?.liveAlien==='string'&&row.fields.liveAlien!==q.item)||
      row.fields?.recover===false||row.fields?.fixedWeapon===true||Number(row.fields?.prisonType||0)>0||
      !rule?.needItem||!rule.destroyItem||(rule.neededItem??q.item)!==q.item||
      !q.positive.every(id=>data.researchRules?.[id]))continue;
    const old=data.itemSupply[q.item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
    if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentLiveCapture'&&x.deployment===q.deployment&&x.captureUnit===q.item))continue;
    const source={placement:'deploymentLiveCapture',deployment:q.deployment,deploymentRow:q.row,count:1,
      captureUnit:q.item,captureRank:q.rank,oncePerCampaign:true,
      missionPaths:[{deployment:q.deployment,mission:q.mission,script:q.script,race:q.race,wave:q.wave,
        executionOdds:q.odds,firstMonth:0,lastMonth:-1,monthWeights:weights(q.monthWeights),raceWeights:weights(q.raceWeights),
        researchPositive:q.positive,researchNegative:[],itemPositive:[],itemNegative:[]}]};
    data.itemSupply[q.item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
    added++;
  }
  return added;
}

// v.o2 projected enemy-force support and mission chunks 3,6.
// Conditional live recovery, not an automatic reward. Bound each item
// and deployment to one campaign receipt, preserving existing replay.
function restoreLateCampaignCaptureRoutes(data,itemIndex){
  if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return;
  const weights=a=>a.map(([month,weight])=>({month,weight}));
  const p=(mission,deployment,script,race,wave,executionOdds,researchPositive,mw,rw,firstMonth=0,lastMonth=-1)=>({mission,deployment,script,race,wave,executionOdds,researchPositive,firstMonth,lastMonth,monthWeights:weights(mw),raceWeights:weights(rw),researchNegative:[],itemPositive:[],itemNegative:[]});
  const harvest=(dep,race,wave,rw)=>p('STR_ALIEN_HARVEST',dep,'guildAngryAdvance',race,wave,40,['STR_GUILD_ANGRY'],[[0,20],[18,20],[30,30]],rw);
  const supervision=p('STR_MISSION_SUPERVISION_3','STR_BATTLESHIP','ExtraSupervisions1','STR_ETHEREAL',3,40,['STR_CAPTAINS_RANK_10'],[[0,100]],[[0,100]]);
  const routes=[];
  for(const [item,rank,row] of [['STR_ETHEREAL_COMMANDER',0,6],['STR_ETHEREAL_LEADER',1,5],['STR_ETHEREAL_NOVICE',3,3],['STR_ETHEREAL_SOLDIER',5,1]]){
    routes.push([item,rank,row,[harvest('STR_VESSEL_SOTL','STR_ETHEREAL',7,[[0,0],[16,20],[30,20],[40,20]])]]);
    routes.push([item,rank,row,[supervision]]);
  }
  // v.o2 enemy-force-support and enemy-force-chunks/3,6:
  // rank 7 of STR_SNAKEMAN is CHURCH_ELITE with probability 1.
  // Monastery row 2 has minimum 3/3/4/4/6 across difficulties;
  // escort row 2 has 1/1/1/1/2, SOTL row 8 has 1/1/2/2/3.
  // Deep One rank 3 is AQUAMAN_TERRORIST with probability 1;
  // DEEP_ONE_02 row 4 has minimum 1/1/2/2/3. All scripts and
  // selected race weight boundaries match the source projection.
  // The existing one-receipt capture validator remains authoritative.
  routes.push(['STR_CHURCH_ELITE',7,2,[
    p('STR_LOC_WITCH_QUEST_MONASTERY','STR_LOC_WITCH_QUEST_MONASTERY','WitchQuests1','STR_SNAKEMAN',1,50,['STR_MISSION_WITCH_QUESTS'],[[0,100]],[[0,100]]),
    p('STR_LOC_WITCH_QUEST_MONASTERY','STR_LOC_WITCH_QUEST_MONASTERY','WitchQuests2','STR_SNAKEMAN',1,36,['STR_MISSION_WITCH_QUESTS'],[[0,100]],[[0,100]]),
    p('STR_LOC_WITCH_QUEST_MONASTERY','STR_LOC_WITCH_QUEST_MONASTERY','WitchQuests3','STR_SNAKEMAN',1,23,['STR_MISSION_WITCH_QUESTS'],[[0,100]],[[0,100]])]]);
  routes.push(['STR_CHURCH_ELITE',7,2,[harvest('STR_VESSEL_ESCORT','STR_SNAKEMAN',1,[[0,0],[8,20],[16,20],[30,20],[40,20]])]]);
  routes.push(['STR_CHURCH_ELITE',7,8,[harvest('STR_VESSEL_SOTL','STR_SNAKEMAN',7,[[0,0],[8,20],[16,20],[30,20],[40,20]])]]);
  routes.push(['STR_AQUAMAN_TERRORIST',3,4,[
    p('STR_LOC_DEEP_ONE_02','STR_LOC_DEEP_ONE_02','theyCameFromTheSea','STR_DEEP_ONE',1,23,['STR_BOUNTY_HUNTING_B_PASS'],[[0,100]],[[0,100]])]]);
  routes.push(['STR_ACADEMY_PIONEER',4,4,[harvest('STR_VESSEL_ESCORT_SECTOID_ELITE','STR_SECTOID_ELITE',1,[[0,0],[30,10],[40,30]])]]);
  routes.push(['STR_BANDIT_PMC',4,1,[
    p('STR_LOC_BAD_COMPANY','STR_LOC_BAD_COMPANY','BadCompany','STR_BANDIT_ELITE',1,20,[],[[0,100]],[[0,100]],3,15),
    p('STR_LOC_BAD_COMPANY','STR_LOC_BAD_COMPANY','BadCompanyLate','STR_BANDIT_ELITE',1,7,[],[[0,100]],[[0,100]],16,-1)]]);
  for(const [item,rank,row,paths] of routes){
    const entry=itemIndex.get(item),rule=data.researchRules?.[item],deployment=paths[0].deployment;
    if(!entry?.sourceFiles?.includes('Piratez_Factions.rul')||entry.fields?.liveAlien===false||
       (typeof entry.fields?.liveAlien==='string'&&entry.fields.liveAlien!==item)||entry.fields?.recover===false||
       entry.fields?.fixedWeapon===true||Number(entry.fields?.prisonType||0)>0||
       !rule?.needItem||!rule.destroyItem||(rule.neededItem??item)!==item||
       !paths.every(x=>x.researchPositive.every(id=>data.researchRules?.[id])))continue;
    const old=data.itemSupply[item]||{},loot=old.mapLoot||{},sources=loot.sources||[];
    if(!Array.isArray(sources)||sources.some(x=>x.placement==='deploymentLiveCapture'&&x.deployment===deployment&&x.captureUnit===item))continue;
    const source={placement:'deploymentLiveCapture',deployment,deploymentRow:row,count:1,captureUnit:item,captureRank:rank,oncePerCampaign:true,missionPaths:paths};
    data.itemSupply[item]={...old,exists:true,mapLoot:{...loot,sourceCount:Math.max(sources.length,Number(loot.sourceCount)||0)+1,sources:[...sources,source]}};
  }
}
