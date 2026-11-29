#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [file,dir]=process.argv.slice(2);
if(!file||!dir)throw Error('usage: node render.cjs V50.glb captures/');
main(file,dir);
const rp=path.join(dir,'render.json'),report=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const item of report.images){
 const name=item.file.replace(/^V42_/,'V50_');
 fs.renameSync(path.join(dir,item.file),path.join(dir,name));
 item.file=name;
}
report.version='V50';report.renderer='Actual V50 GLB static CPU preview; alpha sorting not native S2';
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(report.images.map(x=>x.file).join(', '));
