#pragma once
// Native PCH required. Use only in an isolated, stable preview process.
#include "XPZV78S2ModelBridge.h"
#include "XPZV78HeadRemapPlan.h"
#include <wincrypt.h>
#pragma comment(lib,"advapi32.lib")
namespace XPZV78 {
struct HeadRemapPins {
 const char* originalHead;const char* remappedHead;const char* body;const char* bind;
};
// Caller must use trusted pins generated from the fixed hosted handoff,
// and own stable read-only streams. Do not derive expected hashes from
// untrusted files at runtime or use this as an authenticated manifest.
inline bool CheckHeadRemapFile(std::FILE* file,size_t size,const char* digest){
 if(!file||!digest||std::strlen(digest)!=64)return false;
 for(const char* p=digest;*p;++p)if(!(*p>='0'&&*p<='9')&&!(*p>='a'&&*p<='f'))return false;
 if(std::fseek(file,0,SEEK_SET)!=0)return false;
 HCRYPTPROV provider=0;HCRYPTHASH hash=0;
 if(!CryptAcquireContextA(&provider,nullptr,nullptr,PROV_RSA_AES,CRYPT_VERIFYCONTEXT))return false;
 bool ok=CryptCreateHash(provider,CALG_SHA_256,0,0,&hash)!=FALSE;
 unsigned char buf[4096],bytes[32];DWORD n=32;
 for(size_t left=size;ok&&left;){
  const DWORD count=static_cast<DWORD>(left>sizeof(buf)?sizeof(buf):left);
  ok=std::fread(buf,1,count,file)==count&&CryptHashData(hash,buf,count,0)!=FALSE;
  left-=count;
 }
 if(ok)ok=std::fgetc(file)==EOF&&!std::ferror(file)&&CryptGetHashParam(hash,HP_HASHVAL,bytes,&n,0)!=FALSE&&n==32;
 const char hex[]="0123456789abcdef";
 if(ok)for(int i=0;i<32;++i)if(digest[i*2]!=hex[bytes[i]>>4]||digest[i*2+1]!=hex[bytes[i]&15]){ok=false;break;}
 if(hash)CryptDestroyHash(hash);CryptReleaseContext(provider,0);
 return std::fseek(file,0,SEEK_SET)==0&&ok;
}
// The existing serializer rejects a 1062-vertex head. Reuse its native
// chunk verifier and weight conversion, but expose a separate typed entry.
// No change to the old bridge or its exact-count guard.
inline bool SerializeAdmittedHeadRemap(const HeadRemapAdmission& admission,CMemoryStream& output){
 try{
  const Part* part=admission.Get();if(!part)return false;
  vector<NGScene::SLoadVertex> verts(part->vertices.size());
  vector<NGScene::SLoadVertexWeight> weights;
  vector<STriangle> triangles;
  NGScene::CObjectInfo::SData data;
  std::vector<LoadWeight> records;
  if(!MakeLoadWeights(*part,63,records))return false;
  weights.resize(records.size());
  for(size_t i=0;i<verts.size();++i){
   const Vertex& s=part->vertices[i];auto& d=verts[i];
   d.pos=CVec3(s.pos[0],s.pos[1],s.pos[2]);d.normal=CVec3(s.normal[0],s.normal[1],s.normal[2]);
   d.tex=CVec2(s.uv[0],s.uv[1]);d.texU=CVec3(s.u[0],s.u[1],s.u[2]);d.texV=CVec3(s.v[0],s.v[1],s.v[2]);
   d.dwColor=0xffffffff;
  }
  for(size_t i=0;i<records.size();++i){weights[i].fWeight=records[i].weight;weights[i].nVertex=records[i].vertex;weights[i].nBone=records[i].bone;}
  for(size_t i=0;i<part->indices.size();i+=3)
   triangles.push_back(STriangle(part->indices[i],part->indices[i+1],part->indices[i+2]));
  data.geometry.SetTriangles(triangles);
  CMemoryStream bytes;
  {CStructureSaver saver(bytes,CStructureSaver::WRITE);saver.Add(1,&verts);saver.Add(2,&data.geometry.indices);
   saver.Add(3,&data.geometry.polys);saver.Add(5,&weights);}
  if(bytes.GetSize()<=0||!VerifyGeometryChunks(bytes,verts,data,weights))return false;
  bytes.Seek(0);output=bytes;output.Seek(0);return true;
 }catch(...){return false;}
}
bool BuildV78HeadRemapPreviewPackage(std::FILE* originalHead,std::FILE* remappedHead,
 std::FILE* body,std::FILE* bind,const HeadRemapPins& pins,int geometryId,int skeletonId,
 const std::vector<std::string>& activeRoots,bool fullyLoaded,const std::string& scratch,
 NAnimation::SSkeletonPose& pose,CMemoryStream& errors);
} // namespace XPZV78
