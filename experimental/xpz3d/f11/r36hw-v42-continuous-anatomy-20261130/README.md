# R36HW F11 V42 — 연속 피부 골반 및 유두 조형 개선

V40을 직접 입력으로 삼아, V41에서 발생했던 사각형 골반 패치와 허벅지 틈을 완화하기 위한 별도 버전입니다. 기존 V40/V41은 덮어쓰지 않습니다.

## 실제 메시 변경
- `primitive 3`: 오래된 앞쪽 골반 V형 삼각형을 선별 제거하고 49×35 정점의 새 외음부 전면 피부를 같은 primitive에 연결합니다.
- 골반 표면의 너비를 높이에 따라 가변화해 위쪽은 좁게, 가운데는 넓게, 아래쪽은 허벅지에 가까운 모양으로 이어지게 합니다.
- 외음순·소음순·중앙 주름·상단 연결부는 서로 다른 곡면 강도와 색상으로 표현합니다.
- `primitive 2`: 가슴의 최전면 원본 삼각형을 탐색하여 유륜 고리와 유두 중심 정점을 표면 앞쪽에 배치합니다.
- 원래 JOINTS/WEIGHTS/UV를 이웃 스킨 정점에서 전달하며, 기존 스킨·63관절 유지. 별도 의복/생식기 primitive 추가 없음.

## 파일
- `source/build.cjs`: Node.js 국소 토폴로지 교체 생성기
- `source/render.cjs`: 실제 GLB PNG 렌더러
- `output/R36HW_F11_NUOGUANG_V42_CONTINUOUS_ANATOMY.glb`: 자동 빌드 GLB
- `reports/build.json`: 실제 제작 수치
- `captures/V42_FULL_FRONT.png`, `V42_FULL_OBLIQUE.png`, `V42_CHEST_FRONT.png`, `V42_PELVIS_FRONT.png`: 실제 GLB 캡처
- `V42_V40_COMPARE_VIEWER.html`: V40 대비 전신/가슴/골반 3D 시각 비교
- `.github/workflows/xpz3d-r36hw-v42-continuous-anatomy.yml`: GitHub Actions

## 확인 범위 및 잔여 위험
기존 상·하체가 여러 개 스킨 primitive로 분리되어 있으므로, 새 골반과 허벅지 사이의 연결은 별도 S2 포즈 검토가 필요합니다. 모델 자체는 성인 게임 캐릭터용 스타일라이즈드 해부학 조형이며 의학적 정답이 아닙니다. CPU 진단 렌더는 네이티브 S2 렌더가 아닙니다.

## 제작 결과 기록 (2026-11-30)
- 실제 GLB 빌드·렌더·게시: [GitHub Actions 성공](https://github.com/road2man-cloud/xpiratez-data-atlas/actions/runs/46291821035)
- 결과 파일: `output/R36HW_F11_NUOGUANG_V42_CONTINUOUS_ANATOMY.glb`
- 파일 크기: 2,720,268바이트; SHA-256 `7010611c25321d19c23405a16c8cdc15801d38940a690c65b216d090329bdef3`
- 전체 15,915삼각형, 관절 63개 유지, primitive 추가 없음
- 골반 기존 전면 4,145삼각형 제거 후 같은 primitive 내에서 새 전면 3,264삼각형 구성
- 가슴 피부 primitive에 유두/유륜 고리 2세트, 총 432삼각형 생성
- CPU 진단 PNG 제작 완료: `captures/V42_FULL_FRONT.png`, `captures/V42_CHEST_FRONT.png`, `captures/V42_PELVIS_FRONT.png`

### 시각적 자체 검토
- 유륜·유두의 전면 실루엣과 색 차이는 이전 V40·V41보다 식별하기 쉬워졌음
- 예전 V자형 긴 삼각형은 대폭 줄어듦
- **미완료:** 골반 패치 상단에 톱니형 경계가 남고 골반/허벅지 사이 이음새가 블록처럼 보여 목표 사진과 불일치함. 표면 교체만으로 다른 피부 primitive와 완전 용접되지 않았음
- 실제 S2 렌더·포즈·스키닝 품질 확인 미실시. 성공한 Actions 실행은 외형 최종 승인으로 보지 않음
