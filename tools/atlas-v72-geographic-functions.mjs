// Pin the native RuleRegion/RuleCountry provideBaseFunc schema and verify
// absence in the selected standard and already hash-checked mod rules.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const ARCHIVE='4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb';
const STANDARD={'countries.rul':'fabc6663a081db3c06b76f87eee04e6fc031a3a6316c0ae2e3594a923e1a5ddd','regions.rul':'0f2c119b2834e9cf4652df6945ee74bd99bf7b2af79ec2ebd5d7bf8606e8f77b'};
function noGeoFields(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r!=='object'||Object.keys(r).some(k=>['provideBaseFunc','forbiddenBaseFunc','refNode'].includes(k))))throw Error('geographic-function-fields-unresolved');
}
export function buildGeographicFunctionEvidence({game,repo,yaml,files,data}){
 const archiveSha256=sha(fs.readFileSync(path.join(repo,'tools/headless-simulator/native/oxce-source.tar.gz')));
 if(archiveSha256!==ARCHIVE)throw Error('geographic-engine-source-mismatch');
 let checkedRows=0;
 const inspect=(bytes)=>{
  const d=yaml.load(bytes.toString('utf8'),{json:true})||{};
  for(const k of ['countries','regions'])if(d[k]!==undefined){noGeoFields(d[k]);checkedRows+=d[k].length;}
 };
 for(const [f,expected] of Object.entries(STANDARD)){
  const bytes=fs.readFileSync(path.join(game,'standard/xcom1',f));
  if(sha(bytes)!==expected)throw Error('geographic-standard-source-mismatch:'+f);
  inspect(bytes);
 }
 const modFiles={};
 for(const {file,sha256} of data.meta.source.rules){
  const bytes=fs.readFileSync(path.join(game,'user/mods/Piratez/Ruleset',file));
  if(sha(bytes)!==sha256||files[file]!==sha256)throw Error('geographic-mod-source-mismatch:'+file);
  inspect(bytes);modFiles[file]=sha256;
 }
 return {schema:'ATLAS_GEOGRAPHIC_FUNCTION_ABSENCE_V1',sourceFingerprint:data.meta.source.metadataSha256,
  archiveSha256,standardFiles:STANDARD,modFiles,checkedRows,noProvidedFunctions:true,
  scope:'pinned standard/xcom1 and v.o2 mod rules only; no native campaign certification'};
}
