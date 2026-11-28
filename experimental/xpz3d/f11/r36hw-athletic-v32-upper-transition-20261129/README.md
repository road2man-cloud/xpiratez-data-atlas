# R36HW F11 Athletic V32 — Upper Transition Direct Sculpt

V31의 완성 GLB 메시를 읽고, 직접 선정한 전면 운동복 위치에 16개 조형 스트로크를 배치하여 350개의 변경 목표 절대 XYZ 좌표를 구웠습니다. V32 Node.js 제작기는 수학적 주름을 만들지 않고, 파일의 정점 좌표를 그대로 GLB에 적용합니다.

## 구현
- 입력 GLB: V31 `R36HW_F11_ATHLETIC_SUIT_V31_BAKED_VERTEX_SCULPT.glb`
- `data/vertex_overrides.json`: 350개 정점에 대한 절대 XYZ 교체값
- `source/build.cjs`: 정점 교체, UV 중복 정점 위치 일치 확인, 변경부 법선/탄젠트 업데이트
- `output/R36HW_F11_ATHLETIC_SUIT_V32_UPPER_TRANSITION.glb`: GitHub Actions 게시 GLB
- `reports/build.json`: 빌드 측정 보고서

## V31 대비
- 연속적인 중앙 주름의 **상부 연결부**와 좌우 볼륨의 고저 차이를 소폭 추가 개선
- 전면의 높은 Y 법선 영역으로 한정하고, 반대쪽 운동복 표면 및 외곽부는 그대로 보존
- 직접 조형 수정 최대 변위 약 0.75mm (빨간줄/돌기처럼 보이는 큰 변위 방지)
- V14 기반 황토색 불투명 운동복, 63관절, 단일 의복 구조와 컬러 변경 없음

원본 이미지와 정확한 시각적 유사도 및 Native S2 결과는 아직 판정되지 않았습니다. 빌드 성공 여부는 GLB와 보고서 실제 게시로만 판정합니다.
