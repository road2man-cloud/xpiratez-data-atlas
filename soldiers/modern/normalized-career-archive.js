// Stream the existing V2 career archive without allocating one giant JSON string.
// The row identities, ordered actions and published schema are unchanged.
// A streaming consumer may skip already processed row values or stop at a section boundary.
// The full reader below still parses and validates every record by default.
export async function* iterateCareerArchive(chunks,{maxValueChars=16*1024*1024,includeRow=()=>true}={}){
 const maps=new Set(["rows","attempts","carryover"]);
 const it=chunks[Symbol.asyncIterator]?.()||chunks[Symbol.iterator]();
 let buffer="",at=0,ended=false;
 async function fill(){
  while(at>=buffer.length&&!ended){
   const n=await it.next();ended=!!n.done;buffer=ended?"":n.value;at=0;
   if(typeof buffer!=="string")throw Error("Career archive requires decoded UTF-8 chunks");
  }
  return !ended;
 }
 async function space(){
  while(await fill()){
   while(at<buffer.length&&/\s/.test(buffer[at]))at++;
   if(at<buffer.length)return buffer[at];
  }
  return "";
 }
 async function expect(c){if(await space()!==c)throw Error("Career archive: expected "+c);at++;}
 async function value(parse=true){
  const first=await space();if(!first)throw Error("Truncated career archive");
  const composite=first==="{"||first==="[",quoted=first==='"';
  let depth=0,inString=false,escaped=false,started=false,length=0,parts=[];
  while(await fill()){
   const from=at;let done=false;
   while(at<buffer.length){
    const c=buffer[at];
    if(started&&!composite&&!quoted&&/[\s,}\]]/.test(c)){done=true;break;}
    at++;started=true;
    if(inString){
     if(escaped)escaped=false;
     else if(c==="\\")escaped=true;
     else if(c==='"'){inString=false;if(quoted){done=true;break;}}
    }else if(c==='"')inString=true;
    else if(c==="{"||c==="[")depth++;
    else if(c==="}"||c==="]"){depth--;if(composite&&depth===0){done=true;break;}}
   }
   if(parse)parts.push(buffer.slice(from,at));length+=at-from;
   if(length>maxValueChars)throw Error("Career archive value too large");
   if(done)return parse?JSON.parse(parts.join("")):undefined;
  }
  if(!composite&&!quoted&&length)return parse?JSON.parse(parts.join("")):undefined;
  throw Error("Truncated career archive value");
 }
 async function key(seen){
  if(await space()!=='"')throw Error("Career archive key must be a string");
  const id=await value();
  if(seen.has(id))throw Error("Duplicate career archive key: "+id);
  seen.add(id);await expect(":");return id;
 }
 async function* keys(){
  await expect("{");
  if(await space()==="}"){at++;return;}
  const seen=new Set();
  while(true){
   yield await key(seen);
   if(await space()==="}"){at++;return;}
   await expect(",");
  }
 }
 try{
  for await(const section of keys()){
   if(!maps.has(section)){yield {kind:"field",key:section,value:await value()};continue;}
   yield {kind:"section",section};
   let ordinal=0;
   for await(const id of keys()){
    const selected=includeRow(section,id,ordinal)!==false;
    const record=await value(selected);
    yield {kind:"row",section,id,ordinal:ordinal++,selected,value:record};
   }
   yield {kind:"sectionEnd",section,count:ordinal};
  }
  if(await space())throw Error("Trailing career archive content");
 }finally{await it.return?.();}
}

export async function readCareerArchive(chunks,{sections:keep=["rows","attempts","carryover"],project=(_section,_key,value)=>value,counts=null,maxValueChars=16*1024*1024}={}){
 const selected=new Set(keep),pack=Object.create(null);
 for await(const entry of iterateCareerArchive(chunks,{maxValueChars})){
  if(entry.kind==="field")pack[entry.key]=entry.value;
  else if(entry.kind==="section"&&selected.has(entry.section))pack[entry.section]=Object.create(null);
  else if(entry.kind==="row"&&selected.has(entry.section))pack[entry.section][entry.id]=project(entry.section,entry.id,entry.value);
  else if(entry.kind==="sectionEnd"&&counts)counts[entry.section]=entry.count;
 }
 return pack;
}

export function* encodeCareerArchive(pack){
 const maps=new Set(["rows","attempts","carryover"]);
 yield "{";
 let first=true;
 for(const [key,value] of Object.entries(pack)){
  if(value===undefined)continue;
  if(!first)yield ",";first=false;
  yield JSON.stringify(key)+":";
  if(!maps.has(key)){yield JSON.stringify(value);continue;}
  yield "{";
  let rowFirst=true,batch="";
  for(const [id,row] of Object.entries(value||{})){
   const text=JSON.stringify(row);if(text===undefined)continue;
   batch+=(rowFirst?"":",")+JSON.stringify(id)+":"+text;rowFirst=false;
   if(batch.length>=262144){yield batch;batch="";}
  }
  if(batch)yield batch;
  yield "}";
 }
 yield "}";
}

export async function* decodeCareerBytes(chunks){
 const decoder=new TextDecoder("utf-8",{fatal:true});
 for await(const chunk of chunks){const text=decoder.decode(chunk,{stream:true});if(text)yield text;}
 const tail=decoder.decode();if(tail)yield tail;
}
