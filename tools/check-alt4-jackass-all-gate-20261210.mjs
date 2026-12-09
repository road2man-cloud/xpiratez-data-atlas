import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=readFileSync('tools/check-alt4-jackass-month-start-20261210.mjs');
assert.equal(sha(src),'7f91e47eccd6df68ca4eaba20c2d49eb3314765057aa9b64d0538716d0944cfa');
let s=src.toString();
function replace(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
replace("if(a.type==='advanceMonth'){for(let m=lastMonth+1;", "if(i===1739){months.push(snap(trial.current(),21,i,false));assert(trial.append({type:'advanceMonth',month:21}).ok);lastMonth=21;} if(a.type==='advanceMonth'){for(let m=lastMonth+1;");
replace("const ids=['STR_CAPTAIN_GOLD','STR_CAPTAIN_JACKDUMB','STR_DUMBASS_CBT_CHAMPION','STR_CAPTAINS_LOG_01'];", "const yaml=(await import('node:module')).createRequire(process.cwd()+'/package.json')('js-yaml');const ev=yaml.load(readFileSync(rawRoot+'/Piratez_Events.rul','utf8'));const resolve=r=>({... (r.refNode?resolve(r.refNode):{}),...r});const rules=ev.eventScripts.map(resolve);const ids=[...new Set(rules.flatMap(r=>Object.keys(r.researchTriggers??{})))].sort();");
replace("console.log('MONTH_RESULT '+JSON.stringify(result));","const gateRows=months.map(m=>({month:m.month,index:m.index,interpolated:m.interpolated,active:ids.map(id=>m.research.includes(id)&&!m.disabled.includes(id)?'1':'0').join('')})); const report={schema:'ALT4_ALL_RESEARCH_GATES_V1',digest,accepted:trial.actionCount(),research:w.researched.size,gateIds:ids,rows:gateRows,scriptCount:rules.length,actualGameCertified:false,admittedForPruning:false};writeFileSync('docs/ALT4_JACKASS_ALL_GATE_20261210.json',JSON.stringify(report)+String.fromCharCode(10),{flag:'wx'});console.log('ALL_GATE_RESULT '+JSON.stringify({gateCount:ids.length,scriptCount:rules.length,months:gateRows.length,accepted:report.accepted,digest}));");
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
