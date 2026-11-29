# R36HW F11 V45 — V38 연속 표면 기반 국소 세부 조형

## 목적

V44의 문제는 전체 메시를 2회 세분화해도 가슴 유두 중심에서 조형 표본이 1개 수준이었던 점이다. V45는 V38의 기하학을 기준으로 **저해상도 V44의 조형 변위를 제거한 뒤**, 가슴·골반 부위에 적응형 정점을 추가하고 국소 입체감을 다시 쓴다.

## 소스 계보

- V38: 실제 원본 연속 메시(3,257정점/5,832삼각형)를 읽는다.
- V44: 원본 의복 재질을 피부 재질로 교체한 GLB의 기존 구조, JOINTS/WEIGHTS, UV, 재질을 활용한다.
- V45: V38의 동일한 2단계 분할을 재구성해 원본 위치 `P0`를 복원한다. V44의 저해상도 입체 변위는 재사용하지 않고 새로 계산한다.
- N21, V39~V43의 골반 패치·피부 메시를 복사하지 않는다.

## 제작 방법

1. V38→V44 메쉬 정점/삼각형 순서 대응이 일치하지 않으면 빌드를 중지한다.
2. 가슴 양측과 앞쪽 골반만 추가 세분화한다. 나머지는 V44 수준을 유지한다.
3. 선택된 삼각형과 이웃 삼각형을 1/2/3개 엣지 패턴으로 분할해 T자형 연결 오류를 피한다.
4. 모든 새 정점에서 UV, 색, 스킨 관절 인덱스 및 가중치, 탄젠트를 보간한다.
5. 가슴과 골반 조형을 기존 원형 메시 위에 독립적으로 재작성한다.
6. 조형 강도는 전체 삼각형 방향이 유지되는 후보 중에서 선택한다.
7. 면적 가중 법선과 UV 중복 정점의 동일 좌표 그룹을 다시 일치시킨다.

## 산출물

- `source/build.cjs`: Node.js 조형 생성기
- `output/R36HW_F11_V45_LOCAL_ANATOMY.glb`: GitHub Actions 빌드 결과
- `reports/build.json`: 선택 영역, 분할 면수, 수정 정점 수, 조형 강도 실측
- `.github/workflows/xpz3d-r36hw-v45-local-detail.yml`: 실행 및 게시

## 실행

```bash
node experimental/xpz3d/f11/r36hw-v45-local-detail-20261130/source/build.cjs \
  experimental/xpz3d/f11/r36hw-athletic-v38-asymmetric-manual-sculpt-20261130/output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb \
  experimental/xpz3d/f11/r36hw-v44-v38-direct-skin-20261130/output/R36HW_F11_V44_V38_DIRECT_SKIN_ANATOMY.glb \
  experimental/xpz3d/f11/r36hw-v45-local-detail-20261130/output/R36HW_F11_V45_LOCAL_ANATOMY.glb
```

해당 모델은 게임용 성인 캐릭터 아트 제작용으로, 원본 스프라이트에서 실측되지 않은 해부학 수치를 주장하지 않는다. 네이티브 S2 외형과 애니메이션 품질은 아직 승인되지 않았다.
