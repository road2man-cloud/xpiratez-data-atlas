# V78 — 약초사 복합 훈련 및 성장 순서 비교

부모 커밋: 89d57ae3bbfcda43d3c9a7b3abd645d8bde0fe7b.
원본 데이터 인덱스 커밋: 566a97aebcbe49c6a49d218d4571119b340d1d66.
캠페인 그래프: campaign-forward-tree-v40-herbalist-ready.json, 상태 489.
이전 그래프와 V77 단일 훈련 원장은 변경하지 않는다.

## 생산물

- campaign-career-v78-herbalist-comparison.json — 6,426,693 bytes, SHA-256 46c94ba96c6443cc1942c8ec55ee77486e45e1fbbf02546f701c506626e18ae5.
- campaign-career-v78-herbalist-catalog.json — 227,938 bytes, SHA-256 10734d9216fa50d95ba5c01cfc86c5071475d9b2746c0ced9c5a2a0bd2d7493b.
- tools/atlas-v78-herbalist-comparison.mjs — 기존 육성 실행기로 각 순서와 성장 배치를 실제 재생한다. 공통 192단계 캠페인 원장은 한 번만 저장하고, 각 성공 행에는 변환 후 상태 해시와 훈련 효과, 재료 소모 및 후속 행동을 보존한다.
- tools/build-atlas-v78-herbalist-catalog.mjs — 전체 원장에 대한 해시 참조를 가진 경량 그룹·순서 카탈로그를 생산한다.
- tools/atlas-v53-career-run.mjs — 명시적인 --herbalistComparison=1 모드 추가. 기존 모드는 유지.
- tools/check-v78-herbalist-comparison.mjs — 비교 결과/카탈로그 연결 및 비지배 그룹 검사.

## 탐색 범위와 결과

원본 인덱스에 명시된 변환 조건을 사용한다. 일반 캣걸 최저 출생 수치, 상태 489의 해금 연구, 약초사로 끝나는 서로 다른 훈련 ID 최대 다섯 개. 가능한 훈련은 약초의 길, 기본 총기 훈련, 완파의 기술, 고양이 전사에게 영광을!, 혈연중시. 계급 2 및 3이 필요한 행동에는 해당 계급까지 조건부 승급을 적용한다. 성장 없음 또는 단 한 번의 전투 성장 상한 도달을 첫 훈련 전, 각 훈련 사이, 최종 훈련 후에 각각 배치한다.

261개 순서, 1,631회 실행, 840회 성공, 791회 실패, 261개 성공 순서, 43개 고유 유효 능력치 벡터, 310개 고유 최종 상태 해시, 43개 비교 그룹, 29개 비지배 그룹. 실패는 사격 45 및 투척 40 부족 488회, 투척 40 부족 303회. 다섯 훈련을 모두 포함한 120개 순서에서 성공 360회, 실패 480회. 선언한 탐색 범위 내 모든 후보 실행 완료.

그룹은 최종 계급, 성장 가정, 비용, 회복일, 유효 능력치, 원시 수치 및 보너스가 동일한 결과를 묶는다. 순서별 결과와 실패 행은 삭제하지 않는다. 비지배 비교는 동일한 최종 계급 및 성장 가정 내에서 모든 유효 능력치는 크게, 명목 비용과 명목 회복일 합계는 작게 평가한다. 계급이나 성장의 실제 소요시간/비용을 임의로 숫자화하지 않는다. 각 그룹의 대표는 결정적 첫 성공 행이며 다른 성공 순서를 카탈로그에서 찾아볼 수 있다.

| 최종 계급 인덱스 | 성장 | 성공 | 그룹 | 비지배 |
|---:|---|---:|---:|---:|
| 0 | 없음 | 3 | 3 | 2 |
| 0 | 1회 | 23 | 4 | 4 |
| 2 | 없음 | 8 | 6 | 3 |
| 2 | 1회 | 102 | 4 | 4 |
| 3 | 없음 | 38 | 18 | 8 |
| 3 | 1회 | 666 | 8 | 8 |

## 중요한 순서 효과

