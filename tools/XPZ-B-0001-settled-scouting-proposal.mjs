// followup-91: scoped settled scouting event, with original rules and native hash pins.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function applySettledScoutingProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const pin={'Piratez.rul':'ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6','Piratez_Events.rul':'00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6'};
 const raw=Object.fromEntries(Object.entries(pin).map(([f,h])=>{const b=fs.readFileSync(path.join(rawRoot,f));assert.equal(sha(b),h);return [f,b.toString('utf8').replace(/\r\n/g,'\n')]}));
 const block=(t,tag,id)=>{const m=t.match(new RegExp('^  - '+tag+': '+id+'(?: +#.*)?$','m'));assert(m,id);return t.slice(m.index).split(/\n  - (?:type|name|id): |\n\S/)[0];};
 const e=block(raw['Piratez_Events.rul'],'name','STR_CAPTAIN_YESGREEN_NORED_AMONG_US'),r=block(raw['Piratez.rul'],'name','STR_JACKSTOWN_SCOUTING');
 assert.match(e,/researchList: \[STR_JACKSTOWN_SCOUTING\]/);assert.match(r,/getOneFree:\s+- CIV_ARMOR_LOKNAR_1(?:\n|$)/);assert(!/getOneFreeProtected|sequentialGetOneFree/.test(r));
 const nativeRoot=process.env.XPZ_NATIVE_SRC||'D:/daphne_auto/XPZ_O2_R36_OXCE871_20261022/src';
 const native=fs.readFileSync(path.join(nativeRoot,'Geoscape/GeoscapeEventState.cpp'));assert.equal(sha(native),'403a2eaf47c3404847b56e69e01b28da746bd6e2e2cde71b6bda86b9db4c7b90');
 assert.match(native.toString(),/!save->isResearched\(rRule, false\) \|\| save->hasUndiscoveredGetOneFree\(rRule, true\)/);
 const p=path.join(root,'public/soldiers/modern/item-only-event.js'),before=fs.readFileSync(p),t=before.toString().replace(/\r\n/g,'\n');
 const repl=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
 let out=repl(t,"['STR_GDX_EVENT_MONSTER_IN_MY_BED','STR_GDX_070']","['STR_GDX_EVENT_MONSTER_IN_MY_BED','STR_GDX_070'],\n  ['STR_CAPTAIN_YESGREEN_NORED_AMONG_US','STR_JACKSTOWN_SCOUTING']");
 out=repl(out,'Array.isArray(rule.getOneFree)&&!rule.getOneFree.length&&','Array.isArray(rule.getOneFree)&&(!rule.getOneFree.length||topic==="STR_JACKSTOWN_SCOUTING"&&rule.getOneFree.length===1&&rule.getOneFree[0]==="CIV_ARMOR_LOKNAR_1")&&');
 out=repl(out,'{topic,source:entry.source}','{topic,source:entry.source,settledBonus:topic==="STR_JACKSTOWN_SCOUTING"?"CIV_ARMOR_LOKNAR_1":null}');
 out=out.replaceAll('{...script,settledResearch:topic}','{...script,settledResearch:topic,...(entry.settledBonus?{settledBonus:entry.settledBonus}:{})}');
 out=repl(out,'world.generatedEvents!=null&&Number.isSafeInteger(n)','(!script?.settledBonus||world.researched?.has(script.settledBonus)&&!world.disabled?.has(script.settledBonus))&&\n  world.generatedEvents!=null&&Number.isSafeInteger(n)');
 assert.notEqual(out,t);fs.writeFileSync(p,out);return {beforeSha256:sha(before),afterSha256:sha(Buffer.from(out)),rawPins:pin,scope:'Only settled scouting plus its single active free bonus; no research or item injection.'};
}
