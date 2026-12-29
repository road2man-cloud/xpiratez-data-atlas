// followup-77: narrow source-pinned first-time newspaper lab action.
// Only an isolated archive may be patched. No general zero-cost bypass.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const rawHash='ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6';
const nativePins={
 'Mod/RuleResearch.cpp':'79fbc1c182c1234ecbba5c11184e1e95c5ab8edf227c92526a61301a144cb759',
 'Basescape/ResearchInfoState.cpp':'ec1f1bc533c989b7356fcd35e699c4c934ed2efce12043ed055dd06b26802e28',
 'Savegame/ResearchProject.cpp':'44eb8e25ffe4b474c428d32048358dd3f0713fdb0b2c51e13e5d844fe305fa84',
 'Savegame/Base.cpp':'74dfc9256c0b8bae9e10bc2412b7aee233d97f6897704e77f9319c2229223c99',
 'Savegame/SavedGame.cpp':'ea740bca12f3fc678f4122bedcb1c14c8c4f0f1ad3cb3494805723125d747bd5'
};
const direct=Array.from({length:30},(_,i)=>'STR_NEWSPAPER_'+String(i+1).padStart(3,'0')).concat('STR_NEWSPAPER_032','STR_VIP_005');
const guardCode=
'// Source-pinned first-time physical newspaper project; not an observed UI action.\n'+
'function newspaperLabSourceVerified(world,id,data){\n'+
'  if(id!=="STR_NEWSPAPER"||world.researched.has(id)||!(world.activeResearch instanceof Set)||world.activeResearch.has(id))return false;\n'+
'  if(data.meta?.source?.metadataSha256!=="a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e"||!arr(data.meta?.source?.rules).some(x=>x.file==="Piratez.rul"&&x.sha256==="'+rawHash+'"))return false;\n'+
'  const r=data.researchRules?.[id],expected='+JSON.stringify(direct)+';\n'+
'  return data.sourceItemIds instanceof Set&&data.sourceItemIds.has(id)&&r?.cost===0&&r.needItem===true&&r.neededItem===id&&r.destroyItem===true&&r.returnsItem===false&&r.repeatable===false&&r.sequentialGetOneFree===false&&r.lookup===null&&["dependencies","requires","requiresBaseFunc","unlocks","disables","reenables"].every(k=>Array.isArray(r[k])&&!r[k].length)&&JSON.stringify(r.getOneFree)===JSON.stringify(expected)&&JSON.stringify(r.getOneFreeProtected)===JSON.stringify({STR_GUILD_ANGRY:["STR_NEWSPAPER_031"]});\n'+
'}\n';
function replaceOnce(t,a,b){assert.equal(t.split(a).length,2,'anchor not unique: '+a);return t.replace(a,b);}
export function applyNewspaperProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'),'disposable archive required');
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const engineRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const bytes=fs.readFileSync(path.join(rawRoot,'Piratez.rul'));assert.equal(sha(bytes),rawHash);
 const raw=bytes.toString('utf8').replace(/\r\n/g,'\n'),key='\n  - name: STR_NEWSPAPER\n',i=raw.indexOf(key);assert(i>=0);
 const block=raw.slice(i+1).split(/\n  - (?:name|type|id): |\n\S/)[0];
 assert.match(block,/needItem: true\s+destroyItem: true\s+points: 100\s+getOneFree:/);
 assert(!/^\s+(cost|requires|dependencies|returnsItem|repeatable):/m.test(block));
 assert.deepEqual([...block.matchAll(/^      - (STR_[A-Z0-9_]+)$/gm)].map(m=>m[1]),direct);
 assert.match(block,/getOneFreeProtected:\s+STR_GUILD_ANGRY:\s+- STR_NEWSPAPER_031/);
 for(const [f,h] of Object.entries(nativePins))assert.equal(sha(fs.readFileSync(path.join(engineRoot,f))),h,f);
 const ui=fs.readFileSync(path.join(engineRoot,'Basescape/NewResearchListState.cpp'),'utf8');
 assert(ui.includes('if (rule->getRequirements().empty())')&&ui.includes('new ResearchInfoState(_base, _projects[_lstResearch->getSelectedRow()])'));
 const header=fs.readFileSync(path.join(engineRoot,'Mod/RuleResearch.h'),'utf8');assert(header.includes('return _needItem && (_destroyItem || _returnsItem);'));
 const changes={};const patch=(p,fn)=>{const full=path.join(root,p),b=fs.readFileSync(full),n=Buffer.from(fn(b.toString('utf8')));fs.writeFileSync(full,n);changes[p]={before:blob(b),after:blob(n),afterSha256:sha(n)};};
 patch('public/soldiers/modern/event-chronology.js',t=>replaceOnce(t,'if(rule.cost===0&&!options.labAvailabilityObserved)','if(rule.cost===0&&!options.labAvailabilityObserved&&!options.labAvailabilitySourceVerified)'));
 patch('public/soldiers/modern/campaign-proof.js',t=>{
  t=replaceOnce(t,'function grantResearch(world,id,data,method="research",options={}){',guardCode+'function grantResearch(world,id,data,method="research",options={}){');
  return replaceOnce(t,'}else if(step.type==="research")result=grantResearch(trial,step.id,data,"research");','}else if(step.type==="research")result=grantResearch(trial,step.id,data,"research",{labAvailabilitySourceVerified:newspaperLabSourceVerified(trial,step.id,data)});');
 });
 return {rawHash,nativePins,uiSha256:sha(Buffer.from(ui)),headerSha256:sha(Buffer.from(header)),changes};
}
