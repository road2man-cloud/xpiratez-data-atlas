import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const p=readFileSync(new URL('test-forward-main-demon-altar.mjs',import.meta.url));
let code=p.toString('utf8');
function edit(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,b);}
const here=JSON.stringify(import.meta.url);
edit("new URL('test-forward-main-pyramid-spawn.mjs',import.meta.url)","new URL('test-forward-main-pyramid-spawn.mjs',"+here+")");
edit("const here=JSON.stringify(import.meta.url);","const here=JSON.stringify("+here+");");
edit("items:{[id]:1},assumption:true,mapLootEvidence:e","items:{[id]:1},functions:[],funds:0,assumption:true,reason:'Conditional source-bound map recovery: '+id,mapLootEvidence:e");
code=code.replaceAll('forward-main-demon-altar-pending.json','forward-main-demon-altar-receipt-pending.json').replaceAll('forward-main-demon-altar-result.json','forward-main-demon-altar-receipt-result.json').replaceAll('XPZ_A_MAIN_DEMON_ALTAR_V1','XPZ_A_MAIN_DEMON_ALTAR_RECEIPT_V1');
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
