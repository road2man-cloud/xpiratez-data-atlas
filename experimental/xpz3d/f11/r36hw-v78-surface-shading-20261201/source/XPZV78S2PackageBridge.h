#pragma once
// Native PCH required. This is an isolated offline staging helper.
// It does not mount resources, add DB records, edit original packages,
// or call CreateSkin. Never run it during concurrent DB/mod activation.
#include "XPZV78S2ResourceBridge.h"
#include "XPZV78PackagePlan.h"
#include "GResource.h"
#include "../FileIO/FilesPackage.h"
#include "../DBFormat/DataGeometry.h"
#include "../DBFormat/DataAnimation.h"
#include <string>
// The inspected implementation (FileIO/FilesPackage.cpp) defines this
// three-argument overload; its header only declares the older two-arg API.
// Match the actual definition rather than calling an unresolved overload.
extern bool UpdateFilesPackage(CDataStream* errors,const char* file,const char* dir);

namespace XPZV78 {
inline std::string JoinPath(const std::string& dir,const std::string& name) {
 return dir+"\\"+name;
}
inline bool FileAbsent(const std::string& path) {
 if(GetFileAttributesA(path.c_str())!=INVALID_FILE_ATTRIBUTES)return false;
 DWORD error=GetLastError();
 return error==ERROR_FILE_NOT_FOUND||error==ERROR_PATH_NOT_FOUND;
}
inline bool NativeDatabaseKeyFree(PackageKind kind,int id) {
 // In _MAPEDIT GetDBRecord can have database-loading side effects.
 // Do not use that interface for collision probing in an editor build.
#ifdef _MAPEDIT
 (void)kind;(void)id;return false;
#else
 if(NDatabase::bIsDatabaseLoading)return false;
 CDBTableBase* table=0;
 if(kind==GeometryPackage)table=NDatabase::GetTable<NDb::CGeometry>();
 if(kind==SkeletonPackage)table=NDatabase::GetTable<NDb::CSkeleton>();
 return table && !table->GetDBRecord(id);
#endif
}
// The caller must supply ALL currently registered resource directories
// and confirm that the database and mod selection are fully loaded/stable.
// There is no public resource-root enumerator in GResource.h.
// The native DoesExist predicate alone misses loose overrides in game builds.
inline bool PreflightNativePackage(int geometryId,int skeletonId,
 const std::vector<std::string>& activeRoots,bool fullyLoaded,PackagePlan& result) {
 if(!fullyLoaded||activeRoots.empty()||NDatabase::bIsDatabaseLoading)return false;
 for(const auto& root:activeRoots) {
  if(root.empty())return false;
  DWORD attr=GetFileAttributesA(root.c_str());
  if(attr==INVALID_FILE_ATTRIBUTES||!(attr&FILE_ATTRIBUTE_DIRECTORY))return false;
 }
 return BuildPackagePlan(geometryId,skeletonId,NativeDatabaseKeyFree,
  [&](PackageKind kind,int id)->bool {
   const char* name=PackageName(kind);if(!name)return false;
   if(NGScene::CResourceFileOpener::DoesExist(name,id))return false;
   for(const auto& root:activeRoots)
    if(!FileAbsent(JoinPath(JoinPath(root,name),std::to_string(id))))return false;
   return true;
  },result);
}
inline bool WriteNewResourceFile(const std::string& path,CMemoryStream& bytes) {
 const int size=bytes.GetSize();
 if(size<=0)return false;
 // CREATE_NEW prevents replacement even if a staging directory is tampered with.
 HANDLE h=CreateFileA(path.c_str(),GENERIC_WRITE,0,0,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,0);
 if(h==INVALID_HANDLE_VALUE)return false;
 bool ok=true;
 try {
  bytes.Seek(0);unsigned char buf[4096];
  for(int left=size;left>0;) {
   const DWORD count=static_cast<DWORD>(left>4096?4096:left);
   bytes.Read(buf,count);DWORD wrote=0;
   if(!WriteFile(h,buf,count,&wrote,0)||wrote!=count){ok=false;break;}
   left-=static_cast<int>(count);
  }
  bytes.Seek(0);
 } catch(...) {ok=false;}
 if(!CloseHandle(h))ok=false;
 return ok;
}
inline bool VerifyPackageEntry(IFilesPackage* package,int id,CMemoryStream& expected) {
 if(!package||!DoesFileExist(package,id))return false;
 CPackageStream actual(package,id);
 const int size=expected.GetSize();
 if(size<=0||actual.GetSize()!=size)return false;
 expected.Seek(0);actual.Seek(0);
 unsigned char a[4096],b[4096];
 for(int left=size;left>0;) {
  const int count=left>4096?4096:left;
  expected.Read(a,count);actual.Read(b,count);
  if(std::memcmp(a,b,count)!=0){expected.Seek(0);return false;}
  left-=count;
 }
 expected.Seek(0);return true;
}
// root must be a NEW directory under a caller-owned isolated scratch area.
// Separate staging loose files from final .res files to avoid loose overrides.
// A failed call leaves only the new isolated root for diagnosis; nothing is
// mounted. Never reuse a partially built root.
inline bool StageNativePackages(const std::string& root,int geometryId,int skeletonId,
 const std::vector<std::string>& activeRoots,bool fullyLoaded,
 CMemoryStream& head,CMemoryStream& body,CMemoryStream& binds,CMemoryStream& skeleton,
 CMemoryStream& errors) {
 try {
  if(root.empty()||!FileAbsent(root))return false;
  PackagePlan plan;
  if(!PreflightNativePackage(geometryId,skeletonId,activeRoots,fullyLoaded,plan))return false;
  CMemoryStream* streams[]={&head,&body,&binds,&skeleton};
  for(int i=0;i<4;++i) {
   if(streams[i]->GetSize()<=0||streams[i]==&errors)return false;
   for(int j=0;j<i;++j)if(streams[i]==streams[j])return false;
  }
  if(!CreateDirectoryA(root.c_str(),0))return false;
  const std::string staging=JoinPath(root,"staging"),output=JoinPath(root,"res");
  if(!CreateDirectoryA(staging.c_str(),0)||!CreateDirectoryA(output.c_str(),0))return false;
  for(int k=GeometryPackage;k<=SkeletonPackage;++k) {
   const std::string name=PackageName(static_cast<PackageKind>(k));
   const std::string dir=JoinPath(staging,name),file=JoinPath(output,name+".res");
   if(!CreateDirectoryA(dir.c_str(),0)||!FileAbsent(file))return false;
   for(const auto& e:plan.entries)if(e.kind==k)
    if(!WriteNewResourceFile(JoinPath(dir,std::to_string(e.id)),*streams[e.stream]))return false;
   if(!UpdateFilesPackage(&errors,file.c_str(),dir.c_str()))return false;
   CPtr<IFilesPackage> package=OpenFilesPackage(file.c_str());
   if(!package)return false;
   for(const auto& e:plan.entries)if(e.kind==k)
    if(!VerifyPackageEntry(package,e.id,*streams[e.stream]))return false;
  }
  // Deliberately no AddResourceDir or CloseAllResources: these change global
  // lookup/cache state. Caller must establish a separate DB overlay first,
  // then repeat collision checks before mounting in an isolated process.
  return true;
 } catch(...) {return false;}
}
} // namespace
