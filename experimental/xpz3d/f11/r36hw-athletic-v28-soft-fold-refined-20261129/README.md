# R36HW F11 Athletic Suit V28 — Soft Fold Refined

## 목적
V27이 이미 GLB로 게시된 것을 기준으로, 불투명 V14 운동복의 단일 연속 표면 안에서 중앙의 완만한 곡선 주름과 비대칭 측면 드레이프를 개선한 실제 모델입니다. 별도의 팬티형 패널, 피부 메시, 이미지 텍스처 또는 고주파 노멀 전사는 없습니다.

## V27 대비 실제 소스 변경
- **중앙 곡선 조정**: 높이 Z에 따라 수평 위치가 연속적으로 변화하도록 `centerline(v)` 통일
- **골 폭 변화**: `sigma=clamp(0.215+0.032v,0.175,0.255)`; 높이별 굴곡 폭이 달라져 인공적인 직선 홈을 방지
- **좌우 곡면 비대칭**: 높이·위치·감쇠 폭을 개별 설정
- **곡률 높은 중앙 구간 정점 밀도 개선**: 추가 공간적 엣지 전파형 세분화 2회 (17mm / 11mm 목표), UV seam 위치를 고려
- V14의 동일한 원본 GLB/불투명 재질과 63관절, 색상을 사용

## 생성 파라미터
- 중앙 명목 골 깊이: -8.2mm
- 주변 명목 좌/우 높이: 2.55mm, 3.80mm
- 변위 상·하한(감쇠 전): -7.5mm ~ +4.0mm
- 생성기의 공간 감쇠 후 **실제** 최대 변위는 `reports/build.json`을 참조

## 자동 생성 및 공개
- GitHub Actions: `.github/workflows/xpz3d-r36hw-v28-soft-fold-refined.yml`
- GLB: `output/R36HW_F11_ATHLETIC_SUIT_V28_SOFT_FOLD_REFINED.glb`
- 모델 생성 보고서: `reports/build.json`
- 빌드 완료 여부와 GLB 존재는 따로 확인합니다.
- Native S2 렌더링 결과의 시각적 수용 여부는 별도 검토가 필요합니다.

## 실행
```sh
node experimental/xpz3d/f11/r36hw-athletic-v28-soft-fold-refined-20261129/source/build.cjs \
  experimental/xpz3d/f11/r36hw-athletic-v14-shoulder-20261129/output/R36HW_F11_ATHLETIC_SUIT_V14_SHOULDER.glb \
  experimental/xpz3d/f11/r36hw-n20-v10-nude-profile-20261129/output/R36HW_N20_V10_BODY_N19_CENTER.glb \
  experimental/xpz3d/f11/r36hw-athletic-v28-soft-fold-refined-20261129/output/R36HW_F11_ATHLETIC_SUIT_V28_SOFT_FOLD_REFINED.glb
```
