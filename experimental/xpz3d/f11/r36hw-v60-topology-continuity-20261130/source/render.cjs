#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [file,dir]=process.argv.slice(2);
if(!file||!dir)throw Error('usage: node render.cjs V60.glb captures/');
main(file,dir);
const reportPath=path.join(dir,'render.json');
const report=JSON.parse(fs.readFileSync(reportPath,'utf8'));
for(const image of report.images){
 const newName=image.file.replace(/^V42_/,'V60_');
 fs.renameSync(path.join(dir,image.file),path.join(dir,newName));
 image.file=newName;
}
report.version='V60';
report.renderer='Actual V60 GLB shaded, static bind-pose CPU rasterizer; not native S2';
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({images:report.images.map(x=>x.file),version:'V60'}));
