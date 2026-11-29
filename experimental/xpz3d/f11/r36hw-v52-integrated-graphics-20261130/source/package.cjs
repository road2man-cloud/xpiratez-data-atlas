#!/usr/bin/env node
'use strict';
// V52 release packer: reuse the V48 byte-exact algorithm and produce an
// explicitly V52-tagged final report with both sculpt and compaction lineage.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const [raw,out]=process.argv.slice(2);
if(!raw||!out)throw Error('usage: node package.cjs V52_RAW.glb V52_FINAL.glb');
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const done=cp.spawnSync(process.execPath,[packer,raw,out],{encoding:'utf8',maxBuffer:16*1024*1024});
if(done.status!==0)throw Error('V52 live-GLB packing failed: '+(done.stderr||done.stdout).slice(-6000));
const reportPath=path.resolve(path.dirname(out),'../reports/build.json');
const sculptPath=path.resolve(path.dirname(out),'../reports/sculpt.json');
const packed=JSON.parse(fs.readFileSync(reportPath,'utf8'));
const sculpt=JSON.parse(fs.readFileSync(sculptPath,'utf8'));
if(packed.inputV47SHA256!==sculpt.rawOutputSHA256)
 throw Error('V52 report lineage mismatch: compacted source differs from V52 sculpt');
if(packed.mainPrimitiveTriangles!==sculpt.outputTriangles||packed.rigJoints!==63)
 throw Error('V52 semantic shape or rig changed during packing');
const release={
 version:'V52',sourceV48SHA256:sculpt.sourceSHA256,
 sculptRawSHA256:sculpt.rawOutputSHA256,
 finalSHA256:packed.outputSHA256,
 outputBytes:packed.outputBytes,bytesSavedByCompaction:packed.bytesSaved,
 sculptModifiedVertices:sculpt.movedVertices,
 sculptStrength:sculpt.selectedStrength,
 triangleCount:packed.mainPrimitiveTriangles,
 jointCount:63,
 alphaBlendingRequired:false,
 addedPrimitives:0,
 liveAccessors:packed.liveAccessorCount,
 matchingBufferViewHashes:packed.viewPayloadsCompared,
 note:'V48 binary packing algorithm, but actual shape source is V52 RAW, not V47.'
};
fs.writeFileSync(reportPath,JSON.stringify(release,null,2)+'\n');
console.log(JSON.stringify(release,null,2));
