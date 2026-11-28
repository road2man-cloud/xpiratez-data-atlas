# R36HW F11 Athletic V33 — Lateral Drape (Baked XYZ)

V32 완성 GLB에서 실제 정점 좌표를 읽고, 중앙 주름과 양쪽 곡면이 연결되는 부위를 대상으로 정점별 목표 좌표를 재작성했습니다.

## 작업 결과 및 데이터
- 기준: V32 `R36HW_F11_ATHLETIC_SUIT_V32_UPPER_TRANSITION.glb`
- 직접 수정 좌표: `data/vertex_overrides.json` (정점 ID + 절대 XYZ)
- 편집 방식: 15개의 수동 지정 국소 브러시 위치를 이용해 모델 정점의 목표 좌표를 구운 뒤, 생성기에는 좌표만 전달
- `source/build.cjs`: 기존 GLB에 개별 좌표 패치를 적용하고 표면 법선을 재계산하는 Node.js 빌더
- `output/R36HW_F11_ATHLETIC_SUIT_V33_LATERAL_DRAPE.glb`: GitHub Actions에서 생성 후 게시
- `reports/build.json`: 생성 모델의 실제 메시/변위 측정 기록

V14 운동복의 황토색 불투명 재질, 기존 관절/피부와 무관한 운동복 메시, 단일 의복 구조를 보존합니다. 추가 팬티·패널·피부 메시·노출 텍스처를 만들지 않습니다.

**범위:** Blender에서 실제 조각 브러시를 조작한 결과라고 주장하지 않습니다. GitHub Actions에서 생성 성공 여부와 S2 시각적 완성도를 구분합니다.
