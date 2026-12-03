import {splitPresentationResources} from "./data-normalize.mjs";
import {buildMapLootSources} from "./soldier-map-provenance.mjs";

export const SOLDIER_STAT_KEYS=["tu","stamina","health","bravery","reactions","firing","throwing","strength","psiStrength","psiSkill","melee","mana"];

export const SOLDIER_STAT_LABELS={
  tu:"TU",stamina:"기력",health:"체력",bravery:"용기",reactions:"반응",firing:"사격",
  throwing:"투척",strength:"근력",psiStrength:"Psi 강도",psiSkill:"Psi 기술",melee:"근접",mana:"Mana"
};

function zeroStats(){return Object.fromEntries(SOLDIER_STAT_KEYS.map(k=>[k,0]));}
function readStats(x){
  const out=zeroStats();
  if(x&&typeof x==="object")for(const k of SOLDIER_STAT_KEYS){
    const v=Number(x[k]); if(Number.isFinite(v))out[k]=v;
  }
  return out;
}
function addStats(a,b){
  const out={};
  for(const k of SOLDIER_STAT_KEYS)out[k]=(Number(a?.[k])||0)+(Number(b?.[k])||0);
  return out;
}
function clampStats(a){
  const out={};
  for(const k of SOLDIER_STAT_KEYS)out[k]=Math.max(k==="health"?1:0,Number(a?.[k])||0);
  return out;
}
function averageRange(min,max){
  const avg={};
  for(const k of SOLDIER_STAT_KEYS)avg[k]=k==="psiSkill"?min[k]:(min[k]+max[k])/2;
  return avg;
}
function baseRange(rule){
  const min=readStats(rule.minStats),max=readStats(rule.maxStats);
  // OXCE Soldier constructor rolls every listed stat except psiSkill; psiSkill starts at minStats.psiSkill.
  max.psiSkill=min.psiSkill;
  return{min,avg:averageRange(min,max),max};
}
function templateStatRange(rule,override){
  const range=baseRange(rule);
  const changes=override&&typeof override==="object"?override:{};
  for(const k of SOLDIER_STAT_KEYS){
    if(!Object.hasOwn(changes,k))continue;
    const value=Number(changes[k]);
    // OXCE UnitStats::templateMerge: zero means PRESERVE rolled stat,
    // -1 means explicitly RESET to zero, nonzero replaces the roll.
    // previous code treated zero as a forced-zero override.
    if(!Number.isFinite(value)||value===0)continue;
    const v=value===-1?0:value;
    range.min[k]=v;range.avg[k]=v;range.max[k]=v;
  }
  return range;
}
function effectiveCapStats(rule,bonus){
  const raw=readStats(rule.statCaps),effective=addStats(raw,bonus);
  for(const k of SOLDIER_STAT_KEYS)effective[k]=Math.max(0,Number(effective[k])||0);
  if((Number(raw.psiSkill)||0)<=0)effective.psiSkill=raw.psiSkill;
  return{raw,effective};
}
function flatRange(prefix,range){
  const out={};
  for(const k of SOLDIER_STAT_KEYS){
    out[prefix+"Min_"+k]=range.min[k];
    out[prefix+"Avg_"+k]=range.avg[k];
    out[prefix+"Max_"+k]=range.max[k];
  }
  return out;
}

