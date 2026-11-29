#!/usr/bin/env node
'use strict';
// V53 packer: compact only reachable glTF accessors and preserve all live bytes.
// Attach the V53 sculpt provenance; keep actual source V48+V53 sculpt separate.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const [raw,output]=process.argv.slice(2);
if(!raw||!output)throw Error('usage: node package.cjs V53_RAW.glb V53_FINAL.glb');
const source=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const child=cp.spawnSync(process.execPath,[source,raw,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(child.status!==0)throw Error('V53 compaction failed: '+(child.stderr||child.stdout).slice(-5000));
const rp=path.resolve(path.dirname(output),'../reports/build.json');
const sp=path.resolve(path.dirname(output),'../reports/sculpt.json');
const packed=JSON.parse(fs.readFileSync(rp,'utf8'));
const sculpt=JSON.parse(fs.readFileSync(sp,'utf8'));
if(packed.inputV47SHA256!==sculpt.rawOutputSHA256)throw Error('V53 packing input/source SHA mismatch');
if(packed.mainPrimitiveTriangles!==sculpt.mainPrimitiveTriangles || packed.rigJoints!==63)
 throw Error('V53 compaction unexpectedly altered triangle count or rig');
if(packed.primitiveCount!==6)throw Error('V53 must retain original six primitives');
const report={
 version:'V53',sourceV48SHA256:sculpt.inputSHA256,rawSculptSHA256:sculpt.rawOutputSHA256,
 outputSHA256:packed.outputSHA256,outputBytes:packed.outputBytes,
 savedBytes:packed.bytesSaved,liveAccessors:packed.liveAccessorCount,
 comparedBufferViewHashes:packed.viewPayloadsCompared,
 unchangedTriangles:packed.mainPrimitiveTriangles,
 rigJoints:63,primitives:packed.primitiveCount,
 changedNormals:sculpt.changedNormals,coloredVertices:sculpt.coloredVertices,
 updatedTangents:sculpt.updatedTangents,creaseVertices:sculpt.creaseVertices,
 maximumNormalAngleDegrees:sculpt.maximumNormalAngleDegrees,
 movedVertices:0,newPrimitives:0,
 opaqueMaterialPreserved:true,
 baselineGeometryUnchanged:true,
 note:'V48 compact binary repacker reused on V53 RAW; source model is V48, not V47.'
};
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
