import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const rawRoot=process.env.XPZ_RULESET_ROOT||'C:/Dioxine_XPiratez_o2.1/Dioxine_XPiratez/user/mods/Piratez/Ruleset';
const read=(f,h)=>{const b=readFileSync(rawRoot+'/'+f);assert.equal(sha(b),h);return b.toString('utf8').split(/\r?\n/);};
const r=read('Piratez.rul','ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6');
const e=read('Piratez_Events.rul','00ab639389dbb3dbed360575882e958f57e08e0e1393fa69ba9626010ccb53a6');
const b=readFileSync('forward-main-six-goals-a40-supply-v6-result.json');assert.equal(sha(b),'3345d56f9c337a053e37692c316f1481274a9660b03e21d93e6ec7012a13196c');
const j=JSON.parse(b);assert(j.independentReplay);const steps=j.freshProof.a40SupplyV6.route.steps;
const block=(lines,head)=>{const i=lines.indexOf(head);assert(i>=0,head);let end=i+1;while(end<lines.length&&!/^  - |^[A-Za-z]/.test(lines[end]))end++;return {line:i+1,lines:lines.slice(i,end)};};
const num=(x,k)=>{const m=x.lines.find(l=>l.startsWith('    '+k+': '));return m?Number(m.split(': ')[1].split(' #')[0]):null;};
const start=block(r,'startingBase:');assert(start.lines.includes('    STR_TINY_DRILL: 1')&&start.lines.includes('    STR_MENACING_HULL: 1'));
const country=block(e,'  - type: STR_START_COUNTRY_NIGERIA_EVENT');assert(country.lines.includes('       STR_NIGERIA: true'));
let month=0;const facilities=[],manufacture=[],unmapped=[],events=[];
for(const [i,s] of steps.entries()){
 if(s.type==='advanceMonth')month=s.month;
 if(s.facilityEvidence){const id=s.facilityEvidence.facility,x=block(r,'  - type: '+id);facilities.push({i,month,id,workshops:num(x,'workshops'),buildCost:num(x,'buildCost'),buildTime:num(x,'buildTime'),monthlyCost:num(x,'monthlyCost'),sourceLine:x.line,logicalOnly:true});}
 if(s.type==='manufacture'){const id=s.recipe;const matches=r.filter(l=>l==='  - name: '+id);if(matches.length!==1){unmapped.push({i,month,id,reason:'missing or ambiguous original rule'});continue;}const x=block(r,'  - name: '+id),time=num(x,'time'),space=num(x,'space');manufacture.push({i,month,id,count:s.count??1,time,space,sourceLine:x.line});}
 if(s.type==='eventResearch'||s.type==='eventItem')events.push({i,month,event:s.event,script:s.script});
}
const drill=manufacture.find(x=>x.id==='STR_USE_DRILL_GOLD');assert.equal(drill.space,70);
const ws=facilities.find(x=>x.id==='STR_WORKSHOP'),printer=facilities.find(x=>x.id==='STR_INDUSTRIAL_PRINTER');assert.equal(ws.workshops,30);assert.equal(printer.workshops,100);assert(printer.i<drill.i);
const sameBaseCapacity=ws.workshops+printer.workshops;
const report={schema:'XPZ_ALT4_A_ADMISSION_V1',sourceResultSha256:sha(b),summary:j.summary,startingBase:{sourceLine:start.line,drill:1,hull:1,engineers:10,scientists:3,nigeriaTrigger:country,stockSupported:true,actualScenarioConfirmed:false},capacity:{drill,workshop:ws,printer,sameBaseCapacity,remainingAfterReservedSpace:sameBaseCapacity-drill.space,printerAloneRemaining:printer.workshops-drill.space,conditionalCapacityFeasible:true,actualConstructionConfirmed:false},facilityLedger:facilities,manufactureLedger:manufacture,unmappedManufacture:unmapped,manufactureKnownHours:manufacture.reduce((n,x)=>n+(Number.isFinite(x.time)?x.time*x.count:0),0),eventLedger:events,blockers:['actual Nigeria starting base and difficulty save evidence','facility placement, build materials, construction and cash ledger','engineer scheduling and event delays','actual executable replay','production admission'],admitted:false,actualGameCertified:false};
writeFileSync('alt4-a-admission-v1-result.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({facilities:facilities.length,manufacture:manufacture.length,unmapped:unmapped.length,events:events.length,capacity:report.capacity,knownHours:report.manufactureKnownHours,admitted:false}));
