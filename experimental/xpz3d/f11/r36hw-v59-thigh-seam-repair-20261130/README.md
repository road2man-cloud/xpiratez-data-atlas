# R36HW F11 V59 — 허벅지 안쪽 경계 연속성 보정

V58에서 남아 있던 내측 허벅지의 수평 경계와 음영 단절을 대상으로, V58의 실제 GLB를 기준으로 국소 표면 연속성을 개선한다.

## 변경
- 동일 위치의 UV seam 정점을 그룹화해 양쪽이 같은 변위·색상 보정을 받게 한다.
- 실제 연결된 삼각형 이웃에서 위치·색상·법선의 국소 평균을 구한다.
- 표면 방향이 크게 다른 이웃은 혼합에서 제외한다.
- 내측 허벅지의 전면 띠에 한정해 원본 정점과 V55~V57에서 추가된 정점을 함께 완화한다.
- 각 면의 방향 및 면적을 기준으로 문제가 생기는 그룹만 감쇠하거나 고정한다.
- 정점 색상, 법선, 탄젠트를 같은 범위에서 함께 보정한다.
- 삼각형 인덱스·UV·스킨 가중치·63개 관절·원래 개구부는 유지한다.
- 투명 패널이나 추가 primitive를 만들지 않는다.

## 파일
- `source/build.cjs`: V58 → V59 seam continuity repair
- `source/package.cjs`: GLB 재패킹 및 V59 lineage report
- `source/render.cjs`: 실제 GLB 정적 렌더
- `output/R36HW_F11_V59_THIGH_SEAM_REPAIR.glb`
- `reports/sculpt.json`, `reports/build.json`
- `captures/`: 전신·골반 렌더
- `V59_V58_COMPARE_VIEWER.html`: V58/V59 실제 모델 비교

## 제한
이 보정은 S2 네이티브 포즈 렌더를 대체하지 않는다. 기존 색상 및 표면 연결에서 기인한 단절을 줄이는 작업이며, 완전히 새로운 고해상도 해부학 메시를 만드는 것은 아니다.