H0008 기본 총기 훈련 → 약초의 길: 성장 없음, 용기 50, 마나 61.
H0016 약초의 길 → 기본 총기 훈련: 성장 없음, 용기 60, 마나 71.
둘 다 고용 포함 명목 비용 97,000, 회복일 합계 38일.
기존 변환 엔진의 lowerBoundAtMinStats 처리 및 약초사 병종의 최소 용기 60/마나 40이 반영된 차이다. 약초사 변환 자체는 이 최소치를 강제하지 않는다. 성공 원장의 훈련 단계에서 음수 유효 능력치 변화는 관찰되지 않았다. 이 결과는 현재 모델이며 실제 게임 실행 인증은 아니다.

## 주요 비교 결과

| 그룹 | 계급 | 성장 | 비용(고용 포함) | 회복일 합계 | 행동력 | 지구력 | 건강 | 근력 | 마나 |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| G0001 | 0 | 없음 | 92000 | 31 | 75 | 70 | 30 | 15 | 60 |
| G0006 | 0 | 없음 | 97000 | 38 | 75 | 70 | 30 | 15 | 71 |
| G0005 | 0 | 1회 | 97000 | 38 | 110 | 125 | 45 | 40 | 81 |
| G0013 | 0 | 1회 | 117000 | 68 | 111 | 126 | 45 | 41 | 81 |
| G0031 | 2 | 1회 | 127000 | 84 | 111 | 128 | 48 | 43 | 81 |
| G0019 | 3 | 1회 | 197000 | 38 | 110 | 125 | 45 | 40 | 96 |
| G0043 | 3 | 1회 | 227000 | 84 | 111 | 128 | 48 | 43 | 96 |

G0043는 3계급·성장 1회 시나리오 내의 모든 개별 능력치 최대를 동시에 달성한 그룹이다. 대표 H0793: 먼저 성장 → 완파의 기술 → 기본 총기 훈련 → 약초의 길 → 계급 2 및 고양이 전사에게 영광을! → 계급 3 및 혈연중시. 360개 실행이 같은 그룹을 구성한다. 최종 유효 능력치 TU111 / STA128 / HP48 / BRV100 / REA125 / FIR130 / THR90 / STR43 / PSI STR70 / PSI SKILL71 / MEL140 / MANA96. 마나 원시값 50, 보너스 +46. G0019는 마나 96을 위한 이 비교 범위의 최저 명목 비용 조합(기본 총기 훈련·약초의 길·혈연중시). 고용 비용 50,000 포함; 캠페인 연구/시설/물자 생산 비용 제외.

## 재현

Node.js와 js-yaml 및 기존 해시 고정 원본 룰셋/지도 파일이 필요하다. 아래 명령은 기존 DevSpace Bash에서 실행했다(출력명은 새 이름 사용 가능).

```bash
node tools/atlas-v53-career-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --careerOut=campaign-career-v78-herbalist-comparison.json --graph=campaign-forward-tree-v40-herbalist-ready.json --states=489 --herbalistComparison=1 --maxTrainings=5 --maxAttempts=2000 --financeMode=unlimited --forwardRecruitment=1 --forwardManufacture=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/build-atlas-v78-herbalist-catalog.mjs --input=campaign-career-v78-herbalist-comparison.json --out=campaign-career-v78-herbalist-catalog.json
node tools/check-v78-herbalist-comparison.mjs
```

## 다음 작업 및 한계

출생 벡터 다양화, 중간의 복수 성장 배치, 반복 허용 변환(혈연중시 포함)의 실제 규칙 및 횟수, 추가 연구/훈련 경로는 아직 탐색하지 않았다. 계급 인덱스 승급, 성장 상한 도달, 이전 캠페인 전투 회수 및 이벤트 결과는 모두 조건부 모델이다. 실제 전투, 전체 게임 실행, 자금 생존, 실제 달력, 전역 최댓값 및 사이트 배포는 완료되지 않았다. 기존 연구·생산 그래프와 V77 원장을 유지한다. 다음 단계는 이 경량 카탈로그를 읽는 약초사 육성 비교 화면 또는 복수 성장 배치를 상태 기반으로 압축하는 탐색기 생산이 적절하다.
