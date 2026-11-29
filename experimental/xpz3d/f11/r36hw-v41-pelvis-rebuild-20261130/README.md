# R36HW F11 V41 — 외음부 전면 메시 재구성 / 유두 입체 조형

## 제작 의도
제공한 노출광 스프라이트와 골반 참조 이미지에 맞춰 N21 → V39 → V40의 실제 해부학 모델을 개선합니다. V39/V40에서 시각적으로 남았던 **반바지형 골반 패널의 급격한 V형 삼각형 아티팩트**를 해결하기 위해 단순 색조정과 스무딩에서 벗어나 기존 스킨 primitive 내부의 골반 전면 토폴로지를 재배분합니다.

## 직접 제작한 구조
- 기준: `R36HW_F11_NUOGUANG_V40_SPRITE_FINISH.glb`
- `primitive 3` 기존 골반 전면 삼각형 중 앞을 향하는 부분을 제거하고, 같은 primitive 안에 49×35 정점의 새 매끄러운 피부 표면을 생성합니다. 상하 경계와 좌우 표면을 완만하게 만들고, 외음순/소음순/중앙 주름/상단 연결부를 비대칭 입체 형태 및 피부 색상으로 구분합니다.
- `primitive 2` 기존 가슴 스킨 메시 내부에 좌우 각각 5개 동심 고리와 중심 정점을 추가해 유륜과 유두를 실질적으로 돌출시킵니다. 별도 메쉬 primitive나 의복 패널은 생성하지 않습니다.
- 새 정점의 원래 조인트/가중치/UV/색상을 원본 스킨 메시에서 전달하며, 63개 관절과 얼굴·헤어·사지 구조는 유지합니다.
- 누드 스킨용 material 15의 옛 노멀/베이스 텍스처 참조를 제거하고 vertex color를 유지해 오래된 의복형 텍스처가 표면을 지배하는 현상을 줄입니다.

## 산출물
- `source/build.cjs`: Node.js 메시 재구성 생성기
- `source/render.cjs`: 실제 V41 GLB CPU 진단 렌더러
- `output/R36HW_F11_NUOGUANG_V41_ANATOMY_REBUILD.glb`: 생성 GLB
- `reports/build.json`: 실제 추가/삭제 삼각형과 모델 SHA
- `captures/V41_FULL_FRONT.png`, `V41_FULL_OBLIQUE.png`, `V41_CHEST_FRONT.png`, `V41_PELVIS_FRONT.png`
- `V41_V40_COMPARE_VIEWER.html`: 실제 GLB 비교 뷰어
- `.github/workflows/xpz3d-r36hw-v41-pelvis-rebuild.yml`: 자동 빌드/게시

## 한계와 확인 상태
- 기존 primitive 내부에서 표면을 교체했지만, 새로운 골반 전면과 별도 허벅지 primitive의 경계는 네이티브 S2 자세변형에서 따로 확인해야 합니다.
- 2D 픽셀 스프라이트는 실제 3D 치수의 기준이 아닙니다.
- CPU 렌더링은 실제 GLB 기하를 사용하지만 네이티브 S2가 아닙니다.
- GLB 생성 성공과 시각적 목표 달성은 구분합니다.
