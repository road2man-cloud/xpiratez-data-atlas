#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load,values}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node package.cjs V66_RAW.glb V66_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const p=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(p.status!==0)throw Error('V66 compaction failed: '+(p.stderr||p.stdout).slice(-4000));
const q=load(output),sc=JSON.parse(fs.readFileSync(path.resolve(path.dirname(output),'../reports/sculpt.json'),'utf8'));
const faces=q.g.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+q.g.accessors[p.indices].count/3,0),0);
const vertices=q.g.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+q.g.accessors[p.attributes.POSITION].count,0),0);
if(faces!==2098||vertices!==sc.updatedVertices||q.g.skins?.[0]?.joints?.length!==63||q.g.meshes?.[0]?.primitives?.length!==6)
 throw Error('V66 topology or rig failed final compact verification');
const ibm=values(q,q.g.skins[0].inverseBindMatrices);
if(ibm.length!==63||ibm.some(matrix=>matrix.length!==16||matrix.some(v=>!Number.isFinite(v))))
 throw Error('V66 inverse bind matrices missing after compaction');
if(sc.generatedSilhouette.meanAbsoluteSilhouetteErrorPx>sc.baselineSilhouette.meanAbsoluteSilhouetteErrorPx+1e-6)
 throw Error('V66 failed to improve original sprite silhouette');
const report={version:'V66',inputV65SHA256:sc.sourceV65SHA256,
 spriteSHA256:sc.sourceSpriteSHA256,
 rawSHA256:sc.rawOutputSHA256,finalSHA256:q.sha,bytes:q.raw.length,
 finalTriangles:faces,limit:2100,vertices,joints:63,rebasedIBMs:ibm.length,
 secondaryLimbAnglesDegrees:sc.secondaryLimbAnglesDegrees,
 silhouettePixelErrorBefore:sc.baselineSilhouette.meanAbsoluteSilhouetteErrorPx,
 silhouettePixelErrorAfter:sc.generatedSilhouette.meanAbsoluteSilhouetteErrorPx,
 status:'Published skinned sprite-constrained GLB, not yet validated in S2 runtime'};
fs.writeFileSync(path.resolve(path.dirname(output),'../reports/build.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
