# V81 — 출생 벡터 및 상태 압축 성장 탐색

부모 커밋: e8c73d3252a38c547aa5d0f794417e29d5e95534.
원본 인덱스: 566a97aebcbe49c6a49d218d4571119b340d1d66.
V40 캠페인 상태 489 및 기존 조건부 공급/연구 경로 사용. V78~V80 산출물 보존.

## 실제 생산물

- campaign-career-v81-herbalist-birth-growth.json: 4,641,713 bytes, SHA-256 4c1f85dcff5a90a5b7f137c67147fd62423a376b79252725c48e6e38bb08aaa5.
- tools/atlas-v81-herbalist-birth-growth.mjs: 원본 출생 규칙과 해시를 확인하고 세 출생 표본의 훈련 및 성장 분기를 기존 캠페인 실행 게이트로 실제 실행하는 탐색기.
- public/soldiers/modern/campaign-start-birth-v1.js: 출생 시점에만 허용되는 소스 고정 중앙/최대 벡터 행동. 기존 최소 출생 게이트를 먼저 실행하며 기존 대원 능력치 수정은 허용하지 않음.
- campaign-start-gate-v1.js, atlas-v53-career-run.mjs: 신규 선택적 행동과 실행 모드 연결. 기존 최소 출생 및 다른 실행 모드 유지.
- public/soldiers/modern/herbalist-birth-v81.json: 225,103 bytes 경량 카탈로그.
- herbalist-birth.html, herbalist-birth.js: 출생 표본, 계급/성장/비지배 그룹 필터, 대표 경로 및 원시/보너스/유효 능력치 비교. 기존 herbalist-compare.html에 링크 추가.
- tools/build-v81-birth-public.mjs 및 check-v81-birth-growth.mjs, check-v81-birth-browser.mjs: 카탈로그 생산과 집중 검사.

## 출생 모델 근거

원본 Piratez.rul STR_SOLDIER_NEKOMIMI의 minStats와 maxStats를 확인했다. 원본 파일 SHA-256은 ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6. 전체 모드 룰 파일을 인덱스의 해시와 대조하고 대상 병종의 상속/중복 정의를 거부한다. OXCE 소스 아카이브 SHA-256 4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb, src/Savegame/Soldier.cpp 생성자: 정수 범위 RNG, 용기 10단위, 정신기술은 최소값 고정. 따라서 maxStats.psiSkill=10이어도 출생 최대 표본은 0이다. 중앙은 각 값의 내림 중앙 정수, 용기는 유효한 10단위로 내림한 값이며 확률적 평균이나 실제 RNG 표본이 아니다.

| 능력치 | min | mid | max |
|---|---:|---:|---:|
| tu |75|82|90|
| stamina |70|85|100|
| health |25|30|35|
| bravery |50|60|80|
| reactions |70|85|100|
| firing |45|62|80|
| throwing |40|50|60|
| strength |15|22|30|
| psiStrength |50|60|70|
| psiSkill |0|0|0|
| melee |60|75|90|
| mana |30|35|40|

## 탐색과 결과

현재 연구가 해금한 서로 다른 5개 훈련만 허용: 약초의 길, 기본 총기 훈련, 완파의 기술, 고양이 전사에게 영광을!, 혈연중시. 반복 혈연중시는 V80에서 별도로 처리했다. 각 출생 밴드의 모델 세계 상태 전체 해시와 유효 성장 횟수를 함께 키로 사용하고 정확히 같은 상태는 대표 경로만 보존한다. 실제 상태가 바뀌지 않는 성장 행동은 생략한다. 이 방식은 순열/성장 위치의 모든 이력을 열거하지 않으며 동등 경로 수를 실제 경우의 수로 해석하지 않는다. 각 변환은 기존 게이트를 통해 재료와 능력치 조건을 확인하고 부족한 최소 계급은 조건부 승급한다. 공통 캠페인 192행동은 재생 후 한 번 보관한다.

| 출생 | 방문 | 동일 상태 생략 | 효과 없는 성장 | 훈련 시도 | 실패 전이 | 약초사 결과 | 비교 그룹 |
|---|---:|---:|---:|---:|---:|---:|---:|
| min |391|64|325|454|65|310|43|
| mid |652|325|325|650|0|522|64|
| max |652|325|325|650|0|522|32|

합계 1695 방문, 1354 최종 약초사 상태, 139 비교 그룹, 107 고유 유효 능력치 벡터, 65 훈련 전이 실패, 714 중복 상태, 975 무효 성장 행동, 18 비교 시나리오. 실패는 최저 출생의 완파의 기술 사격/투척 조건 부족. 성장 상한 도달 최대 2회로 실행했으나 두 번째 유효 성장 결과는 없었다. 이는 현재 해금 훈련과 상한 도달 모델 범위에서의 결과이며 실제 전투 횟수와 무관하다. 최대 마나 96. 세 출생 표본 모두 성장 상한 도달 시 동일한 5개 훈련 최대 벡터 및 명목 비용 227000에 도달한다. 마나 96 최저 명목 비용 197000. 성장 없는 계급 3의 마나 최대값은 모두 87. 비용은 고용/훈련만 포함하며 실제 달력/경제를 모델링하지 않는다.

## 재현

기존 v.o2 원본 자산, 고정 인덱스와 Node.js/js-yaml 필요. 다른 출력명을 사용할 수 있다.

```sh
node tools/atlas-v53-career-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --careerOut=campaign-career-v81-herbalist-birth-growth.json --graph=campaign-forward-tree-v40-herbalist-ready.json --states=489 --herbalistBirthGrowth=1 --maxGrowth=2 --maxStates=25000 --financeMode=unlimited --forwardRecruitment=1 --forwardManufacture=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/build-v81-birth-public.mjs
node tools/build-v81-birth-public.mjs --check
node tools/check-v81-birth-growth.mjs
node tools/check-v81-birth-browser.mjs
```

## 검사 및 한계

신규 출생 게이트의 임의 벡터/기존 대원 변경 거부, 실제 변환 재료 영수증, V78 최저 출생 43개 비교 그룹 및 310개 최종 상태 해시 완전 일치, 웹 카탈로그 동일성 검사 통과. Edge headless 실제 브라우저에서 출생/계급/성장 필터, 대표 경로, 2회 유효 성장 빈 상태, 모바일 390px, 데이터 404 처리 통과. 기존 DevSpace Node.js 환경에서 실행, Python 실행 없음.

실제 게임 실행, 실제 승급·회수·전투 성장·정신훈련·자금·달력 인증, 전역 최대치 증명, 운영 사이트 배포, 전체 사이트 회귀/육안 디자인 검토는 미완료다. 3개 출생 표본으로 확률 분포 전체를 대표하지 않는다. 다수 전투에 따른 점진 성장과 정신기술 활성화는 현재 상한 도달 가정으로 대체되어 있다. 다음 단계에서는 부분 성장 목표/훈련 최소조건 도달과 정신기술 활성화의 명시적 조건을 분리하여 실제 육성 행동 모델 및 비교 데이터를 확장한다.
