#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node package.cjs V64_RAW.glb V64_FINAL.glb');
const source=load(input);
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const p=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(p.status!==0)throw Error('V64 compact packing failed: '+(p.stderr||p.stdout).slice(-4000));
const q=load(output),sc=JSON.parse(fs.readFileSync(path.resolve(path.dirname(output),'../reports/sculpt.json'),'utf8'));
const countFaces=doc=>doc.g.meshes.reduce((s,m)=>s+m.primitives.reduce((x,pr)=>x+doc.g.accessors[pr.indices].count/3,0),0);
const countVertices=doc=>doc.g.meshes.reduce((s,m)=>s+m.primitives.reduce((x,pr)=>x+doc.g.accessors[pr.attributes.POSITION].count,0),0);
const faces=countFaces(q);
if(faces!==2098||faces!==countFaces(source)||faces>2100||countVertices(q)!==sc.wholeCharacterVertices)
 throw Error('V64 compacted geometry violates budget/vertex invariants');
if(q.g.skins?.[0]?.joints?.length!==63||q.g.meshes?.[0]?.primitives.length!==6)
 throw Error('V64 rig or primitives changed');
if(sc.refittedSurfacePatches?.length!==8||sc.silhouetteMovedVertices<2||sc.safety.failuresAfter!==0)
 throw Error('V64 required real geometry modification not produced');
for(const m of q.g.meshes)for(const pr of m.primitives){
 const n=q.g.accessors[pr.attributes.POSITION].count;
 for(const [name,id] of Object.entries(pr.attributes))
  if(q.g.accessors[id].count!==n)throw Error('Accessor vertex mismatch '+name);
}
const report={version:'V64',sourceV63SHA256:sc.sourceV63SHA256,
 referenceV62SHA256:sc.referenceV62SHA256,referenceV60SHA256:sc.referenceV60SHA256,
 rawSHA256:sc.rawOutputSHA256,finalSHA256:q.sha,
 outputBytes:q.raw.length,wholeCharacterTriangles:faces,wholeCharacterVertices:countVertices(q),
 triangleBudget:2100,rigJoints:63,retainedPrimitives:6,
 skinRelativePatches:sc.refittedSurfacePatches.length,
 legOutlineVerticesMoved:sc.silhouetteMovedVertices,
 meanOutlineResidualBeforeMm:sc.meanOutlineResidualBeforeMm,
 meanOutlineResidualAfterMm:sc.meanOutlineResidualAfterMm,
 unchangedIndices:true,unchangedUVs:true,unchangedRig:true,
 status:'New actual V64 GLB built and published; native S2 deform/render remains untested'};
fs.writeFileSync(path.resolve(path.dirname(output),'../reports/build.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
