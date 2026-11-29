#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [file,dir]=process.argv.slice(2);
if(!file||!dir)throw Error('usage: node render.cjs final-V52.glb captures/');
main(file,dir);
const rp=path.join(dir,'render.json');
const report=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const image of report.images){
 const next=image.file.replace(/^V42_/,'V52_');
 fs.renameSync(path.join(dir,image.file),path.join(dir,next));
 image.file=next;
}
report.version='V52';
report.renderer='Actual V52 integrated opaque skin CPU rasterizer; not native S2';
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(report.images.map(i=>i.file).join(', '));
