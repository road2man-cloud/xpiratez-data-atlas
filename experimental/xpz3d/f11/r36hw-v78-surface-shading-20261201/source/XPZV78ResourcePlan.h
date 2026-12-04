#pragma once
#include "XPZV78GeometryInput.h"
#include "XPZV78BindInput.h"

namespace XPZV78 {
// Resource-specific preflight, distinct from the already validated XSV1/XSB1
// input readers. Retain four consecutive records per vertex: the native
// ConvertWeights advances one vertex at a time, not to the supplied index.
struct LoadWeight { float weight; int vertex; int bone; };
inline bool MakeLoadWeights(const Part& part, unsigned boneCount,
                            std::vector<LoadWeight>& out) {
 if(boneCount!=63 || part.vertices.empty()) return false;
 std::vector<LoadWeight> result;
 result.reserve(part.vertices.size()*4);
 for(size_t i=0;i<part.vertices.size();++i) {
  const Vertex& v=part.vertices[i];
  float sum=0;
  for(int k=0;k<4;++k) {
   if(v.joints[k]>=boneCount || !std::isfinite(v.weights[k]) ||
      v.weights[k]<0 || v.weights[k]>1) return false;
   sum+=v.weights[k];
   result.push_back(LoadWeight{v.weights[k],static_cast<int>(i),v.joints[k]});
  }
  if(std::fabs(sum-1.f)>0.0001f)return false;
 }
 out.swap(result);return true;
}
// Do not allocate IDs here. Geometry ID must fit the low 16 bits so the
// engine's SPartKey encoding cannot alias part 1 with part 0.
inline bool GeometryResourceKeys(int geometryId, int& part0, int& part1) {
 if(geometryId<=0 || geometryId>65535)return false;
 part0=geometryId;part1=geometryId+65536;return true;
}
inline bool ReadResourceInputs(std::FILE* head,std::FILE* body,std::FILE* bind,
                               Part (&parts)[2],std::vector<BindBone>& bones) {
 Part p[2];std::vector<BindBone> b;
 if(!ReadPart(head,p[0])||!ReadPart(body,p[1])||!ReadBindInput(bind,b))return false;
 if(p[0].header.material!=0||p[1].header.material!=1||
    p[0].header.triangles!=354||p[1].header.triangles!=1746||
    p[0].header.vertices!=327||p[1].header.vertices!=1149)return false;
 std::vector<LoadWeight> w;
 if(!MakeLoadWeights(p[0],static_cast<unsigned>(b.size()),w)||
    !MakeLoadWeights(p[1],static_cast<unsigned>(b.size()),w))return false;
 parts[0]=std::move(p[0]);parts[1]=std::move(p[1]);bones.swap(b);return true;
}
} // namespace
