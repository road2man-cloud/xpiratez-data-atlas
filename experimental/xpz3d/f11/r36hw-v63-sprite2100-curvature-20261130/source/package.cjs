#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node package.cjs raw.glb final.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const p=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(p.status!==0)throw Error('V63 compaction failed: '+(p.stderr||p.stdout).slice(-3000));
const q=load(output),sc=JSON.parse(fs.readFileSync(path.resolve(path.dirname(output),'../reports/sculpt.json'),'utf8'));
const faces=q.g.meshes.flatMap(m=>m.primitives).reduce((t,p)=>t+q.g.accessors[p.indices].count/3,0);
if(faces!==sc.wholeCharacterTriangles||faces>2100||q.g.skins[0].joints.length!==63)throw Error('Packed V63 GLB violates budget or rig invariants');
if(q.g.meshes.reduce((n,m)=>n+m.primitives.length,0)!==6)throw Error('Lost F11 mesh components');
if(sc.legRefinementCenters.length<10 || sc.newTriangles!==sc.legRefinementCenters.length*2)
 throw Error('V63 curvature geometry missing');
if(!sc.bilateralSurfacePairs || sc.bilateralSurfacePairs.length!==4)
 throw Error('V63 bilateral parity adjustment missing');
for(const m of q.g.meshes)for(const p of m.primitives){
 const count=q.g.accessors[p.attributes.POSITION].count;
 for(const [name,id] of Object.entries(p.attributes)){
  if(q.g.accessors[id].count!==count)throw Error('Inconsistent '+name+' in packed GLB');
 }
}
const report={version:'V63',inputV62SHA256:sc.sourceV62SHA256,referenceV60SHA256:sc.referenceV60SHA256,
 rawSHA256:sc.rawOutputSHA256,finalSHA256:q.sha,bytes:q.raw.length,
 wholeCharacterTriangles:faces,triangleBudget:2100,rigJoints:63,
 retainedPrimitiveCount:q.g.meshes.reduce((n,m)=>n+m.primitives.length,0),
 addedLegCurvatureTriangles:sc.newTriangles,enhancedLegSites:sc.legRefinementCenters.length,
 bilateralSurfacePairs:sc.bilateralSurfacePairs,
 status:'Generated GLB and polygon/skin structural constraints verified; S2 engine unverified'};
fs.writeFileSync(path.resolve(path.dirname(output),'../reports/build.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
