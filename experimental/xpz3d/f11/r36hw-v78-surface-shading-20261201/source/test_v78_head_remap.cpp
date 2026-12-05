#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include <limits>
#ifdef XPZV78_NATIVE_HEAD_REMAP_TEST
#include "StdAfx.h"
#include "XPZV78S2HeadRemapBridge.h"
#else
#include "XPZV78HeadRemapPlan.h"
#endif
namespace {
using namespace XPZV78;
int Fail(const char* phase){std::fprintf(stderr,"V78_HEAD_ADMISSION_FAIL %s\n",phase);return 1;}
Part FixtureOriginal(){
 Part p{};std::memcpy(p.header.magic,"XSV1",4);p.header.vertices=327;p.header.triangles=354;
 p.vertices.resize(327);
 for(size_t i=0;i<327;++i){
  Vertex& v=p.vertices[i];v.pos[0]=i%3==1?1.f:0.f;v.pos[1]=i%3==2?1.f:0.f;
  v.pos[2]=static_cast<float>(i/3)*.01f;v.normal[2]=1;v.u[0]=1;v.v[1]=1;
  v.weights[0]=1;v.joints[0]=static_cast<uint8_t>(i%63);
  v.color[0]=.5f;v.color[1]=.7f;v.color[2]=.8f;v.color[3]=1;
 }
 for(size_t f=0;f<354;++f)for(size_t k=0;k<3;++k)p.indices.push_back(static_cast<uint16_t>((f%109)*3+k));
 return p;
}
Part FixtureCandidate(const Part& old){
 Part p{};std::memcpy(p.header.magic,"XSV1",4);p.header.vertices=1062;p.header.triangles=354;
 for(size_t f=0;f<354;++f)for(size_t k=0;k<3;++k){
  size_t i=f*3+k;Vertex v=old.vertices[old.indices[i]];
  v.uv[0]=(static_cast<float>((f%19)*107)+4.5f+(k==1?98.f:0.f))/2048.f;
  v.uv[1]=(static_cast<float>((f/19)*107)+4.5f+(k==2?98.f:0.f))/2048.f;
  for(float& c:v.color)c=1;
  p.vertices.push_back(v);p.indices.push_back(static_cast<uint16_t>(i));
 }
 return p;
}
bool Load(const char* path,Part& p){
 std::FILE* file=std::fopen(path,"rb");if(!file)return false;
 bool ok=ReadPart(file,p);std::fclose(file);return ok;
}
int Fixture(){
 const Part old=FixtureOriginal(),p=FixtureCandidate(old);
 HeadRemapAdmission admission;
 if(!ValidateResourcePart(old)||ValidateResourcePart(p)||admission.Get()||!admission.Admit(old,p)||!admission.Get())return Fail("positive");
 const int cases=13;
 for(int k=0;k<cases;++k){
  Part q=p;
  switch(k){
   case 0:q.header.vertices=1061;break;
   case 1:q.indices[0]=1;break;
   case 2:q.vertices[0].pos[0]+=.01f;break;
   case 3:q.vertices[0].normal[2]=.9f;break;
   case 4:q.vertices[0].joints[0]=1;break;
   case 5:q.vertices[0].weights[0]=.9f;break;
   case 6:q.vertices[0].uv[0]+=.0001f;break;
   case 7:q.vertices[0].color[0]=.5f;break;
   case 8:q.vertices[0].u[0]=.8f;break;
   case 9:q.vertices[0].v[1]=-1;break;
   case 10:q.vertices[0].u[1]=std::numeric_limits<float>::quiet_NaN();break;
   case 11:q.header.material=1;break;
   case 12:q.vertices.pop_back();break;
  }
  if(admission.Admit(old,q)||admission.Get())return Fail("negative_or_stale_admission");
  if(!admission.Admit(old,p))return Fail("restore");
 }
#ifdef XPZV78_NATIVE_HEAD_REMAP_TEST
 CMemoryStream bytes;
 if(!SerializeAdmittedHeadRemap(admission,bytes)||bytes.GetSize()<=0)return Fail("native_chunk_roundtrip");
 std::FILE* f=std::fopen("head-admission-hash-fixture.bin","wb+");
 if(!f)return Fail("hash_fixture_open");
 const char* abc="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
 bool ok=std::fwrite("abc",1,3,f)==3&&std::fflush(f)==0&&CheckHeadRemapFile(f,3,abc)&&
  !CheckHeadRemapFile(f,2,abc)&&!CheckHeadRemapFile(f,4,abc)&&
  !CheckHeadRemapFile(f,3,"0000000000000000000000000000000000000000000000000000000000000000");
 std::fclose(f);if(!ok)return Fail("native_sha");
 // Force a linked reference to the new entry without passing any model
 // bytes or touching resource directories (null inputs fail at the gate).
 HeadRemapPins pins={abc,abc,abc,abc};NAnimation::SSkeletonPose pose;CMemoryStream errors;
 if(BuildV78HeadRemapPreviewPackage(nullptr,nullptr,nullptr,nullptr,pins,60000,60000,
    std::vector<std::string>(),false,"",pose,errors))return Fail("entry_null");
 std::printf("V78_NATIVE_HEAD_ADMISSION_OK negative=%d chunk_bytes=%d hash_cases=4 actual_model=NOT_USED\n",cases,bytes.GetSize());
#else
 std::printf("V78_HEAD_ADMISSION_FIXTURE_OK negative=%d\n",cases);
#endif
 return 0;
}
}
int main(int argc,char** argv){
 if(argc==2&&!std::strcmp(argv[1],"--fixture"))return Fixture();
 if(argc==4&&!std::strcmp(argv[1],"--actual")){
  Part a,b;HeadRemapAdmission admission;
  if(!Load(argv[2],a)||!Load(argv[3],b)||ValidateResourcePart(b)||!admission.Admit(a,b)||!admission.Get())return Fail("actual_admission");
  std::printf("V78_HEAD_ADMISSION_ACTUAL_OK corners=1062 triangles=354 original_guard=REJECTS candidate=ACCEPTED\n");
  return 0;
 }
 return Fail("usage");
}
