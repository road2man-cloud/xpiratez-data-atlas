// XPZ-B-0001 followup-69: compose pinned A residence, Jacklazy and exact B source changes.
// Disposable archive only. Does not modify the live workspace or the shared branch.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {applyResidenceProposal} from './XPZ-B-0001-residence-fix-proposal.mjs';
import {runtimeCode as jacklazyCode} from './XPZ-B-0001-jacklazy-fix-proposal.mjs';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const B={db:'ddb120b0c7def5a639116e9c085799013ae7a819',spec:'09d50354f298399314a1948975908f3ba3ba3820'};
const unique=(t,a,b)=>{assert.equal(t.split(a).length,2,'unique anchor '+a);return t.replace(a,b);};
export function applyCombinedProposal(root,bDb,bSpec){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 assert.equal(blob(bDb),B.db);assert.equal(blob(bSpec),B.spec);
 const changes=applyResidenceProposal(root);
 const db='public/db-runtime.js',sp='public/soldiers/modern/specimen-supply.js',ow='public/soldiers/modern/origin-witness.js',cp='public/soldiers/modern/campaign-proof.js';
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const save=(p,t)=>{const b=Buffer.from(t);fs.writeFileSync(path.join(root,p),b);changes[p]={...changes[p],afterBlob:blob(b),afterSha256:sha(b)};};
 // Both runtime changes add functions, rather than replacing A's original restorers.
 const b=bDb.toString('utf8'),start=b.indexOf('// Red wandering monsters:'),end=b.indexOf('function restoreBlockerItemEventRoutes(data){',start);
 assert(start>=0&&end>start);const red=b.slice(start,end);
 let t=read(db);
 t=unique(t,'function restoreBlockerItemEventRoutes(data){',red+jacklazyCode+'\nfunction restoreBlockerItemEventRoutes(data){\n  restoreRedWanderingItemEventRoutes(data);');
 t=unique(t,'  restoreBlockerItemEventRoutes(data);','  restoreBlockerItemEventRoutes(data);\n  restoreJacklazyResearchItemRoutes(data);');
 save(db,t);
 // Start with exact B map code, then port the residence-specific key and month handling.
 const residence=read(sp),keyStart=residence.indexOf('export function gdxResidenceMapKey(e){'),keyEnd=residence.indexOf('export function mapSpecimenClaimKey(e){',keyStart);
 assert(keyStart>=0&&keyEnd>keyStart);const residenceKey=residence.slice(keyStart,keyEnd);
 t=bSpec.toString('utf8');
 t=unique(t,'export function mapSpecimenClaimKey(e){',residenceKey+'export function mapSpecimenClaimKey(e){\n const residenceKey=gdxResidenceMapKey(e);if(residenceKey)return residenceKey;');
 const monthStart=residence.indexOf('const residence=gdxResidenceMapKey(evidence)'),monthEnd=residence.indexOf('\n',residence.indexOf('const month=residence?',monthStart));assert(monthStart>=0&&monthEnd>monthStart);
 const residenceMonthLine=residence.slice(monthStart,residence.indexOf('\n',monthStart));
 t=unique(t,'   const provenPrison=verifiedPrisonDatabasePath(data,source,path,evidence);','   '+residenceMonthLine+'\n   const provenPrison=verifiedPrisonDatabasePath(data,source,path,evidence);');
 t=unique(t,'const month=provenPrison?','const month=(residence||provenPrison)?');
 // Only classify a receipt AFTER the shared map-source validation has succeeded.
 t=unique(t,'// OXCE 8.7.1 RuleAlienMission::generateRace and RuleMissionScript',[
 'export function boundedMapSpecimenClaimKey(e){',
 ' return gdxResidenceMapKey(e)||((prisonDatabaseReceipt(e)||(deploymentPlacement(e?.placement)&&e?.oncePerCampaign===true))?mapSpecimenClaimKey(e):null);',
 '}',
 '// OXCE 8.7.1 RuleAlienMission::generateRace and RuleMissionScript'
 ].join('\n'));
 save(sp,t);
 // Carry bounded claim state through actual common admission, not just planner key filtering.
 t=read(ow);
 t=unique(t,'checkMapSpecimenAssumption,gdxResidenceMapKey','checkMapSpecimenAssumption,boundedMapSpecimenClaimKey');
 t=unique(t,'const residenceKey=mapCheck?.ok?gdxResidenceMapKey(step.mapLootEvidence):null;','const boundedKey=mapCheck?.ok?boundedMapSpecimenClaimKey(step.mapLootEvidence):null;');
 t=unique(t,'if(residenceKey&&(world.residenceMapClaims?.has(residenceKey)||world.completedMissions?.has("STR_LOC_GDX_HOUSE")))throw Error("residence map reward already recovered or mission closed");','if(boundedKey&&(world.boundedMapClaims?.has(boundedKey)||world.completedMissions?.has(step.mapLootEvidence.deployment)))throw Error("bounded map reward already recovered or mission closed");');
 t=unique(t,'if(residenceKey){world.residenceMapClaims=new Set(world.residenceMapClaims||[]);world.residenceMapClaims.add(residenceKey);}','if(boundedKey){world.boundedMapClaims=new Set(world.boundedMapClaims||[]);world.boundedMapClaims.add(boundedKey);}');
 save(ow,t);
 // Clone explicitly across common campaign verifier actions, preserving shape when absent.
 t=read(cp);
 t=unique(t,'    completedMissions:w.completedMissions instanceof Set?new Set(w.completedMissions):null,','    completedMissions:w.completedMissions instanceof Set?new Set(w.completedMissions):null,\n    ...(w.boundedMapClaims instanceof Set?{boundedMapClaims:new Set(w.boundedMapClaims)}:{}),');
 save(cp,t);
 return {changes,B};
}
