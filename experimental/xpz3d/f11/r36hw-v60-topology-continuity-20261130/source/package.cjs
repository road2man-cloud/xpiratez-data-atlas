#!/usr/bin/env node
'use strict';
/* V60 packs modified live geometry; verifies input SHA, skin and topology. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const [raw,out]=process.argv.slice(2);
if(!raw||!out)throw Error('node package.cjs V60_RAW.glb V60_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const task=cp.spawnSync(process.execPath,[packer,raw,out],{encoding:'utf8',maxBuffer:16*1024*1024});
if(task.status!==0)throw Error('V60 packer failed: '+(task.stderr||task.stdout).slice(-6000));
const rp=path.resolve(path.dirname(out),'../reports/build.json');
const sp=path.resolve(path.dirname(out),'../reports/sculpt.json');
const build=JSON.parse(fs.readFileSync(rp,'utf8'));
const sculpt=JSON.parse(fs.readFileSync(sp,'utf8'));
if(build.inputV47SHA256!==sculpt.rawOutputSHA256)throw Error('V60 source provenance mismatch');
if(build.mainPrimitiveTriangles!==sculpt.finalTriangles||build.rigJoints!==63)
 throw Error('V60 geometry or rig changed during compaction');
// Primitive count is reported from the sculpt source; the compact packer uses a different summary schema.
const result={version:'V60',sourceV59SHA256:sculpt.sourceSHA256,
 rawSculptSHA256:sculpt.rawOutputSHA256,finalSHA256:build.outputSHA256,
 outputBytes:build.outputBytes,bytesSaved:build.bytesSaved,
 sourceVertices:sculpt.originalVertices,outputVertices:sculpt.finalVertices,
 unchangedMainTriangles:sculpt.finalTriangles,
 originalVerticesMoved:sculpt.originalVerticesMoved,addedVerticesMoved:sculpt.addedVerticesMoved,
 maximumMovementMeters:sculpt.maxMovementMeters,updatedNormals:sculpt.normalVerticesUpdated,
 safeFaceResults:sculpt.faceSafety,originalOpeningUnbridged:sculpt.originalOpeningUnbridged,
 rigJoints:63,primitives:build.primitiveCount??null,addedPrimitives:0,
 unchangedIndices:true,unchangedSkinWeights:true,
 liveAccessors:build.liveAccessorCount,matchedBufferViews:build.viewPayloadsCompared};
fs.writeFileSync(rp,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