export function buildSoldierData({effectiveMerged,sourceHistory,tr}){
  const resourceDetails={};
  // OXCE Mod.h defaults, optionally overridden by globals.
  const woundThresholds={health:Number(effectiveMerged.health?.woundThreshold??100),
    mana:Number(effectiveMerged.mana?.woundThreshold??200)};
  const soldierList=(Array.isArray(effectiveMerged.soldiers)?effectiveMerged.soldiers:[]).filter(x=>x&&typeof x.type==="string");
  const soldierByType=new Map(soldierList.map(x=>[x.type,x]));
  const soldierIds=new Set(soldierByType.keys());
  const bonuses=(Array.isArray(effectiveMerged.soldierBonuses)?effectiveMerged.soldierBonuses:[]).filter(x=>x&&typeof x.name==="string");
  const bonusByName=new Map(bonuses.map(x=>[x.name,x]));
  const transformations=(Array.isArray(effectiveMerged.soldierTransformation)?effectiveMerged.soldierTransformation:[]).filter(x=>x&&typeof x.name==="string");
  const events=(Array.isArray(effectiveMerged.events)?effectiveMerged.events:[]);

  const saintEvent=events.find(x=>x?.name==="STR_SAINTS_REINFORCEMENTS");
  const saintSlots=Array.isArray(saintEvent?.randomItemList)?saintEvent.randomItemList:[];
  const saintCounts=new Map();
  for(const x of saintSlots)saintCounts.set(x,(saintCounts.get(x)||0)+1);

  function bonusNames(template){
    const src=template?.transformationBonuses;
    if(!src||typeof src!=="object"||Array.isArray(src))return[];
    // The save map stores counts, but Soldier::getBonuses() resolves unique RuleSoldierBonus pointers.
    // Therefore a bonus is applied once when present, regardless of a stored count > 1.
    return Object.keys(src).filter(k=>src[k]&&bonusByName.has(k));
  }
  function bonusStats(names){
    let out=zeroStats();
    for(const name of [...new Set(names)]){
      const b=bonusByName.get(name);
      if(b?.stats)out=addStats(out,readStats(b.stats));
    }
    return out;
  }
  function applyBonuses(range,bonus){
    const out={};
    for(const band of ["min","avg","max"]){
      const base=range[band],raw=addStats(base,bonus);
      // OXCE does not allow soldier bonuses to unlock psi skill from a base value <= 0.
      if((Number(base.psiSkill)||0)<=0)raw.psiSkill=base.psiSkill;
      out[band]=clampStats(raw);
    }
    return out;
  }
  function bonusDetails(names){
    return [...new Set(names)].map(name=>{
      const b=bonusByName.get(name)||{};
      return{
        id:name,koName:tr(name,"ko"),enName:tr(name,"en"),stats:readStats(b.stats),
        frontArmor:b.frontArmor??0,sideArmor:b.sideArmor??0,rearArmor:b.rearArmor??0,underArmor:b.underArmor??0,
        visibilityAtDark:b.visibilityAtDark??0,recovery:b.recovery??null
      };
    });
  }
  function baseRecord(rule){
    const range=baseRange(rule),rawSplit=splitPresentationResources(rule);
    if(rawSplit.resources.length)resourceDetails[rule.type]={id:rule.type,effective:rawSplit.resources};
    return{
      id:rule.type,koName:tr(rule.type,"ko"),enName:tr(rule.type,"en"),
      minStats:range.min,avgStats:range.avg,maxStats:range.max,
      statCaps:readStats(rule.statCaps),trainingStatCaps:readStats(rule.trainingStatCaps),
      costBuy:rule.costBuy??0,costSalary:rule.costSalary??0,monthlyBuyLimit:rule.monthlyBuyLimit??null,
      transferTime:rule.transferTime??null,requires:Array.isArray(rule.requires)?rule.requires:[],
      armor:rule.armor??null,allowPromotion:rule.allowPromotion??true,
      sourceFiles:sourceHistory["type:"+rule.type]||["Piratez.rul"],raw:rawSplit.core,resourceFieldCount:rawSplit.resources.length,
      ...flatRange("base",range)
    };
  }

  const soldiers=soldierList.map(baseRecord).sort((a,b)=>a.koName.localeCompare(b.koName,"ko"));

  function saintMeta(sourceId){
    if(!sourceId?.endsWith("_RECRUITMENT"))return{saintSlots:0,saintProbability:0,saintItem:null};
    const item=sourceId.slice(0,-"_RECRUITMENT".length);
    const slots=saintCounts.get(item)||0;
    return{saintSlots:slots,saintProbability:saintSlots.length?slots/saintSlots.length:0,saintItem:slots?item:null};
  }

  function spawnProfile(sourceType,sourceId,entry){
    const soldier=soldierByType.get(entry.spawnedPersonType); if(!soldier)return null;
    const template=entry.spawnedSoldier&&typeof entry.spawnedSoldier==="object"?entry.spawnedSoldier:{};
    const current=templateStatRange(soldier,template.currentStats);
    const initial=templateStatRange(soldier,template.initialStats);
    const traitNames=bonusNames(template),traitStats=bonusStats(traitNames);
    const effective=applyBonuses(current,traitStats);
    const caps=effectiveCapStats(soldier,traitStats);
    const saint=saintMeta(sourceId);
    const direct=sourceType==="direct";
    return{
      id:sourceType+":"+sourceId,sourceType,sourceId,soldierType:soldier.type,
      soldierKoName:tr(soldier.type,"ko"),soldierEnName:tr(soldier.type,"en"),
      sourceKoName:direct?("직접 고용 · "+tr(soldier.type,"ko")):tr(sourceId,"ko"),
      sourceEnName:direct?("Direct hire · "+tr(soldier.type,"en")):tr(sourceId,"en"),
      spawnedPersons:sourceType==="event"?(entry.spawnedPersons??1):1,
      cost:direct?(soldier.costBuy??0):(entry.cost??null),
      salary:direct?(soldier.costSalary??0):null,
      time:direct?(soldier.transferTime??null):(entry.time??null),
      monthlyBuyLimit:direct?(soldier.monthlyBuyLimit??null):null,
      requires:Array.isArray(entry.requires)?entry.requires:[],
      requiresBaseFunc:Array.isArray(entry.requiresBaseFunc)?entry.requiresBaseFunc:[],
      // Canonical v.o2 manufacture ingredient gates. Never join the site's
      // legacy v.o1.1.1 recipes to a v.o2 birth using only a matching ID.
      acquisitionRequiredItems:sourceType==="manufacture"&&
        entry.requiredItems&&typeof entry.requiredItems==="object"?
          {...entry.requiredItems}:{},
      initialStatsBeforeTraits:initial,currentStatsBeforeTraits:current,
      traitNames,traitCounts:Object.fromEntries(Object.entries(template.transformationBonuses||{}).filter(([id,n])=>bonusByName.has(id)&&Number(n)>0).map(([id,n])=>[id,Math.trunc(Number(n))])),traits:bonusDetails(traitNames),traitStats,
      effectiveStats:effective,rawStatCaps:caps.raw,effectiveStatCaps:caps.effective,trainingStatCaps:readStats(soldier.trainingStatCaps),
      initialStatsOverride:template.initialStats??null,currentStatsOverride:template.currentStats??null,
      previousTransformations:template.previousTransformations??{},
      armor:template.armor??soldier.armor??null,rank:template.rank??0,nationality:template.nationality??null,
      ...saint,
      sourceFiles:direct?(sourceHistory["type:"+soldier.type]||["Piratez.rul"]):(sourceHistory["name:"+sourceId]||[]),
      ...flatRange("effective",effective)
    };
  }

  const profiles=[];
  // Direct-hire profile: a normal random soldier bought from the personnel screen.
  for(const soldier of soldierList){
    const req=Array.isArray(soldier.requires)?soldier.requires:[];
    if((Number(soldier.costBuy)||0)>0&&!req.includes("STR_UNAVAILABLE")){
      const entry={spawnedPersonType:soldier.type,requires:req};
      const p=spawnProfile("direct",soldier.type,entry);if(p)profiles.push(p);
    }
  }
  for(const x of (Array.isArray(effectiveMerged.manufacture)?effectiveMerged.manufacture:[])){
    if(soldierIds.has(x?.spawnedPersonType)){const p=spawnProfile("manufacture",x.name,x);if(p)profiles.push(p);}
  }
  for(const x of events){
    if(soldierIds.has(x?.spawnedPersonType)&&(x.spawnedPersons??1)>0){const p=spawnProfile("event",x.name,x);if(p)profiles.push(p);}
  }
  profiles.sort((a,b)=>(a.soldierKoName+a.sourceKoName).localeCompare(b.soldierKoName+b.sourceKoName,"ko"));

  const transformationIndex=transformations.map(t=>{
    const flat=readStats(t.flatOverallStatChange);
    const trait=t.soldierBonusType&&bonusByName.has(t.soldierBonusType)?t.soldierBonusType:null;
    const traitStats=trait?readStats(bonusByName.get(trait).stats):zeroStats();
    return{
      id:t.name,koName:tr(t.name,"ko"),enName:tr(t.name,"en"),
      requires:Array.isArray(t.requires)?t.requires:[],
      requiresBaseFunc:Array.isArray(t.requiresBaseFunc)?t.requiresBaseFunc:[],
      allowedSoldierTypes:Array.isArray(t.allowedSoldierTypes)?t.allowedSoldierTypes:[],
      requiredPreviousTransformations:Array.isArray(t.requiredPreviousTransformations)?t.requiredPreviousTransformations:[],
      forbiddenPreviousTransformations:Array.isArray(t.forbiddenPreviousTransformations)?t.forbiddenPreviousTransformations:[],
      requiredMinStats:readStats(t.requiredMinStats),
      requiredMaxStats:t.requiredMaxStats??null,
      includeBonusesForMinStats:t.includeBonusesForMinStats??false,
      includeBonusesForMaxStats:t.includeBonusesForMaxStats??false,
      requiredCommendations:t.requiredCommendations??{},
      requiredItems:t.requiredItems??{},minRank:t.minRank??0,
      allowsLiveSoldiers:t.allowsLiveSoldiers??false,
      allowsWoundedSoldiers:t.allowsWoundedSoldiers??false,
      allowsDeadSoldiers:t.allowsDeadSoldiers??false,
      needsCorpseRecovered:t.needsCorpseRecovered??true,
      producedSoldierType:t.producedSoldierType??null,producedSoldierArmor:t.producedSoldierArmor??null,
      producedItem:t.producedItem??null,keepSoldierArmor:t.keepSoldierArmor??false,
      reset:t.reset??false,resetRank:t.resetRank??false,
      removeTransformations:Array.isArray(t.removeTransformations)?t.removeTransformations:[],
      soldierBonusType:trait,
      flatOverallStatChange:flat,flatMin:readStats(t.flatMin),flatMax:readStats(t.flatMax),
      percentOverallStatChange:readStats(t.percentOverallStatChange),
      percentGainedStatChange:readStats(t.percentGainedStatChange),
      percentMin:readStats(t.percentMin),percentMax:readStats(t.percentMax),
      percentGainedMin:readStats(t.percentGainedMin),percentGainedMax:readStats(t.percentGainedMax),
      rerollStats:t.rerollStats??null,
      lowerBoundAtMinStats:t.lowerBoundAtMinStats??true,
      upperBoundAtMaxStats:t.upperBoundAtMaxStats??false,
      upperBoundAtStatCaps:t.upperBoundAtStatCaps??false,
      upperBoundType:t.upperBoundType??0,
      traitStats,
      fixedEffectiveDelta:addStats(flat,traitStats),
      cost:t.cost??0,transferTime:t.transferTime??0,recoveryTime:t.recoveryTime??0,createsClone:t.createsClone??false,
      sourceFiles:sourceHistory["name:"+t.name]||["Piratez_Transformations.rul"]
    };
  }).sort((a,b)=>a.koName.localeCompare(b.koName,"ko"));

  const bonusIndex=bonuses.map(b=>({
    id:b.name,koName:tr(b.name,"ko"),enName:tr(b.name,"en"),stats:readStats(b.stats),
    frontArmor:b.frontArmor??0,sideArmor:b.sideArmor??0,rearArmor:b.rearArmor??0,underArmor:b.underArmor??0,
    visibilityAtDark:b.visibilityAtDark??0,recovery:b.recovery??null,
    sourceFiles:sourceHistory["name:"+b.name]||[]
  })).sort((a,b)=>a.koName.localeCompare(b.koName,"ko"));

  const profileCounts={
    direct:profiles.filter(x=>x.sourceType==="direct").length,
    manufacture:profiles.filter(x=>x.sourceType==="manufacture").length,
    event:profiles.filter(x=>x.sourceType==="event").length,
    saintUnique:profiles.filter(x=>x.saintSlots>0).length,
    saintSlots:saintSlots.length
  };

  // Shared chronological research, acquisition and manufacture rules. An
  // indexed supply source is not proof that a specimen is obtainable.
  const researchRules=Object.fromEntries((Array.isArray(effectiveMerged.research)?effectiveMerged.research:[])
    .filter(x=>typeof x?.name==='string').map(x=>[x.name,{
      requires:Array.isArray(x.requires)?x.requires:[],
      dependencies:Array.isArray(x.dependencies)?x.dependencies:[],
      disables:Array.isArray(x.disables)?x.disables:[],
      reenables:Array.isArray(x.reenables)?x.reenables:[],
      unlocks:Array.isArray(x.unlocks)?x.unlocks:[],
      // OXCE runs getLookup() as an additional finished research after
      // explicit lab/event/mission/free awards. Preserve the source link.
      lookup:typeof x.lookup==='string'?x.lookup:null,
      getOneFree:Array.isArray(x.getOneFree)?x.getOneFree:[],
      getOneFreeProtected:x.getOneFreeProtected??{},
      sequentialGetOneFree:x.sequentialGetOneFree??false,
      repeatable:x.repeatable??false,
      needItem:x.needItem??false,destroyItem:x.destroyItem??false,
      returnsItem:x.returnsItem??false,neededItem:x.neededItem??x.name,
      requiresBaseFunc:Array.isArray(x.requiresBaseFunc)?x.requiresBaseFunc:[],
      cost:x.cost??0
    }]));
  // Research flags can be granted directly by an OXCE event even when their
  // nominal research dependency path is closed. Event presence is NOT proof
  // the script can fire (story/region/captain/score/random gates remain).
  // Preserve event provenance so nominal graph contradictions aren't silently
  // promoted to "permanently impossible".
  const eventScripts=Array.isArray(effectiveMerged.eventScripts)?effectiveMerged.eventScripts:[];
  const eventScriptMatches=new Map();
  for(const script of eventScripts){
    const sources=new Map();
    const monthWeights=Object.entries(script.eventWeights||{}).map(([month,table])=>({
      month:Number(month),weights:table||{},
      totalWeight:Object.values(table||{}).reduce((n,w)=>n+Math.max(0,Number(w)||0),0)
    })).sort((a,b)=>a.month-b.month);
    const add=(event,mode,weight=1,order=null)=>{
      if(typeof event!=="string"||!(Number(weight)>0))return;
      sources.set(event+"|"+mode,{event,mode,weight:Number(weight),order});
    };
    for(const table of monthWeights)for(const [id,weight] of Object.entries(table.weights))
      add(id,"weighted",weight);
    (Array.isArray(script.oneTimeSequentialEvents)?script.oneTimeSequentialEvents:[])
      .forEach((id,idx)=>add(id,"oneTimeSequential",1,idx));
    for(const [id,weight] of Object.entries(script.oneTimeRandomEvents||{}))
      add(id,"oneTimeRandom",weight);
    for(const source of sources.values()){
      const route={
        script:script.type,mode:source.mode,
        monthWeights:source.mode==="weighted"?monthWeights.map(t=>({
          month:t.month,weight:Number(t.weights[source.event]||0),totalWeight:t.totalWeight
        })):[],
        oneTimeEarlier:source.mode==="oneTimeSequential"
          ?(script.oneTimeSequentialEvents||[]).slice(0,source.order):[],
        oneTimeWeight:source.mode==="oneTimeRandom"?source.weight:null,
        oneTimeTotal:source.mode==="oneTimeRandom"
          ?Object.values(script.oneTimeRandomEvents||{}).reduce((n,w)=>n+Math.max(0,Number(w)||0),0):null,
        firstMonth:script.firstMonth??0,lastMonth:script.lastMonth??null,
        executionOdds:script.executionOdds??100,
        researchPositive:Object.keys(script.researchTriggers||{}).filter(id=>script.researchTriggers[id]===true),
        researchNegative:Object.keys(script.researchTriggers||{}).filter(id=>script.researchTriggers[id]===false),
        itemPositive:Object.keys(script.itemTriggers||{}).filter(id=>script.itemTriggers[id]===true),
        itemNegative:Object.keys(script.itemTriggers||{}).filter(id=>script.itemTriggers[id]===false),
        facilityPositive:Object.keys(script.facilityTriggers||{}).filter(id=>script.facilityTriggers[id]===true),
        facilityNegative:Object.keys(script.facilityTriggers||{}).filter(id=>script.facilityTriggers[id]===false),
        soldierTypePositive:Object.keys(script.soldierTypeTriggers||{}).filter(id=>script.soldierTypeTriggers[id]===true),
        soldierTypeNegative:Object.keys(script.soldierTypeTriggers||{}).filter(id=>script.soldierTypeTriggers[id]===false),
        regionPositive:Object.keys(script.xcomBaseInRegionTriggers||{}).filter(id=>script.xcomBaseInRegionTriggers[id]===true),
        regionNegative:Object.keys(script.xcomBaseInRegionTriggers||{}).filter(id=>script.xcomBaseInRegionTriggers[id]===false),
        countryPositive:Object.keys(script.xcomBaseInCountryTriggers||{}).filter(id=>script.xcomBaseInCountryTriggers[id]===true),
        countryNegative:Object.keys(script.xcomBaseInCountryTriggers||{}).filter(id=>script.xcomBaseInCountryTriggers[id]===false),
        pactPositive:Object.keys(script.pactCountryTriggers||{}).filter(id=>script.pactCountryTriggers[id]===true),
        pactNegative:Object.keys(script.pactCountryTriggers||{}).filter(id=>script.pactCountryTriggers[id]===false),
        otherConditions:Object.fromEntries(["minFunds","maxFunds","minScore","maxScore",
          "minDifficulty","maxDifficulty","counterMin","counterMax","missionVarName",
          "missionMarkerName"].filter(k=>script[k]!==undefined).map(k=>[k,script[k]]))
      };
      const found=eventScriptMatches.get(source.event)||[];
      found.push(route);
      eventScriptMatches.set(source.event,found);
    }
  }
  // Each event script is an ALTERNATIVE timed/conditional event source;
  // do not combine gates from mutually exclusive scripts into one path.
  // These routes come from the same v.o2 merge and provenance hashes as
  // the birth profile itself, not from the older website event database.
  for(const profile of profiles)if(profile.sourceType==="event")
    profile.acquisitionEventScripts=eventScriptMatches.get(profile.sourceId)||[];
  const eventResearchSources={};
  for(const event of events){
    if(typeof event?.name!=="string")continue;
    for(const id of Array.isArray(event.researchList)?event.researchList:[]){
      if(typeof id!=="string"||!researchRules[id])continue;
      const scripts=eventScriptMatches.get(event.name)||[];
      (eventResearchSources[id]??=[]).push({
        event:event.name,resultMode:"oneRandomResearch",
        choiceCount:event.researchList.length,
        scriptIds:[...new Set(scripts.map(s=>s.script))].slice(0,8),scripts
      });
    }
  }
  // Success-only battle deployment rewards are a different research channel
  // from laboratory samples or geoscape random events. Record the actual v.o2
  // deployment AND its spawning missionScript alternatives. A deployment's
  // mere existence never establishes that the campaign can generate/win it.
  const missionResearchSources={};
  const scriptsByDeployment=new Map();
  for(const script of (Array.isArray(effectiveMerged.missionScripts)?effectiveMerged.missionScripts:[])){
    if(typeof script.type!=="string"||Number(script.executionOdds)===0)continue;
    const weighted=new Set();
    for(const table of Object.values(script.missionWeights||{}))
      for(const [id,weight] of Object.entries(table||{}))
        if(Number(weight)>0)weighted.add(id);
    for(const deployment of weighted){
      const options=scriptsByDeployment.get(deployment)||[];
      options.push({script:script.type,firstMonth:Number(script.firstMonth)||0,
        lastMonth:script.lastMonth===undefined?null:Number(script.lastMonth),
        executionOdds:script.executionOdds===undefined?100:Number(script.executionOdds),
        researchPositive:Object.keys(script.researchTriggers||{}).filter(id=>script.researchTriggers[id]===true),
        researchNegative:Object.keys(script.researchTriggers||{}).filter(id=>script.researchTriggers[id]===false),
        itemPositive:Object.keys(script.itemTriggers||{}).filter(id=>script.itemTriggers[id]===true),
        itemNegative:Object.keys(script.itemTriggers||{}).filter(id=>script.itemTriggers[id]===false),
        facilityPositive:Object.keys(script.facilityTriggers||{}).filter(id=>script.facilityTriggers[id]===true),
        facilityNegative:Object.keys(script.facilityTriggers||{}).filter(id=>script.facilityTriggers[id]===false),
        otherConditions:Object.fromEntries(["minFunds","maxFunds","minScore","maxScore",
          "minDifficulty","maxDifficulty"].filter(k=>script[k]!==undefined)
          .map(k=>[k,script[k]]))});
      scriptsByDeployment.set(deployment,options);
    }
  }
  for(const deployment of (Array.isArray(effectiveMerged.alienDeployments)?effectiveMerged.alienDeployments:[])){
    const research=deployment?.unlockedResearch;
    if(typeof deployment.type!=="string"||typeof research!=="string"||!researchRules[research])continue;
    (missionResearchSources[research]??=[]).push({
      deployment:deployment.type,reward:"mission-success",
      startingCondition:deployment.startingCondition||null,
      scripts:scriptsByDeployment.get(deployment.type)||[]
    });
  }
  // A worn armor contributes exactly one Armor::stats record, not a sum
  // of every item a soldier can eventually unlock. Record only armors with
  // explicit player-soldier type eligibility; all acquisition claims stay
  // conditional until storeItem's research and supply route are resolved.
  const armorCatalog=(Array.isArray(effectiveMerged.armors)?effectiveMerged.armors:[])
    .filter(x=>typeof x?.type==="string"&&Array.isArray(x.units)&&x.units.some(id=>soldierIds.has(id)))
    .map(x=>({
      id:x.type,koName:tr(x.type,"ko"),enName:tr(x.type,"en"),
      soldierTypes:x.units.filter(id=>soldierIds.has(id)),
      storeItem:x.storeItem??null,requires:Array.isArray(x.requires)?x.requires:[],
      stats:readStats(x.stats),weight:x.weight??null,
      extraSecondaryGrowthPercent:Number(x.tags?.ARMOR_GAINS_EXTRA_SECONDARY_STATS_PERCENT)||0,
      frontArmor:x.frontArmor??0,sideArmor:x.sideArmor??0,
      rearArmor:x.rearArmor??0,underArmor:x.underArmor??0,
      sourceFiles:sourceHistory["type:"+x.type]||[]
    }));
  const commendationIndex=Object.fromEntries((Array.isArray(effectiveMerged.commendations)?effectiveMerged.commendations:[])
    .filter(x=>typeof x?.type==="string").map(x=>[x.type,{
      koName:tr(x.type,"ko"),enName:tr(x.type,"en"),
      bonusLevels:Array.isArray(x.soldierBonusTypes)?x.soldierBonusTypes:[],
      criteria:x.criteria??{},killCriteria:x.killCriteria??{},
      missionTypeFilter:x.missionTypeFilter??[]
    }]));
  const birthSupplyItems=new Set(profiles.flatMap(p=>Object.keys(p.acquisitionRequiredItems||{})));
  const declaredItems=new Set((Array.isArray(effectiveMerged.items)?effectiveMerged.items:[])
    .filter(x=>typeof x?.type==="string").map(x=>x.type));
  // One supply index for every existing consumer, not just soldier careers.
  // Keep old referenced IDs (including unresolved ones); add every declared
  // research specimen and ordinary item used by the manufacture planner.
  const neededItems=new Set([
    ...birthSupplyItems,
    ...transformationIndex.flatMap(x=>Object.keys(x.requiredItems||{})),
    ...armorCatalog.map(x=>x.storeItem).filter(id=>id&&id!=="STR_NONE"),
    "STR_DREAM_ECHO","STR_MYSTERY_BOX","STR_GDX_005","STR_AVATAR_MEDALLION"
  ]);
  const include=id=>{if(typeof id==="string"&&id&&id!=="STR_UNAVAILABLE"&&id!=="STR_NONE")neededItems.add(id);};
  for(const rule of Object.values(researchRules))if(rule.needItem===true)include(rule.neededItem);
  // Item-gated events and missions can also be prerequisite supply routes.
  for(const script of [...eventScripts,...(Array.isArray(effectiveMerged.missionScripts)?effectiveMerged.missionScripts:[])])
    for(const [id,value] of Object.entries(script.itemTriggers||{}))if(value===true&&declaredItems.has(id))include(id);
  // The existing fixed-production replay indexes recipes by their outputs.
  // Include all declared inputs AND outputs, including coproducts. Keep
  // soldier/craft-only outputs out of this ordinary-item expansion.
  const recipesForIndex=(Array.isArray(effectiveMerged.manufacture)?effectiveMerged.manufacture:[]);
  const manufacturingEdges=recipesForIndex.map(m=>{
    const outputs=new Set(Object.keys(m.producedItems||{}));
    if(!outputs.size&&!m.spawnedItem&&!m.spawnedPersonType&&!(m.randomProducedItems||[]).length&&declaredItems.has(m.name))outputs.add(m.name);
    for(const row of (Array.isArray(m.randomProducedItems)?m.randomProducedItems:[]))
      if(Number(row?.[0])>0)for(const id of Object.keys(row?.[1]||{}))outputs.add(id);
    return {outputs:[...outputs],inputs:Object.keys(m.requiredItems||{})};
  });
  for(const {outputs,inputs} of manufacturingEdges)for(const id of [...outputs,...inputs])if(declaredItems.has(id))include(id);
  // Close the supply dependency graph to a fixed point, not a two-pass
  // approximation whose result depends on the original recipe order.
  // Unknown/non-item ingredients remain explicit missing references.
  let changed=true;
  while(changed){
    const before=neededItems.size;
    for(const {outputs,inputs} of manufacturingEdges)if(outputs.some(id=>neededItems.has(id)))
      for(const id of inputs)include(id);
    changed=neededItems.size!==before;
  }
  const baseFacilityFunctions=Object.fromEntries((Array.isArray(effectiveMerged.facilities)?effectiveMerged.facilities:[])
    .filter(x=>typeof x?.type==="string")
    .map(x=>[x.type,{
      provides:Array.isArray(x.provideBaseFunc)?x.provideBaseFunc:[],
      requires:Array.isArray(x.requiresBaseFunc)?x.requiresBaseFunc:[],
      research:Array.isArray(x.requires)?x.requires:[],
      construction:{buildCost:x.buildCost??null,buildCostItems:x.buildCostItems||{},
        forbiddenBaseFunc:Array.isArray(x.forbiddenBaseFunc)?x.forbiddenBaseFunc:[],
        buildOverFacilities:Array.isArray(x.buildOverFacilities)?x.buildOverFacilities:[],
        upgradeOnly:x.upgradeOnly===true,fakeUnderwaterOnly:x.fakeUnderwaterOnly===true}
    }]));
  const mapLootByItem=buildMapLootSources(effectiveMerged,neededItems);
  const itemSupply={};
  for(const id of neededItems){
    const it=(Array.isArray(effectiveMerged.items)?effectiveMerged.items:[]).find(x=>x?.type===id);
    const recipes=(Array.isArray(effectiveMerged.manufacture)?effectiveMerged.manufacture:[])
      .filter(x=>Number(x?.producedItems?.[id])>0||
        (x?.name===id&&!Object.keys(x.producedItems||{}).length&&
          !(x.randomProducedItems||[]).length&&!x.spawnedItem))
      .map(x=>({id:x.name,quantity:Number(x.producedItems?.[id])||1,
        implicit:x.name===id&&!Object.keys(x.producedItems||{}).length,
        requires:x.requires??[],requiresBaseFunc:x.requiresBaseFunc??[],
        requiredItems:x.requiredItems??{},cost:x.cost??0}));
    const randomManufacture=(Array.isArray(effectiveMerged.manufacture)?effectiveMerged.manufacture:[])
      .flatMap(m=>{
        const draws=Array.isArray(m.randomProducedItems)?m.randomProducedItems:[];
        const totalWeight=draws.reduce((n,row)=>n+Math.max(0,Number(row?.[0])||0),0);
        return draws.filter(row=>Number(row?.[0])>0&&Number(row?.[1]?.[id])>0)
          .map(row=>({id:m.name,count:row[1][id],weight:row[0],weightTotal:totalWeight,
            requires:m.requires||[],requiredItems:m.requiredItems||{},
            requiresBaseFunc:m.requiresBaseFunc||[]}));
      });
    const researchGrants=(Array.isArray(effectiveMerged.research)?effectiveMerged.research:[])
      .filter(r=>r.spawnedItem===id||(Array.isArray(r.spawnedItemList)&&r.spawnedItemList.includes(id)))
      .map(r=>({research:r.name,count:r.spawnedItem===id?Math.max(1,Number(r.spawnedItemCount)||1):1}));
    const eventGrants=[];
    for(const event of events){
      const grants=[];
      // OXCE awards every entry, including duplicates. Theban revolutionary
      // speech deliberately lists the same assault-clone license THREE times.
      const fixedCount=(Array.isArray(event.everyItemList)?event.everyItemList:[])
        .filter(item=>item===id).length;
      if(fixedCount)grants.push({mode:"every",count:fixedCount});
      if(Number(event.everyMultiItemList?.[id])>0)grants.push({mode:"everyMulti",count:event.everyMultiItemList[id]});
      if((event.randomItemList||[]).includes(id))grants.push({mode:"randomOneOf",choices:event.randomItemList.length});
      if(Number(event.weightedItemList?.[id])>0)grants.push({mode:"weighted",weight:event.weightedItemList[id]});
      for(const group of (Array.isArray(event.randomMultiItemList)?event.randomMultiItemList:[]))
        if(Number(group?.[id])>0)grants.push({mode:"randomMulti",count:group[id],choices:event.randomMultiItemList.length});
      if(grants.length)eventGrants.push({event:event.name,grants,
        scriptIds:[...new Set((eventScriptMatches.get(event.name)||[]).map(s=>s.script))],
        // All consumers need full source gates, not only birth materials.
        // Preserve OR alternatives and fixed award provenance.
        scriptRoutes:eventScriptMatches.get(event.name)||[],
        directResearchAwards:Array.isArray(event.researchList)?
          [...new Set(event.researchList.filter(x=>typeof x==="string"))]:[]});
    }
    itemSupply[id]={exists:!!it,buyCost:it?.costBuy??0,
      // Only requiresBuy controls store visibility; item.requires is a distinct
      // general gate and must never silently replace the purchase prerequisite.
      buyRequires:it?.requiresBuy??[],buyRequirements:it?.buyRequirements??[],
      buyRequiresBaseFunc:it?.requiresBuyBaseFunc??[],buyRequiresCountry:it?.requiresBuyCountry??null,
      generalRequires:it?.requires??[],
      manufacture:recipes,randomManufacture,researchGrants,eventGrants,
      mapLoot:mapLootByItem[id]||{sources:[],sourceCount:0,possiblyTruncated:false}};
  }
  return{
    statKeys:SOLDIER_STAT_KEYS,statLabels:SOLDIER_STAT_LABELS,
    soldiers,profiles,transformations:transformationIndex,bonuses:bonusIndex,profileCounts,resourceDetails,researchRules,eventResearchSources,missionResearchSources,itemSupply,armorCatalog,commendationIndex,baseFacilityFunctions,woundThresholds,
    growthRules:{
      manaPrimary:effectiveMerged.mana?.trainingPrimary??false,
      manaSecondary:effectiveMerged.mana?.trainingSecondary??false,
      maxTaggedArmorSecondaryPercent:Math.max(0,...armorCatalog.map(x=>x.extraSecondaryGrowthPercent))
    },
    counts:{soldiers:soldiers.length,soldierProfiles:profiles.length,soldierTransformations:transformationIndex.length,soldierBonuses:bonusIndex.length,soldierArmors:armorCatalog.length,soldierMedals:Object.keys(commendationIndex).length,soldierResourceFields:Object.values(resourceDetails).reduce((s,x)=>s+x.effective.length,0)}
  };
}
