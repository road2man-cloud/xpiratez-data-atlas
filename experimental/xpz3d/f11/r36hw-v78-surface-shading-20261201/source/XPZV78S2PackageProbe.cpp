// Independent byte fixtures test the actual S2 package layer, not a V78 mesh.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2PackageBridge.h"
namespace {
using namespace XPZV78;
int Fail(int code,const char* phase){
 std::fprintf(stderr,"V78_PACKAGE_PROBE_FAIL phase=%s exit=%d\n",phase,code);
 std::fflush(stderr);return code;
}
void Fill(CMemoryStream& stream,unsigned count,unsigned seed){
 std::vector<unsigned char> data(count);
 for(unsigned k=0;k<count;++k)data[k]=static_cast<unsigned char>((k*37u+(k>>8)+seed*53u)&255u);
 stream.Write(data.data(),count);stream.Seek(0);
}
bool SameBytes(CDataStream& actual,CMemoryStream& expected){
 if(actual.GetSize()!=expected.GetSize()||actual.GetSize()<=0)return false;
 actual.Seek(0);expected.Seek(0);
 unsigned char a[4096],b[4096];
 for(int left=expected.GetSize();left>0;){
  int n=left>4096?4096:left;
  actual.Read(a,n);expected.Read(b,n);
  if(std::memcmp(a,b,n)!=0){expected.Seek(0);return false;}
  left-=n;
 }
 expected.Seek(0);return true;
}
bool CheckResource(const PackageEntry& e,const PackagePlan& plan,CMemoryStream& expected){
 const char* name=PackageName(e.kind);
 if(!name)return false;
 if(e.kind==GeometryPackage){
  NGScene::SPartKey key(plan.geometryId,static_cast<int>(e.stream));
  if(!NGScene::CResourceFileOpener::DoesExist(name,key))return false;
  NGScene::CResourceFileOpener stream(name,key);
  if(!SameBytes(*stream.GetStream(),expected))return false;
  CObj<NGScene::CFileRequest> request=new NGScene::CFileRequest(name,key);
  request->Read();
  return request->IsReady()&&SameBytes(*request->GetStream(),expected);
 }
 if(!NGScene::CResourceFileOpener::DoesExist(name,e.id))return false;
 NGScene::CResourceFileOpener stream(name,e.id);
 if(!SameBytes(*stream.GetStream(),expected))return false;
 CObj<NGScene::CFileRequest> request=new NGScene::CFileRequest(name,e.id);
 request->Read();
 return request->IsReady()&&SameBytes(*request->GetStream(),expected);
}
int Run(int argc,char** argv){
 if(argc!=5||std::strcmp(argv[1],"--isolated-package-bytes-only"))return Fail(2,"usage");
 const std::string db=argv[2],res=argv[3],out=argv[4];
 DWORD da=GetFileAttributesA(db.c_str()),ra=GetFileAttributesA(res.c_str());
 if(da==INVALID_FILE_ATTRIBUTES||(da&FILE_ATTRIBUTE_DIRECTORY)||
    ra==INVALID_FILE_ATTRIBUTES||!(ra&FILE_ATTRIBUTE_DIRECTORY)||
    !FileAbsent(out))return Fail(3,"paths");
 NGScene::ClearResourceDirs();NGScene::AddResourceDir(res.c_str());
 {CFileStream file;file.OpenRead(db.c_str());NDatabase::Serialize(file,CStructureSaver::READ,true);}
 const std::vector<std::string> roots(1,res);
 PackagePlan keys={};
 // Previously confirmed free IDs are proposals only. Recheck in this process.
 if(!PreflightNativePackage(60000,60000,roots,true,keys))return Fail(4,"collision_preflight");
 NGScene::CResourceTracker geometryTracker("Geometries");
 NGScene::SPartKey key0(keys.geometryId,0),key1(keys.geometryId,1);
 if(geometryTracker.DoesExist(key0)||geometryTracker.DoesExist(key1))return Fail(4,"negative_tracker");
 CMemoryStream head,body,bind,skeleton,errors;
 CMemoryStream* streams[]={&head,&body,&bind,&skeleton};
 const unsigned lengths[]={4095,4096,4097,8193};
 for(unsigned k=0;k<4;++k)Fill(*streams[k],lengths[k],k+1);
 if(!StageNativePackages(out,keys.geometryId,keys.skeletonId,roots,true,head,body,bind,skeleton,errors)){
  const int n=errors.GetSize();
  if(n>0)std::fwrite(errors.GetBuffer(),1,n<2048?n:2048,stderr);
  return Fail(5,"stage_packages");
 }
 std::printf("V78_PACKAGE_PROBE_STAGE staged_packages=3 entries=4 bytes=20481\n");std::fflush(stdout);
 // The helper must not mount or expose the staged bytes by itself.
 if(NGScene::CResourceFileOpener::DoesExist("Geometries",key0))return Fail(6,"unexpected_mount");
 if(StageNativePackages(out,keys.geometryId,keys.skeletonId,roots,true,head,body,bind,skeleton,errors))
  return Fail(6,"existing_root_accepted");
 // The preflight populated negative caches. Mount only in this isolated
 // process, after clearing package and tracker caches, with no async worker.
 NGScene::CloseAllResources();
 const std::string staged=JoinPath(out,"res");
 NGScene::AddResourceDir(staged.c_str());
 if(!geometryTracker.DoesExist(key0)||!geometryTracker.DoesExist(key1))
  return Fail(7,"tracker_refresh");
 for(const auto& e:keys.entries){
  if(!CheckResource(e,keys,*streams[e.stream]))return Fail(8,"native_resource_read");
  std::printf("V78_PACKAGE_ENTRY_OK package=%s id=%d bytes=%u readers=2\n",
   PackageName(e.kind),e.id,lengths[e.stream]);std::fflush(stdout);
 }
 NGScene::CloseAllResources();NGScene::ClearResourceDirs();
 std::printf("V78_PACKAGE_PROBE_OK packages=3 entries=4 bytes=20481 readbacks=8 model_inputs=NOT_USED native_geometry_decode=NOT_RUN render=NOT_RUN\n");
 std::fflush(stdout);return 0;
}
}
int main(int argc,char** argv){try{return Run(argc,argv);}catch(...){return Fail(20,"native_exception");}}
