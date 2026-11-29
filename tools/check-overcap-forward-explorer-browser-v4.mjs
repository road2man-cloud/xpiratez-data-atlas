// Zero external dependencies: native Chromium DevTools protocol.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import {spawn} from "node:child_process";
const root=path.resolve("public"),profile=fs.mkdtempSync(path.join(os.tmpdir(),"atlas-forward-v427-"));
const exe=process.env.ATLAS_BROWSER||["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe","C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/chromium","/usr/bin/google-chrome"].find(p=>fs.existsSync(p));
assert(exe,"No Chromium browser");
const server=http.createServer((req,res)=>{try{
 const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
 assert(p.startsWith(root+path.sep)&&fs.statSync(p).isFile());
 res.writeHead(200,{"Content-Type":{".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".css":"text/css; charset=utf-8"}[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(res);
 }catch{res.writeHead(404).end();}});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const base="http://127.0.0.1:"+server.address().port,delay=ms=>new Promise(ok=>setTimeout(ok,ms));
let browser,ws;
try{
 browser=spawn(exe,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--no-default-browser-check","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore",windowsHide:true});
 let port;
 for(let i=0;i<60;i++){try{port=fs.readFileSync(path.join(profile,"DevToolsActivePort"),"utf8").split(/\r?\n/)[0];if(port)break;}catch{}await delay(200);}
 assert(port,"CDP port did not appear");
 const targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json(),target=targets.find(t=>t.type==="page");assert(target);
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",no,{once:true});});
 let id=0;const pending=new Map(),errors=[];
 ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text);if(m.id&&pending.has(m.id)){const x=pending.get(m.id);pending.delete(m.id);clearTimeout(x.timer);m.error?x.no(Error(JSON.stringify(m.error))):x.ok(m.result);}});
 const call=(method,params={})=>new Promise((ok,no)=>{const key=++id,timer=setTimeout(()=>{pending.delete(key);no(Error("CDP timeout "+method));},8000);pending.set(key,{ok,no,timer});ws.send(JSON.stringify({id:key,method,params}));});
 const ev=async expression=>{const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await call("Runtime.enable");await call("Page.enable");await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await call("Page.navigate",{url:base+"/soldiers/modern/forward-training.html"});
 let ready=false;for(let i=0;i<40;i++){if(await ev('document.getElementById("explorer")?.hidden===false')){ready=true;break;}await delay(200);}assert(ready,"Explorer did not initialize");
 assert((await ev('document.getElementById("bestMetrics").innerText')).includes("889"));
 assert((await ev('document.getElementById("replay").innerText')).includes("조건부 시간축 재현 일치"));
 await ev('document.getElementById("budget").value=0;document.getElementById("budget").dispatchEvent(new Event("input"));');
 assert((await ev('document.getElementById("bestMetrics").innerText')).includes("711"));
 assert((await ev('document.getElementById("replay").innerText')).includes("재현 기록 없음"));
 await ev('document.getElementById("reset").click();document.getElementById("body").value="STR_SOLDIER_PEASANT";document.getElementById("body").dispatchEvent(new Event("change"));');
 assert((await ev('document.getElementById("bestMetrics").innerText')).includes("551"));
 assert((await ev('document.getElementById("stats").innerText')).includes("70"));
 assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth+1'),true,"Mobile horizontal overflow");
 assert.deepEqual(errors,[]);
 console.log("PASS native Chromium mobile explorer: budget, reset, body selection, replay gate and layout");
}finally{
 ws?.close();browser?.kill();server.close();await delay(500);
 try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2,retryDelay:200});}catch{}
}
