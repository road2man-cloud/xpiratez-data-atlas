// Analytic 63-bone fixture, not actual V78 or reconstructed model data.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include <limits>
#include "StdAfx.h"
#include "XPZV78S2ModelBridge.h"
#include "GScene.h"
#include "XPZV78S2PoseSource.h"
namespace {
using namespace XPZV78;
class CSkeletonFixture : public CPtrFuncBase<NAnimation::CFileSkeletonInfo>{
 OBJECT_BASIC_METHODS(CSkeletonFixture);
public:
 CSkeletonFixture(){}
 explicit CSkeletonFixture(NAnimation::CFileSkeletonInfo* p){pValue=p;Updated();}
};
class CBindFixture : public CPtrFuncBase<NGScene::CFileBindInfo>{
 OBJECT_BASIC_METHODS(CBindFixture);
public:
 CBindFixture(){}
 explicit CBindFixture(NGScene::CFileBindInfo* p){pValue=p;Updated();}
};
bool Near(float a,float b){return std::isfinite(a)&&std::fabs(a-b)<0.00005f;}
bool Match(const SHMatrix& m,float tx,float ty,float tz,bool rotate){
 const float actual[]={m._11,m._12,m._13,m._14,m._21,m._22,m._23,m._24,
  m._31,m._32,m._33,m._34,m._41,m._42,m._43,m._44};
 const float expected[]={rotate?0.f:1.f,rotate?-1.f:0.f,0,tx,
  rotate?1.f:0.f,rotate?0.f:1.f,0,ty,0,0,1,tz,0,0,0,1};
 for(int i=0;i<16;++i)if(!Near(actual[i],expected[i]))return false;
 return true;
}
bool CompactMatches(const NGfx::SCompactTransformer& c,const SHMatrix& m){
 const short actual[]={c.a.nX,c.a.nY,c.a.nZ,c.b.nX,c.b.nY,c.b.nZ,c.c.nX,c.c.nY,c.c.nZ};
 const float expected[]={m._11,m._22,m._33,m._12,m._23,m._31,m._13,m._21,m._32};
 for(int i=0;i<9;++i)if(std::fabs(actual[i]-expected[i]*2048.f)>1.f)return false;
 return c.a.nW==0&&c.b.nW==0&&c.c.nW==0;
}
int Fail(const char* p){std::fprintf(stderr,"V78_POSE_PROBE_FAIL phase=%s\n",p);return 1;}
int Run(){
 CObj<NAnimation::CFileSkeletonInfo> s=new NAnimation::CFileSkeletonInfo;
 CObj<NGScene::CFileBindInfo> b=new NGScene::CFileBindInfo;
 NAnimation::SSkeletonPose rest(63);
 s->bScale=false;s->bones.resize(63);b->invBindPoses.resize(63);
 for(int i=0;i<63;++i){
  auto& pose=rest[i];auto& bone=s->bones[i];
  pose.nParent=i-1;pose.pos=CVec3(i?0.125f:0.f,0,0);
  pose.rot=CQuat(0,0,0,1);pose.scale=CVec3(1,1,1);
  bone.szName="diagnostic_"+std::to_string(i);bone.nParent=pose.nParent;
  bone.pos=pose.pos;bone.rot=pose.rot;bone.scale=pose.scale;
  Identity(&b->invBindPoses[i]);b->invBindPoses[i]._14=-0.125f*i;
 }
 CObj<CV78PoseSource> source=new CV78PoseSource;
 if(!source->Initialize(*s,rest)||source->Initialize(*s,rest))return Fail("initialize");
 CObj<NGScene::CBind> bind=new NGScene::CBind;
 bind->pAnimation=source.GetPtr();
 bind->pSkeleton=new CSkeletonFixture(s.GetPtr());
 bind->pBinds=new CBindFixture(b.GetPtr());
 CDGPtr<NGScene::CBind> native(bind.GetPtr());
 CDGPtr<CFuncBase<vector<NGfx::SCompactTransformer> > > mmx(NGScene::MakeMMXAnimation(bind.GetPtr()));
 auto check=[&](bool rotate,float x,float y,float z,float childZ){
  MarkNewDGFrame();
  native.Refresh();mmx.Refresh();
  const auto& a=native->GetValue();const auto& c=mmx->GetValue();
  if(a.size()!=63||c.size()!=63)return false;
  for(size_t i=0;i<63;++i)
   if(!Match(a[i],x,y,z+(i>=31?childZ:0.f),rotate)||!CompactMatches(c[i],a[i]))return false;
  return true;
 };
 if(!check(false,0,0,0,0))return Fail("rest_bind");
 auto moved=rest;moved[0].pos=CVec3(1,2,3);moved[31].pos.z=0.5f;
 if(!source->SetPose(moved)||!check(false,1,2,3,.5f))return Fail("translated_child");
 auto rotated=moved;rotated[0].rot=CQuat(0,0,0.7071067811865475f,0.7071067811865475f);
 if(!source->SetPose(rotated)||!check(true,1,2,3,.5f))return Fail("rotated_child");
 auto invalid=rotated;invalid.pop_back();if(source->SetPose(invalid))return Fail("short_pose");
 invalid=rotated;invalid[31].nParent=31;if(source->SetPose(invalid))return Fail("cycle");
 invalid=rotated;invalid[31].nParent=0;if(source->SetPose(invalid))return Fail("changed_parent");
 invalid=rotated;invalid[0].scale.x=2;if(source->SetPose(invalid))return Fail("scale");
 invalid=rotated;invalid[0].rot=CQuat(0,0,0,0);if(source->SetPose(invalid))return Fail("quaternion");
 invalid=rotated;invalid[0].pos.x=std::numeric_limits<float>::quiet_NaN();if(source->SetPose(invalid))return Fail("nonfinite");
 invalid=rotated;invalid[0].pos.x=100;if(source->SetPose(invalid))return Fail("position_range");
 if(!check(true,1,2,3,.5f))return Fail("rejected_pose_preservation");
 if(!source->SetPose(rest)||!check(false,0,0,0,0))return Fail("restored_pose");
 std::printf("V78_POSE_PROBE_OK bones=63 frames=5 native_matrices=315 compact_matrices=315 rejected_updates=7 model_inputs=NOT_USED create_skin=NOT_RUN render=NOT_RUN\n");
 std::fflush(stdout);return 0;
}
}
int main(int argc,char** argv){
 if(argc!=2||std::strcmp(argv[1],"--isolated-pose-fixture"))return Fail("usage");
 try{return Run();}catch(...){return Fail("native_exception");}
}
