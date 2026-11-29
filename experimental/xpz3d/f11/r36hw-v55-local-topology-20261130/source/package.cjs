#!/usr/bin/env node
'use strict';
/* V55 release: pack the locally tessellated V48 descendant and report actual
 * changes. No legacy claim of unchanged geometry is carried into V55 report. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const [raw,out]=process.argv.slice(2);
if(!raw||!out)throw Error('usage: node package.cjs V55_RAW.glb V55_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const res=cp.spawnSync(process.execPath,[packer,raw,out],{encoding:'utf8',maxBuffer:16*1024*1024});
if(res.status!==0)throw Error('V55 packing failure: '+(res.stderr||res.stdout).slice(-6000));
const reportFile=path.resolve(path.dirname(out),'../reports/build.json');
const sculptFile=path.resolve(path.dirname(out),'../reports/sculpt.json');
const packed=JSON.parse(fs.readFileSync(reportFile,'utf8'));
const sculpt=JSON.parse(fs.readFileSync(sculptFile,'utf8'));
if(packed.inputV47SHA256!==sculpt.rawOutputSHA256)throw Error('V55 input SHA lineage mismatch');
if(packed.mainPrimitiveTriangles!==sculpt.outputTriangles || packed.rigJoints!==63)
 throw Error('V55 geometry or rig changed during packing');
if(packed.primitiveCount!==sculpt.originalPrimitiveCount)throw Error('V55 introduced unexpected primitive');
const result={
 version:'V55',sourceV48SHA256:sculpt.sourceSHA256,rawSculptSHA256:sculpt.rawOutputSHA256,
 outputSHA256:packed.outputSHA256,outputBytes:packed.outputBytes,
 packedByteReduction:packed.bytesSaved,
 oldVertices:sculpt.originalVertices,newVertices:sculpt.outputVertices,
 addedVertices:sculpt.addedVertices,oldTriangles:sculpt.originalTriangles,
 newTriangles:sculpt.outputTriangles,addedTriangles:sculpt.addedTriangles,
 selectedBroadFaces:sculpt.selectedBroadFaces,
 maxGeometricDisplacementMeters:sculpt.maxGeometricDisplacementMeters,
 preservedOriginalVertexPositions:sculpt.baseOriginalVerticesUnmoved,
 conformedEdges:sculpt.sharedEdgesSplit,
 rigJoints:63,primitives:packed.primitiveCount,
 newPrimitives:0,geometryChanged:true,opaqueMaterialPreserved:true,
 donorOpeningBridged:false,liveAccessors:packed.liveAccessorCount,
 matchedBufferViews:packed.viewPayloadsCompared,
 note:'V48 packer only preserves the constructed V55 payload, not the source V48 geometry; local tessellation intentionally changes geometry.'
};
fs.writeFileSync(reportFile,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
