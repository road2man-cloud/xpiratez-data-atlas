# R36HW F11 V36 — 국소 메시 복구 (직접 정점 조형)

## 제작 내용
V35 GLB에서 기존 운동복 모델의 실제 삼각형을 기준으로 주변 면 방향 변화가 큰 영역 35개를 식별했습니다. 각 면에서 기존 V35의 국소적 변형만 선택적으로 줄여, **51개 정점의 절대 XYZ 좌표**를 `data/vertex_overrides.json`에 기록했습니다.

- 기준 파일: `R36HW_F11_ATHLETIC_SUIT_V35_CONTOUR_FAIRING.glb`
- 수정량: 평균 약 0.203mm, 최대 약 0.511mm
- 비수정 영역: V35 원래 좌표 유지
- V34와 비교한 최소 면 법선 정렬도(좌표 산술 평가): 약 0.771 → 0.988
- 기존 V14 황토색 불투명 운동복의 재질/UV/관절 63개/단일 의복 패널 유지
- 별도 고간부 패널, 피부 메시, 팬티형 경계, 고주파 노멀 증폭 없음

## 구현
Node.js 빌더는 JSON의 `[vertexId,x,y,z]` 절대 XYZ 좌표를 V35 GLB에 직접 적용합니다. 주름을 만들어내는 파라미터 함수는 실행하지 않습니다.

- `source/build.cjs` — GLB 좌표 적용 및 법선 갱신
- `data/vertex_overrides.json` — 51개 직접 편집 좌표
- `output/R36HW_F11_ATHLETIC_SUIT_V36_CONTOUR_RETOUCH.glb` — Actions 빌드/게시 대상
- `reports/build.json` — 실제 모델 생성 측정 결과
- `.github/workflows/xpz3d-r36hw-v36-contour-retouch.yml` — 자동 제작/게시

**확인 경계:** 정점 좌표 산술 기반 평가와 GLB 자동 빌드 성공은 네이티브 S2 또는 F11 Viewer의 시각적 일치 평가를 대체하지 않습니다.
