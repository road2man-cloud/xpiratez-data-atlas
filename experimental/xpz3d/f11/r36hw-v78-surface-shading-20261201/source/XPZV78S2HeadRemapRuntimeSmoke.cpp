// Standalone opt-in diagnostic. Link against the previously built native
// entry and DB objects. Do not insert a startup hook into the live game.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include <cstdlib>
#include <cerrno>
#include <climits>
#include "StdAfx.h"
#include "XPZV78S2HeadRemapBridge.h"

namespace XPZV78 {
bool BuildV78LoadedPreviewModel(const OverlayPlan&,int,int,CPtr<NDb::CModel>&);
}

namespace {
using namespace XPZV78;
struct InputFile {
 std::FILE* p;
 explicit InputFile(const std::string& path):p(std::fopen(path.c_str(),"rb")){}
 ~InputFile(){if(p)std::fclose(p);}
 InputFile(const InputFile&)=delete;
 InputFile& operator=(const InputFile&)=delete;
};
int Fail(int code,const char* phase){
 std::fprintf(stderr,"V78_RUNTIME_FAIL phase=%s exit=%d\n",phase,code);
 std::fflush(stderr);return code;
}
void Pass(const char* phase){
 std::printf("V78_RUNTIME_STAGE_OK phase=%s\n",phase);std::fflush(stdout);
}
bool PositiveId(const char* text,int& value){
 if(!text||!*text)return false;
 for(const char* p=text;*p;++p)if(*p<'0'||*p>'9')return false;
 errno=0;char* end=0;long n=std::strtol(text,&end,10);
 if(errno==ERANGE||!end||*end||n<=0||n>INT_MAX)return false;
 value=static_cast<int>(n);return true;
}
bool AbsolutePath(const char* path,std::string& out){
 if(!path||!*path)return false;
 // Limit paths to ordinary local drive-rooted paths. The old native
 // resource loader has fixed-size path buffers; no UNC/device paths.
 if(!((path[0]>='A'&&path[0]<='Z')||(path[0]>='a'&&path[0]<='z'))||
    path[1]!=':'||path[2]!='\\')return false;
 char full[MAX_PATH]={0};
 DWORD n=GetFullPathNameA(path,MAX_PATH,full,0);
 if(!n||n>=MAX_PATH-48)return false;
 out=full;while(out.size()>3&&out.back()=='\\')out.pop_back();
 return true;
}
bool RegularPath(const std::string& p,bool dir){
 DWORD a=GetFileAttributesA(p.c_str());
 return a!=INVALID_FILE_ATTRIBUTES&&!(a&FILE_ATTRIBUTE_REPARSE_POINT)&&
  ((a&FILE_ATTRIBUTE_DIRECTORY)!=0)==dir;
}
bool Under(const std::string& child,const std::string& parent){
 if(child.size()<parent.size()||
    _strnicmp(child.c_str(),parent.c_str(),parent.size())!=0)return false;
 return child.size()==parent.size()||parent.back()=='\\'||child[parent.size()]=='\\';
}
void LoadDb(const std::string& path,bool buildLinks){
 CFileStream stream;
 stream.OpenRead(path.c_str());
 NDatabase::Serialize(stream,CStructureSaver::READ,buildLinks);
}
struct Bounds {
 float lo[3],hi[3];
 size_t count;
 Bounds():lo{100.f,100.f,100.f},hi{-100.f,-100.f,-100.f},count(0){}
 bool Add(const CVec3& v){
  float x[3]={v.x,v.y,v.z};
  for(int k=0;k<3;++k){
   if(!std::isfinite(x[k])||std::fabs(x[k])>=100.f)return false;
   if(x[k]<lo[k])lo[k]=x[k];if(x[k]>hi[k])hi[k]=x[k];
  }
  ++count;return true;
 }
};
bool LoadGeometry(int id,int part,int triangles,Bounds& bounds){
 CDGPtr<NGScene::CObjectInfoLoader> loader(new NGScene::CObjectInfoLoader);
 loader->SetKey(NGScene::SPartKey(id,part));
 loader.Refresh();
 // CPtrFuncBase::GetValue re-enters Recalc while no pValue exists.
 // CLazyResourceLoader schedules a native file request, then consumes it
 // when ready. Do not bypass that real conversion with a synthetic mesh.
 const DWORD start=GetTickCount();
 NGScene::CObjectInfo* info=0;
 do {
  info=loader->GetValue();
  if(info)break;
  Sleep(1);
 }while(static_cast<DWORD>(GetTickCount()-start)<10000);
 if(!info||info->IsEmpty()||info->GetTrisCount()!=triangles||
    info->GetPositions().empty()||info->GetWeights().empty())return false;
 for(const auto& v:info->GetPositions())if(!bounds.Add(v))return false;
 std::printf("V78_NATIVE_GEOMETRY part=%d triangles=%d positions=%u weights=%u\n",
  part,info->GetTrisCount(),static_cast<unsigned>(info->GetPositions().size()),
  static_cast<unsigned>(info->GetWeights().size()));
 std::fflush(stdout);return true;
}
bool LoadBones(int geometryId,int skeletonId){
 CDGPtr<NAnimation::CFileSkeleton> skeleton(new NAnimation::CFileSkeleton);
 CDGPtr<NGScene::CFileBind> binds(new NGScene::CFileBind);
 skeleton->SetKey(skeletonId);binds->SetKey(geometryId);
 skeleton.Refresh();binds.Refresh();
 NAnimation::CFileSkeletonInfo* s=skeleton->GetValue();
 NGScene::CFileBindInfo* b=binds->GetValue();
 return s&&b&&s->bones.size()==63&&b->invBindPoses.size()==63;
}
bool ReadLoadedPlan(int geometryId,int skeletonId,const Bounds& bounds,OverlayPlan& plan){
 auto gt=NDatabase::GetTable<NDb::CGeometry>();
 auto st=NDatabase::GetTable<NDb::CSkeleton>();
 if(!gt||!st||bounds.count==0||NDatabase::bIsDatabaseLoading)return false;
 auto g=static_cast<NDb::CGeometry*>(gt->GetDBRecord(geometryId));
 auto s=static_cast<NDb::CSkeleton*>(st->GetDBRecord(skeletonId));
 if(!g||!s||g->GetRecordID()!=geometryId||s->GetRecordID()!=skeletonId)return false;
 OverlayPlan p={geometryId,skeletonId,
  {g->boundCenter.x,g->boundCenter.y,g->boundCenter.z},
  {g->boundSize.x,g->boundSize.y,g->boundSize.z}};
 if(!ValidOverlayPlan(p))return false;
 // Independent check against the actual loader's positions. The exact
 // DB fields are then passed to BuildV78LoadedPreviewModel.
 for(int k=0;k<3;++k)
  if(std::fabs(p.center[k]-(bounds.lo[k]+bounds.hi[k])*0.5f)>0.001f||
     std::fabs(p.size[k]-(bounds.hi[k]-bounds.lo[k]))>0.001f)return false;
 plan=p;return true;
}
int Run(int argc,char** argv){
 if(argc!=10||std::strcmp(argv[1],"--isolated-v78-head-remap-smoke"))
  return Fail(2,"usage: --isolated-v78-head-remap-smoke BASE_DB BASE_RES INPUT_DIR NEW_OUTPUT GEOMETRY_ID SKELETON_ID HEAD_MATERIAL_ID BODY_MATERIAL_ID");
 std::string db,res,inputs,output;
 if(!AbsolutePath(argv[2],db)||!AbsolutePath(argv[3],res)||
    !AbsolutePath(argv[4],inputs)||!AbsolutePath(argv[5],output)||
    !RegularPath(db,false)||!RegularPath(res,true)||!RegularPath(inputs,true)||
    !FileAbsent(output)||Under(output,res)||Under(output,inputs))return Fail(3,"paths");
 int geometryId=0,skeletonId=0,headMat=0,bodyMat=0;
 if(!PositiveId(argv[6],geometryId)||geometryId>65535||
    !PositiveId(argv[7],skeletonId)||!PositiveId(argv[8],headMat)||
    !PositiveId(argv[9],bodyMat))return Fail(4,"ids");
 const std::string h=JoinPath(JoinPath(inputs,"geometry"),"part-0.xsv");
 const std::string r=JoinPath(JoinPath(inputs,"geometry"),"part-0-head-remap.xsv");
 const std::string b=JoinPath(JoinPath(inputs,"geometry"),"part-1.xsv");
 const std::string s=JoinPath(JoinPath(inputs,"bind"),"F11_V78_BIND63.xsb");
 if(!RegularPath(h,false)||!RegularPath(r,false)||!RegularPath(b,false)||!RegularPath(s,false))return Fail(5,"inputs");
 InputFile head(h),remapped(r),body(b),bind(s);
 if(!head.p||!remapped.p||!body.p||!bind.p)return Fail(5,"input_open");
 // A separate executable owns this process. No mod manager, game window,
 // mission, save, or pre-existing resource-loading thread is used.
 NGScene::ClearResourceDirs();NGScene::AddResourceDir(res.c_str());
 LoadDb(db,true);
 if(NDatabase::bIsDatabaseLoading)return Fail(6,"base_db");
 auto mt=NDatabase::GetTable<NDb::CMaterial>();
 if(!mt||!mt->GetDBRecord(headMat)||!mt->GetDBRecord(bodyMat))
  return Fail(7,"diagnostic_material_ids");
 Pass("base_db_and_materials");
 std::vector<std::string> roots(1,res);
 NAnimation::SSkeletonPose pose;
 CMemoryStream errors;
 const HeadRemapPins pins={
  "938e26956de6631ff2a1cc0083ee31747b4c811973e3c568290e46f407d500e2",
  "f0639e004d02cf1e629f2d72165c4f71edb86d310aaeac41b6480d37a7140329",
  "c9954651faae8e3dcae4322c5fed931c161e2432c269b3ab44566b46c8530789",
  "46eacd2c4cabc2628a98cd5c73eca4075814eba36eedb8e0e93f374bf50c8b60"};
 if(!BuildV78HeadRemapPreviewPackage(head.p,remapped.p,body.p,bind.p,pins,geometryId,skeletonId,roots,true,output,pose,errors)||
    pose.size()!=63)return Fail(8,"package_and_overlay_stage");
 Pass("native_package_and_overlay_written");
 const std::string staged=JoinPath(output,"res");
 // Do not rebuild append-only base DB relationships a second time.
 LoadDb(JoinPath(staged,"game.db"),false);
 if(NDatabase::bIsDatabaseLoading)return Fail(9,"overlay_db_load");
 Pass("overlay_db_loaded");
 // Earlier collision probes populated negative package/tracker caches.
 // Flush BEFORE mounting the isolated overlay and before starting the
 // async resource loader. No game/runtime scene exists in this process.
 NGScene::CloseAllResources();NGScene::AddResourceDir(staged.c_str());
 NGScene::RunResourceLoadingThread();
 Bounds bounds;
 if(!LoadGeometry(geometryId,0,354,bounds)||
    !LoadGeometry(geometryId,1,1746,bounds))return Fail(10,"native_geometry_loader");
 if(!LoadBones(geometryId,skeletonId))return Fail(11,"native_bone_loaders");
 Pass("native_geometry_skeleton_bind_loaded");
 OverlayPlan plan;
 if(!ReadLoadedPlan(geometryId,skeletonId,bounds,plan))return Fail(12,"loaded_db_bounds");
 CPtr<NDb::CModel> model;
 if(!BuildV78LoadedPreviewModel(plan,headMat,bodyMat,model)||!IsValid(model))
  return Fail(13,"preview_model");
 Pass("native_preview_model_created");
 std::printf("V78_HEAD_REMAP_RUNTIME_SMOKE_OK triangles=2100 bones=63 diagnostic_materials=1 create_skin=NOT_RUN render=NOT_RUN\n");
 std::fflush(stdout);return 0;
}
}
int main(int argc,char** argv){
 try{return Run(argc,argv);}catch(...){return Fail(20,"native_exception");}
}
