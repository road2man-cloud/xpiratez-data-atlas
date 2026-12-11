import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/';
const id='STR_DOCTOR_X_A70',outside='STR_LOC_STYX_BLACK_TOWER_OUTSIDE',inside='STR_LOC_STYX_BLACK_TOWER',spawn='STR_SPAWN_DOCTOR_X_A70',token='STR_GDX_117',corpse='STR_CORPSE_DOCTOR_X_SORCERESS';
const raw={};function read(n){const b=readFileSync(root+'Ruleset/'+n);raw[n]=sha(b);return b.toString('utf8').split(/\r?\n/);}
function blocks(lines,tag,key){return lines.flatMap((x,i)=>x==='  - '+tag+': '+key?[{line:i+1,lines:lines.slice(i,lines.findIndex((y,j)=>j>i&&/^  - |^[A-Za-z]/.test(y)))}]:[]);}
const r=read('Piratez.rul'),f=read('Piratez_Factions.rul'),p=read('Piratez_Planet.rul'),m=read('Piratez_Mapscripts.rul'),g=read('Piratez_Globals.rul');
const sc=blocks(f,'type','GudrunSorceressRetrieval')[0],mission=blocks(f,'type',outside).find(x=>x.lines.includes('    raceWeights:')),first=blocks(f,'type',outside).find(x=>x.lines.includes('    data:')),last=blocks(f,'type',inside).find(x=>x.lines.includes('    data:'));
assert.deepEqual(sc.lines.filter(x=>x.trim()),['  - type: GudrunSorceressRetrieval','    firstMonth: 0','    missionWeights:','      0:','        '+outside+': 100','    targetBaseOdds: 100','    useTable: false','    researchTriggers:','      '+corpse+': true','      STR_GDX_151: false','      STR_LOC_STYX_BLACK_TOWER_DONE: false','    itemTriggers:','       '+id+': false','       '+token+': true','    executionOdds: 70','    startDelay: 3000','    randomDelay: 40000']);
assert(mission.lines.includes('    siteType: '+outside)&&mission.lines.includes('          STR_STYGIAN_RACE: 100')&&mission.lines.includes('        objectiveOnXcomBase: true'));
assert(first.lines.includes('    nextStage: '+inside)&&first.lines.includes('    startingCondition: STR_STARCON_SHADOWLANDS_SORCERESS'));
assert(last.lines.includes('    vipSurvivalPercentage: 100')&&last.lines.includes('    unlockedResearch: STR_LOC_STYX_BLACK_TOWER_DONE')&&last.lines.includes('      - STYXTOWER')&&!last.lines.some(x=>/^    nextStage:/.test(x)));
const ter=blocks(p,'name','STYXTOWER')[0],map=blocks(m,'type','STYXTOWER')[0];
assert.deepEqual(ter.lines.filter(x=>/^      - name: /.test(x)),['      - name: STYX_DARKTOWER']);
assert.equal(ter.lines[ter.lines.indexOf('          '+spawn+':')+1],'            - [11, 14, 14]');assert.deepEqual(map.lines.filter(x=>x.trim()),['  - type: STYXTOWER','    commands:','    - type: addBlock','      size: 2']);
const mapBytes=readFileSync(root+'MAPS/STYX_DARKTOWER.MAP');assert.deepEqual([...mapBytes.subarray(0,3)].sort((a,b)=>a-b),[16,20,20]);
const s=blocks(r,'type',spawn)[0],u=blocks(r,'type',id).find(x=>x.lines.includes('    vip: true')),item=blocks(r,'type',id).find(x=>x.lines.includes('    fixedWeapon: true'));
assert(s.lines.includes('    spawnUnit: '+id)&&s.lines.includes('    spawnUnitFaction: 0')&&s.lines.includes('    scripts: *ScriptPrimeAuto0')&&s.lines.includes('    recover: false'));
assert(r.some((x,i)=>x==='    scripts: &ScriptPrimeAuto0'&&r.slice(i,i+6).includes('        item.setFuseTimer fuseLength;')&&r.slice(i,i+6).includes('        battle_game.randomRange fuseLength 0 0;')));
assert(u.lines.includes('    civilianRecoveryType: '+id));assert(item&&!item.lines.some(x=>/^    (refNode|liveAlien|recoveryTransformations):/.test(x)));assert(!blocks(r,'type',id).some(x=>x.line!==item.line&&x.line!==u.line&&x.lines.includes('    fixedWeapon: true')));
const soldierHeaders=r.filter(x=>x==='  - type: '+id);assert.equal(soldierHeaders.length,2);
const condition=blocks(g,'type','STR_STARCON_SHADOWLANDS_SORCERESS')[0];assert(condition.lines.includes('      '+token+': 1')&&condition.lines.includes('    destroyRequiredItems: false')&&condition.lines.includes('    allowedCraft: *AllowedCraftShadowlands'));
const fixtureBytes=readFileSync(new URL('a70-final-recovery-contract-result-20261211.json',import.meta.url));assert.equal(sha(fixtureBytes),'7061397cae179652252c6c8b3357cd8d73e842a7ed13e0e0b2eb2042397c4e9e');const fixture=JSON.parse(fixtureBytes);assert.equal(fixture.passed,16);assert(fixture.tests.every(x=>x.passed));
const ref='f0134ef8065799c7723953d64b565f7832bfd782';
const checks={
 'Battlescape/BattlescapeGame.cpp':['case 0:','faction = FACTION_PLAYER;','_save->createTempUnit(type, faction);','if (positionValid)','if (bu->getStatus() != STATUS_DEAD && bu->getUnitRules())','if (bu->getUnitRules()->isRecoverableAsCivilian())','resummonAsCivilians.push_back(bu->getUnitRules());','FACTION_NEUTRAL,','newUnit->markAsResummonedFakeCivilian();'],
 'Savegame/SavedBattleGame.cpp':['if (faction == FACTION_PLAYER)','if (nextUnitId <= 0)','newUnit->setSummonedPlayerUnit(true);'],
 'Battlescape/BattlescapeState.cpp':['_battleGame->tallySummonedVIPs();','_battleGame->removeSummonedPlayerUnits();','if (!nextStage.empty() && inExitArea && !isPreview)','bgen.nextStage();'],
 'Mod/Unit.cpp':['mod->loadNameNull(_type, _civilianRecoveryTypeName, reader["civilianRecoveryType"]);','mod->getSoldier(_civilianRecoveryTypeName, false)','mod->linkRule(_civilianRecoveryItemType, _civilianRecoveryTypeName);'],
 'Mod/RuleItem.cpp':['_liveAlien(false)','return _liveAlien;','reader.tryRead("recoveryTransformations", _recoveryTransformationsName);'],
 'Battlescape/DebriefingState.cpp':['else if (oldFaction == FACTION_NEUTRAL)','if ((aborted && !success) || playersSurvived == 0)','if (!ignoreLivingCivilians || bunit->isResummonedFakeCivilian())','recoverCivilian(bunit, base, craft);','rule->getCivilianRecoveryItemType()','if (!ruleItem->isAlien())','addItemsToBaseStores(ruleItem, base, 1, true);','const auto& recoveryTransformations = ruleItem->getRecoveryTransformations();','if (!recoveryTransformations.empty())','base->getStorageItems()->addItem(ruleItem, quantity);']
};
const native={};
for(const [file,needles] of Object.entries(checks)){
 const j=JSON.parse(execFileSync('gh',['api','repos/MeridianOXC/OpenXcom/contents/src/'+file+'?ref='+ref],{maxBuffer:8*1024*1024})),b=Buffer.from(j.content,'base64'),t=b.toString('utf8');
 assert.equal(blob(b),j.sha);for(const n of needles)assert(t.includes(n),file+': '+n);
 native[file]={blob:j.sha,sha256:sha(b),checks:needles.map(n=>({text:n,line:t.slice(0,t.indexOf(n)).split('\n').length}))};
}
const result={schema:'XPZ_A_A70_NATIVE_SOURCE_V1',raw,fixtureSha:sha(fixtureBytes),fixturePassed:16,ref,native,source:{id,script:sc,mission,first,last,terrain:ter,map,spawn:s,unit:u,item,condition,mapSha:sha(mapBytes)},scope:'Original rules plus pinned upstream source; conditional two-stage rescue provenance only',actualGameCertified:false,campaignExecuted:false,remaining:['Actual eligible craft and squad','Mission generation, successful stage transition, spawn placement and survival','Installed binary equivalence']};
writeFileSync(new URL('a70-native-source-v1-result.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({checks:Object.values(native).reduce((n,x)=>n+x.checks.length,0),raw:raw,ref,fixturePassed:16,campaignExecuted:false}));
