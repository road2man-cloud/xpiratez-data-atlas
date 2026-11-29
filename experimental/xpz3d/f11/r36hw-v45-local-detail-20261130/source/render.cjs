#!/usr/bin/env node
'use strict';
// Render the ACTUAL V45 GLB in bind pose; S2 game engine rendering is not claimed.
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [source,dest]=process.argv.slice(2);
if(!source||!dest)throw Error('node render.cjs V45.glb capture-directory');
main(source,dest);
const reportFile=path.join(dest,'render.json');
const report=JSON.parse(fs.readFileSync(reportFile,'utf8'));
for(const item of report.images){
 const before=path.join(dest,item.file),afterName=item.file.replace(/^V42_/,'V45_');
 const after=path.join(dest,afterName);fs.renameSync(before,after);item.file=afterName;
}
report.version='V45';
report.renderer='V45 true GLB geometry, static bind pose, inherited V42 CPU rasterizer';
report.limitations.push('This is not a S2 renderer. Visual appearance may differ from native.');
fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log('V45 captures:',report.images.map(x=>x.file).join(', '));
