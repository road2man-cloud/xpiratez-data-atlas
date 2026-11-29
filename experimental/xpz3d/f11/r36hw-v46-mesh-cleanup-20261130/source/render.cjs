#!/usr/bin/env node
'use strict';
// Run the existing actual GLB renderer then label outputs with the correct version.
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [glb,out]=process.argv.slice(2);
if(!glb||!out)throw Error('node render.cjs V46.glb captures/');
main(glb,out);
const rp=path.join(out,'render.json'),report=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const image of report.images){
 const newName=image.file.replace(/^V42_/,'V46_');
 fs.renameSync(path.join(out,image.file),path.join(out,newName));
 image.file=newName;
}
report.version='V46';
report.renderer='Actual V46 cleaned GLB CPU rasterizer (not native S2)';
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(report.images.map(x=>x.file).join('\n'));
