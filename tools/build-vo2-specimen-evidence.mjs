import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildSpecimenTargetInventory,extractTacticalEvidence} from './vo2-specimen-evidence-core.mjs';
const opt=(key,fallback)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)||fallback;
const manifestPath=opt('manifest','public/ruleset/manifest.json'),manifestBytes=fs.readFileSync(manifestPath);
const manifest=JSON.parse(manifestBytes),manifestHash=createHash('sha256').update(manifestBytes).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,x)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(x)+'\n');};
const target=buildSpecimenTargetInventory({manifest,manifestHash,items:read(opt('items','public/data/items-v2-index.json')),
 research:read(opt('research','public/data/research-v2-index.json')),gaps:read(opt('gaps','public/research-v2/forward/research-gaps-v16.json'))});
const source=opt('source',null);
let evidence=null;
if(source){
 const {validateManifest,checkInstalledFiles}=await import('./check-v2-source-manifest.mjs');
 const {default:yaml}=await import('js-yaml');
 const errors=[...validateManifest(manifest),...checkInstalledFiles(manifest,source)];
 if(errors.length)throw Error('Source preflight: '+errors.join(' | '));
 const docs=p=>{const out=[];yaml.loadAll(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''),d=>{if(d)out.push(d)},{json:true});return out;};
 if(docs(path.join(source,'metadata.yml'))[0]?.version!=='v.o2')throw Error('Incorrect metadata version');
 const records=manifest.files.filter(x=>x.path.startsWith('Ruleset/')).sort((a,b)=>a.path.localeCompare(b.path,'en'))
  .map(x=>({file:path.basename(x.path),docs:docs(path.join(source,x.path))}));
 const koDoc=docs(path.join(source,'Language/ko.yml'))[0]||{};
 evidence=extractTacticalEvidence({records,ko:koDoc.ko||koDoc,targetInventory:target});
 if(!evidence.summary.ruleCounts.units||!evidence.summary.ruleCounts.alienDeployments)throw Error('No tactical units/deployments extracted');
 write(opt('evidence-out','build/research-forward/tactical-specimen-evidence-v18.json'),evidence);
 console.log('TACTICAL_SPECIMEN_EVIDENCE_SUMMARY '+JSON.stringify(evidence.summary));
}
write(opt('out','public/research-v2/forward/specimen-target-inventory-v18.json'),target);
console.log('SPECIMEN_TARGET_INVENTORY_SUMMARY '+JSON.stringify(target.summary));
if(!source)console.log('RAW_TACTICAL_SOURCE_NOT_PROVIDED: candidate evidence not generated');
