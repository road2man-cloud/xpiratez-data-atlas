#pragma once
// XSV1 is a project interchange format, NOT an S2 serialized DB resource.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
namespace XPZV78 {
struct Vertex {
 float pos[3],normal[3],u[3],v[3],uv[2],weights[4];
 uint8_t joints[4];
 float color[4];
};
static_assert(sizeof(Vertex)==92,"XSV1 vertex ABI");
struct Header {char magic[4];uint32_t vertices,triangles,material;};
static_assert(sizeof(Header)==16,"XSV1 header ABI");
struct Part {Header header;std::vector<Vertex> vertices;std::vector<uint16_t> indices;};
inline bool ReadPart(std::FILE* file,Part& out){
 Part p{};
 if(!file||std::fread(&p.header,1,sizeof(Header),file)!=sizeof(Header))return false;
 const Header& h=p.header;
 if(std::memcmp(h.magic,"XSV1",4)||!h.vertices||h.vertices>65535||!h.triangles||h.triangles>2100||h.material>1)return false;
 p.vertices.resize(h.vertices);p.indices.resize(static_cast<size_t>(h.triangles)*3);
 if(std::fread(p.vertices.data(),sizeof(Vertex),p.vertices.size(),file)!=p.vertices.size())return false;
 if(std::fread(p.indices.data(),sizeof(uint16_t),p.indices.size(),file)!=p.indices.size())return false;
 if(std::fgetc(file)!=EOF||std::ferror(file))return false;
 for(const auto& v:p.vertices){
  for(float x:v.pos)if(!std::isfinite(x)||std::fabs(x)>=100.f)return false;
  for(const float* a:{v.normal,v.u,v.v})for(int k=0;k<3;++k)if(!std::isfinite(a[k])||std::fabs(a[k])>1.001f)return false;
  for(float x:v.uv)if(!std::isfinite(x)||std::fabs(x)>=15.9f)return false;
  float sum=0;
  for(int i=0;i<4;++i){
   if(!std::isfinite(v.weights[i])||v.weights[i]<0||v.weights[i]>1||v.joints[i]>=63)return false;
   if(!std::isfinite(v.color[i])||v.color[i]<0||v.color[i]>1)return false;
   sum+=v.weights[i];
  }
  if(std::fabs(sum-1.f)>0.0001f)return false;
 }
 for(uint16_t i:p.indices)if(i>=h.vertices)return false;
 out=std::move(p);return true;
}
} // namespace
