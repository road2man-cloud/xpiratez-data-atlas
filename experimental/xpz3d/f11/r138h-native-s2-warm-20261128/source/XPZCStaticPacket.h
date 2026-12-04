#pragma once
// Portable reader for the actual R138E/R138G XPZC v1/v2 static preview ABI.
// No engine dependencies. Parse completely before attaching any scene object.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <vector>
#include <utility>
namespace XPZ3DR138E {
struct PacketHeader { char magic[4]; uint32_t version,groups,triangles,reserved[4]; };
struct PartHeader { uint32_t kind,triangles,vertices,reserved; };
static_assert(sizeof(PacketHeader)==32,"R138E header ABI");
static_assert(sizeof(PartHeader)==16,"R138E group ABI");
struct StaticPart { PartHeader header; std::vector<float> xyz; };
struct StaticPacket { PacketHeader header; std::vector<StaticPart> parts; };
inline bool ReadStaticPacket(std::FILE* file, StaticPacket& out, const char*& reason) {
 StaticPacket candidate{};
 reason="R138E_PACKET_HEADER";
 if(!file || std::fread(&candidate.header,1,sizeof(PacketHeader),file)!=sizeof(PacketHeader))return false;
 const PacketHeader& h=candidate.header;
 if(std::memcmp(h.magic,"XPZC",4)||(h.version!=1&&h.version!=2)||h.groups<1||h.groups>48||h.triangles!=2100)return false;
 for(unsigned i=0;i<4;++i)if(h.reserved[i]!=0)return false;
 uint32_t sum=0;
 candidate.parts.reserve(h.groups);
 for(uint32_t i=0;i<h.groups;++i){
  StaticPart part{};
  reason="R138E_PACKET_GROUP";
  if(std::fread(&part.header,1,sizeof(PartHeader),file)!=sizeof(PartHeader))return false;
  const PartHeader& p=part.header;
  if(p.kind>5||p.triangles==0||p.triangles>h.triangles-sum||p.vertices!=p.triangles*3||p.vertices>15000)return false;
  if((h.version==1&&p.reserved!=0)||(h.version==2&&p.reserved>0xffffffu))return false;
  reason="R138E_PACKET_COORDINATES";
  part.xyz.resize(static_cast<size_t>(p.vertices)*3);
  if(std::fread(part.xyz.data(),sizeof(float),part.xyz.size(),file)!=part.xyz.size())return false;
  for(float v:part.xyz)if(!(v>-100.f&&v<100.f))return false;
  sum+=p.triangles;
  candidate.parts.push_back(std::move(part));
 }
 reason="R138E_PACKET_TOTAL";
 if(sum!=h.triangles)return false;
 reason="R138E_PACKET_TRAILING_DATA";
 if(std::fgetc(file)!=EOF||std::ferror(file))return false;
 out=std::move(candidate);
 reason=nullptr;
 return true;
}
} // namespace
