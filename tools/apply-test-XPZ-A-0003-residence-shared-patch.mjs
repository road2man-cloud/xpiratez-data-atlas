// Reproduce exact C shared alternative inside disposable CI checkout only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pathOrigin='public/soldiers/modern/origin-witness.js',pathSupply='public/soldiers/modern/specimen-supply.js',pathForward='public/research-v2/forward/forward-core.js';
const pins={[pathOrigin]:'ec0c405197f3ecdf476c0b046d04297541a4ef43',[pathSupply]:'09d50354f298399314a1948975908f3ba3ba3820',[pathForward]:'229444f907104e9767b6c16a2f77a59d1f44e639'};
const bytes=p=>{const b=fs.readFileSync(p);if(pins[p])assert.equal(hash(b),pins[p]);return b};
bytes(pathForward);
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'unique patch anchor '+from);return s.replace(from,to)}
const original=bytes(pathOrigin).toString('utf8');
let proposal=replaceOnce(original,'applySpecimenPurchase,checkMapSpecimenAssumption}', 'applySpecimenPurchase,checkMapSpecimenAssumption,mapSpecimenClaimKey}');
proposal=replaceOnce(proposal,"      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);", "      const hasMapClaim=Object.hasOwn(step,'mapLootEvidence');\n      if(hasMapClaim&&Object.hasOwn(step,'facilityEvidence'))throw Error('map/facility evidence mixed');\n      if(Object.hasOwn(step,'facilityEvidence'))return applyFacilityCapability(input,step,data);");
proposal=replaceOnce(proposal,'      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);', "      if(mapCheck&&!mapCheck.ok)throw Error(mapCheck.reason);\n      const claimKey=hasMapClaim?mapSpecimenClaimKey(step.mapLootEvidence):null;\n      if(claimKey!==null&&world.mapClaimKeys?.includes(claimKey))throw Error('duplicate map claim: '+claimKey);");
proposal=replaceOnce(proposal,"      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};","      if(claimKey!==null)world.mapClaimKeys=[...(world.mapClaimKeys||[]),claimKey];\n      return {ok:true,world,assumed:true,notes:['외부 획득 미검증: '+step.reason,...(mapCheck?.notes||[])]};");
const proposedBytes=Buffer.from(proposal);
assert.equal(hash(proposedBytes),'3236dac8e093d8e27f8e482c24dc6f77b5bb888c');

const pathCampaign='public/soldiers/modern/campaign-proof.js';
assert.equal(hash(bytes(pathCampaign)),'fe6849c5eb7802b8632f236510f6779b066fedb8');
const supply=bytes(pathSupply).toString('utf8');
const bookPredicate=`const residenceBookReceipt=e=>e?.item==='STR_BOOK_OF_SORCERY'&&
 (e.placement??'fixedOnBlock')==='fixedOnBlock'&&e.terrain==='GDX_HOUSE'&&e.block==='GDX_HOUSE'&&
 e.deployment==='STR_LOC_GDX_HOUSE'&&e.mission==='STR_LOC_GDX_CANYON_OF_DEATH'&&e.script==='gdxResidenceMission';
`;
let supplyProposal=replaceOnce(supply,'export function mapSpecimenClaimKey(e){',bookPredicate+'export function mapSpecimenClaimKey(e){');
supplyProposal=replaceOnce(supplyProposal,'(bounded||prisonDatabaseReceipt(e))?null:e?.month','(bounded||prisonDatabaseReceipt(e)||residenceBookReceipt(e))?null:e?.month');
const campaign=bytes(pathCampaign).toString('utf8');
const bountyAnchor='  if(!world.completedMissions)world.completedMissions=new Set();\n  world.completedMissions.add(step.deployment);';
const bountyPatch=`  // Scoped conditional residence victory only. The raw-backed projection is
  // required; other mission bounties remain outside this proposal.
  const residence=data.b35Residence;
  if(residence&&step.deployment==='STR_LOC_GDX_HOUSE'&&step.script==='gdxResidenceMission'&&step.research==='STR_LOC_GDX_HOUSE_DONE'){
    if(data.meta?.mod?.version!=='v.o2'||data.meta?.source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e'||
      residence.initialDeployment!=='STR_LOC_GDX_CANYON_OF_DEATH'||residence.secondStage!==step.deployment||residence.script!==step.script||
      residence.trigger!=='STR_GDX_104'||residence.successResearch!==step.research||residence.bounty!=='STR_FOWLER_SWORD'||residence.book!=='STR_BOOK_OF_SORCERY'||residence.count!==1||
      script.initialDeployment!==residence.initialDeployment||JSON.stringify(script.nextStages)!==JSON.stringify([step.deployment])||
      JSON.stringify(script.researchPositive)!==JSON.stringify([residence.trigger])||JSON.stringify(script.researchNegative)!==JSON.stringify([step.research])||
      !data.sourceItemIds?.has(residence.bounty)||!world.researched.has(step.research))
      return fail('blocked','residence bounty provenance mismatch');
    const total=Number(world.items[residence.bounty]??0)+1;
    if(!Number.isSafeInteger(total)||total<1)return fail('blocked','residence bounty stock invalid');
    world.items[residence.bounty]=total;
    granted.notes=[...arr(granted.notes),'conditional atomic residence bounty: '+residence.bounty+' x1'];
  }
`+bountyAnchor;
const campaignProposal=Buffer.from(replaceOnce(campaign,bountyAnchor,bountyPatch));
const supplyBytes=Buffer.from(supplyProposal);

assert.equal(hash(supplyBytes),'24a4dd4aea710f5053cfe985ef149e1667488972');
assert.equal(hash(campaignProposal),'98891782f16e3c7723ac2e585fa6f93ccd525268');
for(const [p,b] of [[pathOrigin,proposedBytes],[pathSupply,supplyBytes],[pathCampaign,campaignProposal]]){fs.writeFileSync(p,b);console.log('VIRTUAL '+p+' '+hash(b));}
assert.equal(hash(bytes(pathForward)),pins[pathForward]);
