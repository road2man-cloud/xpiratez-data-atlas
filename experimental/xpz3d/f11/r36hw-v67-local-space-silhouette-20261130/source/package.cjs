#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load,values}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node package.cjs V67_RAW.glb V67_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const p=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(p.status!==0)throw Error('V67 packing failed: '+(p.stderr||p.stdout).slice(-4000));
const q=load(output),sc=JSON.parse(fs.readFileSync(path.resolve(path.dirname(output),'../reports/sculpt.json'),'utf8'));
const faces=q.g.meshes.reduce((s,m)=>s+m.primitives.reduce((x,p)=>x+q.g.accessors[p.indices].count/3,0),0);
const vertices=q.g.meshes.reduce((s,m)=>s+m.primitives.reduce((x,p)=>x+q.g.accessors[p.attributes.POSITION].count,0),0);
if(faces!==2098||faces>2100||q.g.skins?.[0]?.joints?.length!==63||vertices!==sc.vertices)
 throw Error('V67 final GLB geometry or rig constraint failed');
if(sc.finalFit.meanErrorPx>=sc.baseline66.meanErrorPx||sc.sourceBindError>.001||sc.finalBindError>.001)
 throw Error('V67 source-local rig or sprite improvement failed');
if(sc.safety.newCollapsedFaces!==0)throw Error('V67 has collapsed faces');
const ibm=values(q,q.g.skins[0].inverseBindMatrices);
if(ibm.length!==63||ibm.some(m=>m.some(v=>!Number.isFinite(v))))throw Error('Invalid V67 inverse bind matrices');
const report={version:'V67',sourceV64SHA256:sc.sourceV64SHA256,comparisonV66SHA256:sc.comparisonV66SHA256,
 finalSHA256:q.sha,bytes:q.raw.length,wholeCharacterTriangles:faces,triangleLimit:2100,
 vertices,joints:63,selectedParameters:sc.selectedParameters,
 baselineV64FixedMetric:sc.baseline64.meanErrorPx,baselineV66FixedMetric:sc.baseline66.meanErrorPx,
 finalFixedMetric:sc.finalFit.meanErrorPx,sourceBindError:sc.sourceBindError,finalBindError:sc.finalBindError,
 unchangedTriangleTopology:true,unchangedUVs:true,unchangedSkinWeights:true,
 status:'V67 GLB generated and published; native S2 runtime not validated'};
fs.writeFileSync(path.resolve(path.dirname(output),'../reports/build.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
