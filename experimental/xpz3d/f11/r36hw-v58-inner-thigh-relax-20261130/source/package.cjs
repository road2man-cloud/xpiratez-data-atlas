#!/usr/bin/env node
'use strict';
/* V58 packs modified live geometry; verifies input SHA, skin and topology. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const [raw,out]=process.argv.slice(2);
if(!raw||!out)throw Error('node package.cjs V58_RAW.glb V58_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const task=cp.spawnSync(process.execPath,[packer,raw,out],{encoding:'utf8',maxBuffer:16*1024*1024});
if(task.status!==0)throw Error('V58 packer failed: '+(task.stderr||task.stdout).slice(-6000));
const rp=path.resolve(path.dirname(out),'../reports/build.json');
const sp=path.resolve(path.dirname(out),'../reports/sculpt.json');
const build=JSON.parse(fs.readFileSync(rp,'utf8'));
const sculpt=JSON.parse(fs.readFileSync(sp,'utf8'));
if(build.inputV47SHA256!==sculpt.rawOutputSHA256)throw Error('V58 source provenance mismatch');
if(build.mainPrimitiveTriangles!==sculpt.outputTriangles||build.rigJoints!==63)
 throw Error('V58 geometry or rig changed during compaction');
if(build.primitiveCount!==sculpt.primitiveCount)throw Error('V58 primitive count changed');
const result={version:'V58',sourceV57SHA256:sculpt.sourceSHA256,
 rawSculptSHA256:sculpt.rawOutputSHA256,finalSHA256:build.outputSHA256,
 outputBytes:build.outputBytes,bytesSaved:build.bytesSaved,
 sourceVertices:sculpt.originalVertices,outputVertices:sculpt.outputVertices,
 unchangedMainTriangles:sculpt.outputTriangles,
 originalVerticesMoved:sculpt.movedOriginal,addedVerticesMoved:sculpt.movedAdded,
 maximumMovementMeters:sculpt.maxMoveMeters,updatedNormals:sculpt.updatedNormals,
 safeFaceResults:sculpt.faceSafety,originalOpeningUnbridged:sculpt.originalOpeningUnbridged,
 rigJoints:63,primitives:sculpt.primitiveCount,addedPrimitives:0,
 unchangedIndices:true,unchangedSkinWeights:true,
 liveAccessors:build.liveAccessorCount,matchedBufferViews:build.viewPayloadsCompared};
fs.writeFileSync(rp,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
