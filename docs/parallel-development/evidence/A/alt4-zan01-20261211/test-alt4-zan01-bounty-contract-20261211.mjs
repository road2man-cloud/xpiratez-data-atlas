import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const engine=process.env.XPZ_ENGINE_ROOT||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
const load=(p,h)=>{const b=readFileSync(p);assert.equal(sha(b),h);return b.toString('utf8').split(/\r?\n/);};
const f=load(root+'/Piratez_Factions.rul','c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95');
const r=load(root+'/Piratez.rul','ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const e=load(engine+'/Battlescape/DebriefingState.cpp','1232e938abaa18746b09529f5e3581b9b8ef17ea2acfd3bb87f133db0f55326a');
function block(lines,key,field){const a=lines.flatMap((x,i)=>x==='  - '+field+': '+key?[i]:[]);return a.map(i=>({line:i+1,lines:lines.slice(i,lines.findIndex((x,j)=>j>i&&/^  - |^[a-zA-Z]/.test(x)))}));}
const script=block(f,'LabyrinthusNoctisMissionA','type')[0];
const landing=block(f,'STR_LABYRINTHUS_NOCTIS_LANDING','type').find(b=>b.lines.includes('    nextStage: STR_LABYRINTHUS_NOCTIS'));
const final=block(f,'STR_LABYRINTHUS_NOCTIS','type').find(b=>b.lines.includes('    missionBountyItem: STR_ZAN_01'));
const research=block(r,'STR_ZAN_01','name')[0];
assert(script&&landing&&final&&research);
for(const x of ['        STR_LABYRINTHUS_NOCTIS_LANDING: 100','        REGION_LABYRINTHUS_NOCTIS: 100','      STR_GDX_135: true','      STR_LABYRINTHUS_NOCTIS_DONE: false','    executionOdds: 100'])assert(script.lines.includes(x),x);
assert(landing.lines.includes('    startingCondition: STR_STARCON_MARS'));
assert(final.lines.includes('    unlockedResearch: STR_LABYRINTHUS_NOCTIS_DONE'));
assert(!final.lines.some(x=>x.startsWith('    missionBountyItemCount:')));
assert(research.lines.includes('    needItem: true')&&research.lines.includes('    destroyItem: true'));
const native=e.slice(2134,2147).join('\n');for(const x of ['if (success && ruleDeploy && base)','getMissionBountyItem()','std::max(1, ruleDeploy->getMissionBountyItemCount())','addItemsToBaseStores(bountyItem, base, bountyQty, true)'])assert(native.includes(x),x);
const contract={script:'LabyrinthusNoctisMissionA',stages:['STR_LABYRINTHUS_NOCTIS_LANDING','STR_LABYRINTHUS_NOCTIS'],item:'STR_ZAN_01',count:1,claimKey:'mission-bounty:STR_LABYRINTHUS_NOCTIS:STR_ZAN_01'};
function validate(w,a){return a.script===contract.script&&JSON.stringify(a.stages)===JSON.stringify(contract.stages)&&a.item===contract.item&&a.count===1&&a.assumeVictory===true&&w.active.includes('STR_GDX_135')&&!w.active.includes('STR_LABYRINTHUS_NOCTIS_DONE')&&w.marsAccess===true&&!w.claims.includes(contract.claimKey)&&Object.keys(a).sort().join(',')==='assumeVictory,count,item,script,stages';}
const w={active:['STR_GDX_135'],marsAccess:true,claims:[]};const a={script:contract.script,stages:contract.stages,item:contract.item,count:1,assumeVictory:true};
const checks={valid:validate(w,a),wrongScript:!validate(w,{...a,script:'fake'}),missingStage:!validate(w,{...a,stages:[contract.stages[1]]}),wrongItem:!validate(w,{...a,item:'fake'}),wrongCount:!validate(w,{...a,count:2}),noVictory:!validate(w,{...a,assumeVictory:false}),missingGate:!validate({...w,active:[]},a),closed:!validate({...w,active:[...w.active,'STR_LABYRINTHUS_NOCTIS_DONE']},a),noMars:!validate({...w,marsAccess:false},a),duplicate:!validate({...w,claims:[contract.claimKey]},a),extraFunds:!validate(w,{...a,funds:1})};
assert(Object.values(checks).every(Boolean));
const result={schema:'XPZ_ALT4_ZAN01_BOUNTY_CONTRACT_FIXTURE_V1',contract,checks,rawLines:{script:script.line,landing:landing.line,final:final.line,research:research.line},fixtureOnly:true,marsAccessIsAbstractInput:true,campaignExecuted:false,actualGameCertified:false};
writeFileSync(new URL('alt4-zan01-bounty-contract-result-20261211.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
