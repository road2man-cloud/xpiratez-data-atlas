// followup-72: narrow original duel fixed-map support, on disposable combined archive.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const rawPins={'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b'};
export function verifyDuelRaw(){
 const root=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
 const raw=Object.fromEntries(Object.entries(rawPins).map(([f,h])=>{const b=fs.readFileSync(path.join(root,f));assert.equal(sha(b),h,f);return [f,b.toString('utf8').replace(/\r\n/g,'\n')];}));
 function block(f,tag,id){const t=raw[f],k='\n  - '+tag+': '+id+'\n',i=t.indexOf(k);assert(i>=0,id);return t.slice(i+1).split(/\n  - (?:type|name|id): |\n\S/)[0].trimEnd();}
 const mission=block('Piratez_Factions.rul','type','gdxDuelMission'),terrain=block('Piratez_Planet.rul','name','GDX_DUEL'),map=block('Piratez_Mapscripts.rul','type','GDX_DUEL');
 assert.match(mission,/missionWeights:\s*0:\s*STR_LOC_GDX_DUEL: 100\s*regionWeights:/);
 assert.match(mission,/researchTriggers:\s*STR_GDX_010: true\s*STR_LOC_GDX_DUEL_DONE: false/);
 assert.match(mission,/executionOdds: 70\s*maxRuns: 3\s*avoidRepeats: 3\s*varName: VAR_GDX_DUEL/);
 assert(!/firstMonth:|lastMonth:|itemTriggers:|minDifficulty:|maxDifficulty:/.test(mission));
 assert.match(terrain,/script: GDX_DUEL\s*mapBlocks:\s*- name: DUEL_00\s*width: 40\s*length: 40/);
 for(const [id,n] of Object.entries({STR_GDXCAR_ITEM:1,STR_LINGERIE:2,STR_GRAVBALL_OUTFIT:1})){const m=terrain.match(new RegExp('^ {10}'+id+':\\n((?: {12}- \\[[^\\n]+\\]\\n?)+)','m'));assert(m,id);assert.equal((m[1].match(/- \[/g)||[]).length,n);}
 assert.match(map,/commands:\s*- type: addBlock\s*groups: 0\s*size: 4$/);
 return {rawPins,mission,terrain,map};
}
export function applyDuelProposal(root){
 assert(path.basename(root).startsWith('xpz-b-a-residence-'));
 const raw=verifyDuelRaw(),p='public/soldiers/modern/specimen-supply.js',file=path.join(root,p),b=fs.readFileSync(file);
 assert.equal(blob(b),'e79c8eba35290573b13812a8b65a33bce79e5b9b');
 let t=b.toString('utf8');const edit=(a,z)=>{assert.equal(t.split(a).length,2,a);t=t.replace(a,z);};
 const code=[
 'const duelFixedCounts=Object.freeze({STR_GDXCAR_ITEM:1,STR_LINGERIE:2,STR_GRAVBALL_OUTFIT:1});',
 'const duelFixedReceipt=e=>Object.hasOwn(duelFixedCounts,e?.item)&&',
 ' (e.placement??"fixedOnBlock")==="fixedOnBlock"&&e.terrain==="GDX_DUEL"&&e.block==="DUEL_00"&&',
 ' e.deployment==="STR_LOC_GDX_DUEL"&&e.mission==="STR_LOC_GDX_DUEL"&&e.script==="gdxDuelMission";',
 'function verifiedDuelFixedPath(data,source,path,evidence){',
 ' const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),selector=source.selectors?.[0];',
 ' const hashes='+JSON.stringify(rawPins)+';',
 ' return duelFixedReceipt(evidence)&&data.meta?.mod?.version==="v.o2"&&',
 ' data.meta?.source?.metadataSha256==="a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e"&&',
 ' Object.entries(hashes).every(([file,sha256])=>data.meta.source.rules?.some(r=>r.file===file&&r.sha256===sha256))&&',
 ' source.placement==="fixedOnBlock"&&source.count===duelFixedCounts[evidence.item]&&source.mapScript==="GDX_DUEL"&&',
 ' source.blockWidth===40&&source.blockLength===40&&source.blockSelection==="soleCandidateForAddBlock"&&',
 ' source.selectors?.length===1&&selector?.step===1&&selector.type==="addBlock"&&selector.groups===0&&',
 ' selector.size===4&&selector.executions===1&&selector.candidateCount===1&&selector.soleCandidate===true&&',
 ' source.missionPathsTruncated===false&&source.missionPaths?.length===1&&',
 ' path.executionOdds===70&&path.firstMonth===0&&path.lastMonth===null&&',
 ' exact(path.monthWeights,[{month:0,weight:100}])&&exact(path.researchPositive,["STR_GDX_010"])&&',
 ' exact(path.researchNegative,["STR_LOC_GDX_DUEL_DONE"])&&exact(path.itemPositive,[])&&exact(path.itemNegative,[]);',
 '}',''
 ].join('\n');
 edit('export function mapSpecimenClaimKey(e){',code+'export function mapSpecimenClaimKey(e){\n if(duelFixedReceipt(e))return "gdxDuel:fixed:"+e.item;');
 edit('return gdxResidenceMapKey(e)||((prisonDatabaseReceipt(e)||','return gdxResidenceMapKey(e)||(duelFixedReceipt(e)?mapSpecimenClaimKey(e):null)||((prisonDatabaseReceipt(e)||');
 edit('const month=(residence||provenPrison)?','const provenDuel=verifiedDuelFixedPath(data,source,path,evidence);\n   const month=(residence||provenPrison||provenDuel)?');
 // Do not extrapolate other legacy map sources. The bounded key intentionally
 // represents a single conditional recovery of each item, not all three possible runs.
 const out=Buffer.from(t);fs.writeFileSync(file,out);
 return {path:p,beforeBlob:blob(b),afterBlob:blob(out),afterSha256:sha(out),raw,scope:'single conditional fixed-map recovery per item per campaign; does not certify mission generation, maxRuns accounting, avoidRepeats, or multiple failed missions'};
}
