#pragma once
// Separate variant admission. The original exact-count guard is unchanged.
#include "XPZV78ResourcePlan.h"
namespace XPZV78 {
struct RemapV3 {double x[3];};
inline RemapV3 RemapVec(const float* a){return RemapV3{{a[0],a[1],a[2]}};}
inline RemapV3 RemapSub(RemapV3 a,RemapV3 b){return RemapV3{{a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2]}};}
inline RemapV3 RemapScale(RemapV3 a,double s){return RemapV3{{a.x[0]*s,a.x[1]*s,a.x[2]*s}};}
inline double RemapDot(RemapV3 a,RemapV3 b){return a.x[0]*b.x[0]+a.x[1]*b.x[1]+a.x[2]*b.x[2];}
inline RemapV3 RemapCross(RemapV3 a,RemapV3 b){
 return RemapV3{{a.x[1]*b.x[2]-a.x[2]*b.x[1],a.x[2]*b.x[0]-a.x[0]*b.x[2],a.x[0]*b.x[1]-a.x[1]*b.x[0]}};
}
inline double RemapLength(RemapV3 a){return std::sqrt(RemapDot(a,a));}
inline RemapV3 RemapProject(RemapV3 a,RemapV3 n){return RemapSub(a,RemapScale(n,RemapDot(a,n)));}
inline bool RemapBasis(const Vertex& source,RemapV3 e1,RemapV3 e2,RemapV3& u,RemapV3& v){
 RemapV3 n=RemapVec(source.normal);double len=RemapLength(n);
 if(!std::isfinite(len)||len<=1e-8)return false;
 n=RemapScale(n,1/len);u=RemapProject(e1,n);len=RemapLength(u);
 if(len<1e-10){u=RemapProject(e2,n);len=RemapLength(u);}
 if(len<1e-10){
  int k=0;for(int i=1;i<3;++i)if(std::fabs(n.x[i])<std::fabs(n.x[k]))k=i;
  RemapV3 axis={{0,0,0}};axis.x[k]=1;u=RemapProject(axis,n);len=RemapLength(u);
 }
 if(!std::isfinite(len)||len<1e-10)return false;
 u=RemapScale(u,1/len);v=RemapCross(n,u);if(RemapDot(v,e2)<0)v=RemapScale(v,-1);
 return true;
}
inline bool RemapBasisMatches(const float* value,RemapV3 expected){
 for(int k=0;k<3;++k)if(!std::isfinite(value[k])||std::fabs(value[k]-expected.x[k])>2e-6)return false;
 return true;
}
class HeadRemapAdmission {
 Part accepted;
 bool ready=false;
public:
 // Only the exact canonical corner order and tile layout produced by
 // bake-v78-head-remap.py are admitted. No general vertex-count relaxation.
 bool Admit(const Part& original,const Part& candidate){
  ready=false;
  if(original.header.material!=0||!ValidateResourcePart(original)||
     std::memcmp(candidate.header.magic,"XSV1",4)||candidate.header.material!=0||
     candidate.header.vertices!=1062||candidate.header.triangles!=354||
     candidate.vertices.size()!=1062||candidate.indices.size()!=1062)return false;
  for(const auto& v:original.vertices)for(float c:v.color)
   if(!std::isfinite(c)||c<0||c>1)return false;
  for(size_t face=0;face<354;++face){
   size_t base=face*3;
   const Vertex& a=original.vertices[original.indices[base]];
   const Vertex& b=original.vertices[original.indices[base+1]];
   const Vertex& c=original.vertices[original.indices[base+2]];
   RemapV3 e1=RemapSub(RemapVec(b.pos),RemapVec(a.pos)),e2=RemapSub(RemapVec(c.pos),RemapVec(a.pos));
   for(size_t k=0;k<3;++k){
    size_t i=base+k;const Vertex& old=original.vertices[original.indices[i]];const Vertex& now=candidate.vertices[i];
    if(candidate.indices[i]!=i||std::memcmp(now.pos,old.pos,sizeof(now.pos))||
       std::memcmp(now.normal,old.normal,sizeof(now.normal))||
       std::memcmp(now.weights,old.weights,sizeof(now.weights))||
       std::memcmp(now.joints,old.joints,sizeof(now.joints)))return false;
    for(float x:now.color)if(x!=1.f)return false;
    const float x=(static_cast<float>((face%19)*107)+4.5f+(k==1?98.f:0.f))/2048.f;
    const float y=(static_cast<float>((face/19)*107)+4.5f+(k==2?98.f:0.f))/2048.f;
    if(now.uv[0]!=x||now.uv[1]!=y)return false;
    RemapV3 u,v;if(!RemapBasis(old,e1,e2,u,v)||!RemapBasisMatches(now.u,u)||!RemapBasisMatches(now.v,v))return false;
   }
  }
  std::vector<LoadWeight> w;if(!MakeLoadWeights(candidate,63,w)||w.size()!=4248)return false;
  accepted=candidate;ready=true;return true;
 }
 const Part* Get()const{return ready?&accepted:nullptr;}
};
} // namespace XPZV78
