import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {applyZanStep,missionSource,stages,script,gate,done,item,claimKey} from './zan01-campaign-v1.mjs';
const root='C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/',native='D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src/';
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const power='STR_UFO_POWER_SOURCE',craft='STR_NIGHTMARE',research='STR_NIGHTMARE_INTERCEPTOR',key='craftBuild:STR_NIGHTMARE:1';
export const materials={STR_ALIEN_ALLOYS:80,STR_UFO_POWER_SOURCE:2,STR_UFO_NAVIGATION:3,STR_ALIEN_FOOD:2,STR_FUSION_TORCH_CLIP:3,STR_FIGHTER_WRECKAGE:1,STR_CLOAKING_DEVICE:1};
const recipe={id:power,requires:['STR_PRECISION_MANUFACTURING'],requiresBaseFunc:['PRINT'],requiredItems:{STR_ELECTRONIC_PIECES:5,STR_ALIEN_ALLOYS:5,STR_SC_WIRE:10},cost:25000,quantity:1,implicit:true};
export function addNightmare(d){
 const files={};function load(dir,n){const b=readFileSync(dir+n);files[n]=sha(b);return b.toString('utf8').replace(/\r\n/g,'\n');}
 const r=load(root,'Piratez.rul'),g=load(root,'Piratez_Globals.rul'),f=load(root,'Piratez_Factions.rul'),p=load(root,'Piratez_Planet.rul');
 assert.equal(files['Piratez.rul'],'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 function block(s,h){const i=s.indexOf(h+'\n');assert(i>=0,h);const j=s.indexOf('\n  - ',i+1);return s.slice(i,j<0?undefined:j);}
 const powerRule=block(r,'  - name: '+power+'\n    category: STR_UFO_COMPONENT');
 assert(powerRule.includes('requires:\n      - STR_PRECISION_MANUFACTURING\n    space: 50\n    time: 2500\n    cost: 25000\n    requiresBaseFunc: [PRINT]\n    requiredItems:\n      STR_ELECTRONIC_PIECES: 5\n      STR_ALIEN_ALLOYS: 5\n      STR_SC_WIRE: 10')&&!powerRule.includes('producedItems:'));
 const craftRule=block(r,'  - name: '+craft);assert(craftRule.includes('category: STR_CRAFT\n    requires:\n      - '+research+'\n    space: 0\n    time: 20000\n    cost: 900000\n    requiresBaseFunc: [WORKS]\n    requiredItems:\n'+Object.entries(materials).map(([k,v])=>'      '+k+': '+v).join('\n')));
 const craftDef=block(r,'  - type: '+craft);assert(craftDef.includes('soldiers: 3')&&craftDef.includes('pilots: 2'));
 const a=g.indexOf('    allowedCraft: &allowedCraftIPL\n'),z=g.indexOf('\n  - ',a);assert(a>=0&&g.slice(a,z).includes('      - '+craft));assert(block(g,'  - type: STR_STARCON_MARS').includes('allowedCraft: *allowedCraftIPL'));
 assert(block(f,'  - type: '+stages[0]+'\n    startingCondition: STR_STARCON_MARS').includes('nextStage: '+stages[1]));
 assert(block(f,'  - type: '+stages[1]).includes('missionBountyItem: '+item));
 assert(block(p,'  - type: REGION_LABYRINTHUS_NOCTIS').includes('missionZones:'));
 const select=load(native,'Geoscape/SelectDestinationState.cpp'),confirm=load(native,'Geoscape/ConfirmDestinationState.cpp');
 assert(select.includes('_btnCydonia->setVisible(false)')&&select.includes('getSpacecraft()'));assert(confirm.includes('getAllowedCraft()'));
 const old=d.itemSupply[power]??{};assert(d.sourceItemIds.has(power));const existing=(old.manufacture??[]).find(x=>x.id===power);if(existing)for(const k of Object.keys(recipe))assert.deepEqual(existing[k],recipe[k]);
 return {...d,itemSupply:{...d.itemSupply,[power]:{...old,exists:true,manufacture:existing?old.manufacture:[...(old.manufacture??[]),recipe]}},nightmareProof:{schema:'XPZ_NIGHTMARE_MARS_V1',files,recipe,craft,materials,research,craftKey:key,policy:'Conditional non-final mission target, original allowed craft; actual launch, transport, pilots, crew, armor, fuel, victory, build time and capacity not observed.'}};
}
export const nightmareBuild=month=>({type:'nightmareBuild',month,craft,receiptKey:key,assumeWorkshopCapacity:true,assumeHangarCapacity:true,assumeBuildTime:true});
export const nightmareBounty=month=>({type:'nightmareBounty',month,craft,stages:[...stages],script,receiptKey:claimKey,craftReceipt:key,assumeOutcome:true,assumeFullVictory:true,assumeEligibleSquad:true,assumeStageTransition:true,assumeTransport:true});
export function applyNightmare(w,s,d,origin){
 const fail=reason=>({ok:false,world:w,reason}),active=id=>w.researched.has(id)&&!w.disabled.has(id);
 if(!eq(d.nightmareProof?.materials,materials)||!eq(d.nightmareProof?.recipe,recipe)||w.pendingFree)return fail('nightmare source or pending mismatch');
 if(s.type==='nightmareBuild'){
 if(!eq(s,nightmareBuild(w.month))||w.mapClaimKeys.includes(key)||!active(research)||!w.baseFunctions.has('WORKS')||w.funds<900000||Object.entries(materials).some(([k,v])=>(w.items[k]??0)<v))return fail('nightmare build prerequisites');
 const n=structuredClone(w);n.funds-=900000;for(const [k,v] of Object.entries(materials))n.items[k]-=v;n.mapClaimKeys.push(key);return {ok:true,world:n,assumed:true,notes:['Conditional nightmare craft build, original cost and materials']};}
 if(!eq(s,nightmareBounty(w.month))||!active(gate)||active(done)||w.disabled.has(done)||!w.mapClaimKeys.includes(key)||w.mapClaimKeys.includes(claimKey)||w.completedMissions?.has(stages[1])||!(d.missionResearchSources[done]??[]).some(x=>eq(x,missionSource)))return fail('nightmare mission prerequisites');
 const res=origin(w,{type:'missionResearch',research:done,deployment:stages[1],script,assumeOutcome:true},d);
 if(!res.ok||!res.world.researched.has(done)||res.world.disabled.has(done)||!res.world.completedMissions?.has(stages[1])||res.world.pendingFree)return fail(res.reason??'mission completion mismatch');
 res.world.items[item]=(res.world.items[item]??0)+1;res.world.mapClaimKeys.push(claimKey);return {...res,assumed:true,notes:[...(res.notes??[]),'Conditional Nightmare eligible transport and two-stage full victory; actual game not certified']};
}
