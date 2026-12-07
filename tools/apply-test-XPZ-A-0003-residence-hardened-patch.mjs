import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const replaceOnce=(s,from,to)=>{assert.equal(s.split(from).length,2,from);return s.replace(from,to)};
const pathSupply='public/soldiers/modern/specimen-supply.js',pathCampaign='public/soldiers/modern/campaign-proof.js';
const supplyBytes=fs.readFileSync(pathSupply),campaignProposal=fs.readFileSync(pathCampaign),supplyProposal=supplyBytes.toString('utf8');
const raw=fs.readFileSync(process.argv[2]);assert.equal(sha(raw),'63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310');const report=JSON.parse(raw),q=report.bountyProjection,stage=q.secondStage;
assert.equal(hash(supplyBytes),'24a4dd4aea710f5053cfe985ef149e1667488972');
assert.equal(hash(campaignProposal),'98891782f16e3c7723ac2e585fa6f93ccd525268');
const expectedMap={sourceCount:1,sources:[report.mapProjection],possiblyTruncated:false};
const expectedMission={deployment:stage,reward:'mission-success',startingCondition:'STR_STARCON_NOLANDTANKS',scripts:[report.missionProjection]};
const projectionIdentity={bounty:q,mission:[expectedMission],map:expectedMap};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const projectionDigest=sha(Buffer.from(JSON.stringify(stable(projectionIdentity))));
const projectionCheck=`
// Narrow immutable, raw-backed B35 projection bundle; no extrapolation to
// other missions, arbitrary months, or source versions. Object key ordering
// is immaterial; all array contents and relevant data fields must match.
const residenceExpected=${JSON.stringify(projectionIdentity)};
const residenceStable=x=>Array.isArray(x)?x.map(residenceStable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,residenceStable(x[k])])):x;
const residenceEqual=(a,b)=>JSON.stringify(residenceStable(a))===JSON.stringify(residenceStable(b));
export function residenceProjectionVerified(data){
 return data?.meta?.mod?.version==='v.o2'&&
 data?.meta?.source?.metadataSha256==='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'&&
 data.sourceItemIds instanceof Set&&data.sourceItemIds.has('STR_BOOK_OF_SORCERY')&&data.sourceItemIds.has('STR_FOWLER_SWORD')&&
 data.itemSupply?.STR_BOOK_OF_SORCERY?.exists===true&&
 residenceEqual(data.b35Residence,residenceExpected.bounty)&&
 residenceEqual(data.missionResearchSources?.STR_LOC_GDX_HOUSE_DONE,residenceExpected.mission)&&
 residenceEqual(data.itemSupply.STR_BOOK_OF_SORCERY.mapLoot,residenceExpected.map);
}
`;
let hardenedSupply=replaceOnce(supplyProposal,'export function mapSpecimenClaimKey(e){',projectionCheck+'export function mapSpecimenClaimKey(e){');
hardenedSupply=replaceOnce(hardenedSupply," const e=step.mapLootEvidence,entries=Object.entries(step.items||{});"," const e=step.mapLootEvidence,entries=Object.entries(step.items||{});\n if(e?.item==='STR_BOOK_OF_SORCERY'&&(data.meta?.mod?.version==='v.o2'||data.b35Residence!=null||e.deployment==='STR_LOC_GDX_HOUSE'||e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'||e.script==='gdxResidenceMission')&&(!residenceBookReceipt(e)||!residenceProjectionVerified(data)))\n  return {ok:false,reason:'residence projection package mismatch'};");
let hardenedCampaign=replaceOnce(campaignProposal.toString('utf8'),'const arr=x=>Array.isArray(x)?x:[];','import {residenceProjectionVerified} from "./specimen-supply.js?v=20261201-map-condition-1";\nconst arr=x=>Array.isArray(x)?x:[];');
hardenedCampaign=replaceOnce(hardenedCampaign,'function missionResearch(world,step,data){',"function missionResearch(world,step,data){\n  if((step.deployment==='STR_LOC_GDX_HOUSE'||step.research==='STR_LOC_GDX_HOUSE_DONE')&&\n     (step.deployment!=='STR_LOC_GDX_HOUSE'||step.script!=='gdxResidenceMission'||step.research!=='STR_LOC_GDX_HOUSE_DONE'||step.assumeOutcome!==true||!residenceProjectionVerified(data)))\n    return fail('blocked','residence projection package mismatch');");
const hardenedSupplyBytes=Buffer.from(hardenedSupply),hardenedCampaignBytes=Buffer.from(hardenedCampaign);

assert.equal(projectionDigest,'d5841d464b4525352566112c15bc5b67c0a7ad1e46c3ea0b28a5a250d9eea3d6');
assert.equal(hash(hardenedSupplyBytes),'818530649330018a2731985ab25ea6b33bff9077');assert.equal(hash(hardenedCampaignBytes),'dd18606f2102e564cfbafb52052210cdafbded6c');
fs.writeFileSync(pathSupply,hardenedSupplyBytes);fs.writeFileSync(pathCampaign,hardenedCampaignBytes);console.log('PASS exact hardened bytes');
