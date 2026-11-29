# R36HW F11 V34 — Hand-Anchored Vertex Sculpt

## 실제 제작 방식
V33 GLB를 바탕으로 사타구니 주변 운동복의 **정점 39개를 직접 조형 기준점으로 선정**했습니다. 각 기준점의 상대 이동(mm)과 영향 반경(mm)을 별도로 지정한 다음, 원본 메시의 실제 엣지 연결 관계를 따라 주변 정점에 연결된 형태로 변위를 배분했습니다.

이 배분은 이미지나 수식형 주름 생성이 아니라 **개별 정점 ID 선택과 국소 메시 토폴로지**를 기반으로 하며, 결과는 `data/vertex_overrides.json`에 **690개 정점의 절대 XYZ 목표 위치**로 고정해 두었습니다. Node.js GLB 빌더는 완성된 좌표를 그대로 적용합니다.

## 기존 모델 보존
- 기준 모델: 게시된 V33 GLB (V14 황토색 운동복 계열)
- 기존 불투명 재질, 정점 색상, UV, 텍스처, 63관절 및 의복 primitive 유지
- 피부/노출 메시, 추가 패널, 허리띠 또는 팬티형 별도 메시 없음
- 중앙부의 비대칭 골과 좌우 완만한 드레이프의 연결성 개선
- 메시 전체 재구성이나 노멀맵 가시 아티팩트 사용하지 않음

## 프로젝트 파일
- `data/vertex_overrides.json`: 수동 선택 정점 ID 39개와 베이크된 정점 690개에 대한 절대 XYZ 좌표
- `source/build.cjs`: Node.js 좌표 직접 적용 빌더
- `output/R36HW_F11_ATHLETIC_SUIT_V34_ANCHOR_SCULPT.glb`: GitHub Actions 생성 및 게시 대상
- `reports/build.json`: 실제 빌드 수치
- `.github/workflows/xpz3d-r36hw-v34-anchor-sculpt.yml`: 자동 생성·배포

## 확인 범위
BLENDER/S2 조각 브러시와 렌더링을 직접 실행한 결과는 아닙니다. 실제 GLB에서 선택한 정점 ID와 연결 관계를 분석한 후 편집한 좌표 모델입니다. GitHub 빌드 성공과 F11/S2 시각적 수용은 구분합니다.
