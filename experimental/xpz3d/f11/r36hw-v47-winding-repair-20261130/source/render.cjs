#!/usr/bin/env node
'use strict';
// Render actual V47 GLB with the existing all-geometry CPU rasterizer.
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node render.cjs V47.glb captures/');
main(input,output);
const rp=path.join(output,'render.json'),report=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const entry of report.images){
 const newName=entry.file.replace(/^V42_/,'V47_');
 fs.renameSync(path.join(output,entry.file),path.join(output,newName));
 entry.file=newName;
}
report.version='V47';
report.renderer='actual V47 GLB bind-pose CPU rasterizer, not native S2';
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V47',images:report.images.map(i=>i.file)}));
