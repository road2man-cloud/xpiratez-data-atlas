# X-Piratez F11 — R36HW V39 노출광 해부학 조형

## 목표 및 참고
사용자가 제공한 `body500_F11_pir.gif`의 노출광 전신 실루엣과 `image.png`의 골반 표면 굴곡을 조형 참고로 사용합니다. 성인 캐릭터의 유륜·유두 및 외음부를 **실제 메시의 정점 굴곡과 표면 색상**으로 표현합니다. 참고 이미지의 각도·압축 상태 때문에 정량적 깊이나 치수를 확정할 수 없으므로 추정 치수를 별도 기록합니다.

## 기준 모델 선택
- **V38 운동복 GLB**는 사용자에게 제시된 최신 모델이지만, 피부/신체 메시가 아닌 의복 primitive의 형태 변경에 집중되어 있습니다.
- 누드 기준은 [N21](../r36hw-n21-center-surface-20261129/README.md)이며, N21은 N19 외부 골반과 N20의 신체 라인을 포함합니다.
- 따라서 이 작업은 **N21 피부 메시를 직접 세분화하고 조형**합니다. V38의 불투명 운동복 primitive를 피부색으로 바꾸거나 그대로 복제하지 않습니다.
- 얼굴, 머리, 표정 및 63개 관절 구조는 원본을 유지합니다.

## 직접 조형한 메시
- `primitive 2`: 가슴과 가슴 앞면의 실제 기존 스킨 메시
- `primitive 3`: 골반 중앙의 기존 스킨 메시
- `primitive 6`: 몸통/사지 연결 스킨 메시
- 각 대상 primitive는 기존 삼각형을 2회 세분화(삼각형 16배)하여 정점 표현력을 높입니다. 연결된 각 삼각형의 UV와 색상, JOINTS/WEIGHTS도 함께 보간합니다.
- 가슴: 좌우 비대칭 유륜과 유두, 둥근 유방의 전면 볼륨, 유륜 색채 변화
- 골반: 좌우 외음순/소음순의 연속 곡면, 중앙 주름과 상단 이행부, 색채 음영
- 두 부위 모두 원본 스킨 표면의 정점을 조정합니다. 추가 메시/패널 형태로 덧붙이지 않습니다.

## 파일
- `source/inspect.cjs`: N21과 V38 스킨 메시 구조 실측
- `reports/inspect.json`: 기존 메시별 삼각형/정점 수와 국소 좌표
- `source/build.cjs`: Node.js V39 해부학 스킨 조형기
- `source/render.cjs`: 실제 GLB 메시를 소프트웨어로 그린 진단용 CPU 렌더러
- `output/R36HW_F11_NUOGUANG_V39_ANATOMY.glb`: GitHub Actions에서 생성할 3D 파일
- `reports/build.json`: 실제 생성 및 모델 보존 통계
- `captures/V39_FULL_FRONT.png`, `captures/V39_FULL_OBLIQUE.png`, `captures/V39_CHEST_FRONT.png`, `captures/V39_PELVIS_FRONT.png`: 생성 모델 시각 참조
- `.github/workflows/xpz3d-r36hw-v39-anatomy.yml`: Node.js 빌드 및 게시

## 주의할 점
1. N21 원본의 V자형 의복 유래 골반 토폴로지 문제는 이 버전에서도 일부 남을 수 있습니다. 표면 세분화가 그 구조를 자동으로 삭제하지는 않습니다.
2. GLB 생성 성공과 S2 게임 엔진/애니메이션에서의 성공은 별도로 확인해야 합니다.
3. CPU 진단 PNG는 N21 계열의 바인드 포즈와 vertex color만 렌더하며, S2 네이티브 텍스처·셰이더·스키닝 동작을 완전히 재현하지 않습니다.
4. 메시의 가슴/외음부 조형은 캐릭터 아트용이며, 의학적 치수나 실제 인체의 정답을 주장하지 않습니다.

## 실물 GLB 비교 뷰어
`V39_N21_COMPARE_VIEWER.html`은 V39와 N21 GLB를 직접 로딩합니다. 전신/가슴/골반 프리셋과 와이어프레임을 제공하며 Three.js CDN을 사용합니다. GitHub Pages 또는 HTTP 환경에서 사용해야 합니다.
