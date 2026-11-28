# R36HW F11 운동복 V27 — 비대칭 연속 드레이프

## 목표
제공된 이미지의 **대칭이 아닌 큰 외형 흐름**을 불투명 운동복의 *연속 표면 굴곡*으로 재해석합니다. 피부·노출 형상·이미지 텍스처를 사용하거나 복제하지 않습니다.

## V26 대비 변화
- 기존 직선형 홈을 **Z를 따라 부드럽게 이동하는 중심선**으로 교체합니다.
- 좌우 곡면은 높이/폭/상하 분포를 서로 다르게 계산합니다.
- 단일 V14 운동복 primitive 안에서 정점을 이동합니다(별도 메시/팬티형 패널 없음).
- 재질 18의 OPAQUE 속성, 색상, UV/노멀 아틀라스, 스킨/63관절을 유지합니다.
- 노멀맵의 반복 노이즈/가시를 새로 생성하지 않습니다.

## 생성 파라미터(감쇠 전)
| 항목 | 값 |
| --- | --- |
| 중앙 홈 입력 | -7.2mm |
| 가로 σ | 0.20 |
| 중앙선 U 좌표 | `0.07 - 0.17*v + 0.045*sin(1.6*v)*gauss(v,0.8)` |
| 좌측 완만한 굴곡 | +2.1mm |
| 우측 완만한 굴곡 | +3.35mm |
| 함수 클램프 | -6.5mm ~ +3.5mm |

이 수치들은 실측 정점 이동량이 아닙니다. 생성 후 `reports/build.json`의 `maxIndentMeters`/`maxRiseMeters`, `meanMoveMeters`, 왜곡 및 이음새 통계를 확인하세요.

## 실행
```bash
node experimental/xpz3d/f11/r36hw-athletic-v27-asymmetric-drape-20261129/source/build.cjs \
 experimental/xpz3d/f11/r36hw-athletic-v14-shoulder-20261129/output/R36HW_F11_ATHLETIC_SUIT_V14_SHOULDER.glb \
 experimental/xpz3d/f11/r36hw-n20-v10-nude-profile-20261129/output/R36HW_N20_V10_BODY_N19_CENTER.glb \
 experimental/xpz3d/f11/r36hw-athletic-v27-asymmetric-drape-20261129/output/R36HW_F11_ATHLETIC_SUIT_V27_ASYMMETRIC_DRAPE.glb
```

## 검증 경계
GitHub Actions 빌드·게시 성공은 파일과 수치적 메시 검사 완료를 의미합니다. 실제 F11 Viewer/S2 시각 일치는 **별도 미확인**으로 표시합니다.
