import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const defs={STR_FUSION_TORCH_CLIP:[8000,'STR_CONTACT_SHIP_JUNKYARD'],STR_FIGHTER_WRECKAGE:[75000,'STR_CONTACT_SHIP_JUNKYARD'],STR_CLOAKING_DEVICE:[75000,'STR_CLOAKING_DEVICE'],STR_SC_WIRE:[2500,'STR_CONTACT_GENERAL_SUPPLIES'],STR_UFO_POWER_SOURCE:[1250000,'STR_CONTACT_SHIP_JUNKYARD']};
export function addMarsPurchase(d){
 const bytes=readFileSync('C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset/Piratez.rul');
 const sha=createHash('sha256').update(bytes).digest('hex');assert.equal(sha,'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),itemSupply={...d.itemSupply},proof=[];
 for(const [id,[price,gate]] of Object.entries(defs)){
  const h='  - type: '+id+'\n';assert.equal(raw.split(h).length,2,id);const i=raw.indexOf(h),end=raw.indexOf('\n  - ',i+1),b=raw.slice(i,end);
  assert(b.includes('    costBuy: '+price+'\n')&&b.includes('    requiresBuy:\n      - '+gate+'\n'));
  assert(!/^    (requires|requiresBuyBaseFunc|requiresBuyCountry|buyRequirements|refNode|scripts):/m.test(b),id);
  const old=itemSupply[id]??{};assert(d.sourceItemIds.has(id));assert(!old.buyCost||old.buyCost===price,id);assert(!old.buyRequiresCountry,id);assert(!old.buyRequirements||Object.keys(old.buyRequirements).length===0,id);
  assert(!(old.generalRequires??[]).length&&!(old.buyRequiresBaseFunc??[]).length,id);assert(!(old.buyRequires??[]).length||JSON.stringify(old.buyRequires)===JSON.stringify([gate]),id);
  itemSupply[id]={...old,exists:true,buyCost:price,buyRequires:[gate],generalRequires:[],buyRequiresBaseFunc:[],buyRequirements:[],buyRequiresCountry:null};
  proof.push({id,price,gate,old:{exists:old.exists??null,buyCost:old.buyCost??null,buyRequires:old.buyRequires??null},ruleSha:sha});
 }
 return {...d,itemSupply,marsPurchaseProof:{schema:'XPZ_MARS_PURCHASE_PROJECTION_V1',proof,policy:'Exact original base-price and research gates; actual availability and delivery assumed; existing engine purchase validator unchanged.'}};
}
