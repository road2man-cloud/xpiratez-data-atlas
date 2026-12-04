// Native DB-only preflight. No model inputs or resource publication.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2ModelBridge.h"
using namespace XPZV78;
namespace {
int Fail(int code,const char* phase){
 std::fprintf(stderr,"V78_DB_PROBE_FAIL phase=%s exit=%d\n",phase,code);
 std::fflush(stderr);return code;
}
int Run(int argc,char** argv){
 if(argc!=4||std::strcmp(argv[1],"--isolated-db-only"))return Fail(2,"usage");
 std::string db=argv[2],res=argv[3];
 DWORD da=GetFileAttributesA(db.c_str()),ra=GetFileAttributesA(res.c_str());
 if(da==INVALID_FILE_ATTRIBUTES||da&FILE_ATTRIBUTE_DIRECTORY||
    ra==INVALID_FILE_ATTRIBUTES||!(ra&FILE_ATTRIBUTE_DIRECTORY))return Fail(3,"paths");
 NGScene::ClearResourceDirs();NGScene::AddResourceDir(res.c_str());
 {CFileStream stream;stream.OpenRead(db.c_str());NDatabase::Serialize(stream,CStructureSaver::READ,true);}
 if(NDatabase::bIsDatabaseLoading)return Fail(4,"base_db");
 auto gt=NDatabase::GetTable<NDb::CGeometry>();
 auto st=NDatabase::GetTable<NDb::CSkeleton>();
 auto mt=NDatabase::GetTable<NDb::CMaterial>();
 if(!gt||!st||!mt)return Fail(4,"base_tables");
 CDBIterator<NDb::CGeometry> gi(*gt);CDBIterator<NDb::CSkeleton> si(*st);
 CDBIterator<NDb::CMaterial> mi(*mt);
 if(!gi.MoveNext()||!si.MoveNext()||!mi.MoveNext())return Fail(4,"empty_base_tables");
 auto oldG=gi.Get();auto oldS=si.Get();auto oldM=mi.Get();
 if(!oldG||!oldS||!oldM)return Fail(4,"base_records");
 const int gid=oldG->GetRecordID(),sid=oldS->GetRecordID(),mid=oldM->GetRecordID();
 const CVec3 oldCenter=oldG->boundCenter,oldSize=oldG->boundSize;
 int secondMaterial=mid;
 for(int k=0;k<16&&mi.MoveNext();++k){
  auto m=mi.Get();if(m&&m->GetRecordID()>0&&m->GetRecordID()!=mid){secondMaterial=m->GetRecordID();break;}
 }
 if(gid<=0||sid<=0||mid<=0||secondMaterial==mid)return Fail(4,"diagnostic_materials");
 std::printf("V78_DB_PROBE_STAGE base_db_loaded\n");std::fflush(stdout);
 std::vector<std::string> roots(1,res);
 PackagePlan keys={};int attempts=0;bool found=false;
 // Bounded candidate search: no assumed free IDs and no table dump.
 for(int candidate=60000;candidate<60100;++candidate){
  ++attempts;
  if(PreflightNativePackage(candidate,candidate,roots,true,keys)){found=true;break;}
 }
 if(!found)return Fail(5,"no_free_keys_in_window");
 std::printf("V78_DB_PROBE_KEYS geometry=%d skeleton=%d head_material=%d body_material=%d candidates=%d\n",
  keys.geometryId,keys.skeletonId,mid,secondMaterial,attempts);std::fflush(stdout);
 // Rounded dimensions from the successful overlay-plan log; diagnostic
 // DB round trip only. Not the full precision XSV1 model bounds.
 OverlayPlan plan={keys.geometryId,keys.skeletonId,{0.f,0.00234596f,1.01054f},{1.728f,0.301789f,1.93144f}};
 CMemoryStream bytes;
 if(!BuildV78OverlayBytes(plan,bytes)||bytes.GetSize()<=0)return Fail(6,"overlay_writer");
 std::printf("V78_DB_PROBE_STAGE overlay_bytes_written size=%d\n",bytes.GetSize());std::fflush(stdout);
 // Retain only in memory. No package mount and no write to the base DB.
 bytes.Seek(0);NDatabase::Serialize(bytes,CStructureSaver::READ,false);
 if(NDatabase::bIsDatabaseLoading)return Fail(7,"overlay_load");
 if(NDatabase::GetTable<NDb::CGeometry>()!=gt||NDatabase::GetTable<NDb::CSkeleton>()!=st||
    NDatabase::GetTable<NDb::CMaterial>()!=mt)return Fail(7,"base_table_replaced");
 if(gt->GetDBRecord(gid)!=oldG||st->GetDBRecord(sid)!=oldS||mt->GetDBRecord(mid)!=oldM||
    !SameVec3(oldCenter,oldG->boundCenter)||!SameVec3(oldSize,oldG->boundSize))return Fail(7,"base_record_changed");
 auto g=static_cast<NDb::CGeometry*>(gt->GetDBRecord(keys.geometryId));
 auto s=static_cast<NDb::CSkeleton*>(st->GetDBRecord(keys.skeletonId));
 if(!g||!s||g->GetRecordID()!=keys.geometryId||s->GetRecordID()!=keys.skeletonId||
    g->boundCenter.x!=plan.center[0]||g->boundCenter.y!=plan.center[1]||g->boundCenter.z!=plan.center[2]||
    g->boundSize.x!=plan.size[0]||g->boundSize.y!=plan.size[1]||g->boundSize.z!=plan.size[2]||
    g->pAIGeometry||g->pAIGeometry2||s->pAIMeshLie||s->pAIMeshCrouch||s->pAIMeshStay)return Fail(8,"overlay_record_fields");
 std::printf("V78_DB_PROBE_OK overlay_records=2 retained_base_samples=3 model_inputs=NOT_USED packages=NOT_WRITTEN render=NOT_RUN\n");
 std::fflush(stdout);return 0;
}
}
int main(int argc,char** argv){try{return Run(argc,argv);}catch(...){return Fail(20,"native_exception");}}
