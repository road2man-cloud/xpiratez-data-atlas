# V80 — 혈연중시 반복 훈련 원장과 비교 화면

부모 커밋: d87954abf9f1efe3344154afd7ef30394beb81cf (V79).
데이터 인덱스: 566a97aebcbe49c6a49d218d4571119b340d1d66.
기존 V40 캠페인 상태 489, 동일 최소 출생 일반 캣걸 및 조건부 약초사 변환 경로를 사용한다. V77~V79 산출물은 변경하지 않는다(기존 V79 HTML의 진입 링크 추가만 예외).

## 실제 생산물

- campaign-career-v80-herbalist-nepotism-repeat.json: 2,027,279 bytes, SHA-256 aad107468df0e33e34cfb728e5bc5810df488fed7d04120f843a3def58964452.
- tools/atlas-v80-nepotism-repeat.mjs: 원본 해시 확인 후 기존 육성 엔진을 사용해 9개 고정 순서에서 혈연중시를 0~21회 실행한다. 공통 캠페인 192행동은 한 번만 저장한다. 각 시나리오에 실제 후속 행동, 변환 횟수, 회차별 원시/보너스/유효 마나, 비용 및 변환 재료 영수증을 기록한다.
- tools/atlas-v53-career-run.mjs: --herbalistRepeat=1 및 --maxRepeats 옵션 추가.
- public/soldiers/modern/herbalist-repeat-v80.json: 139,191 bytes, 전체 원장을 읽지 않는 경량 카탈로그.
- public/soldiers/modern/herbalist-repeat.html / herbalist-repeat.js: 9개 순서 선택, 횟수별 마나 및 명목 비용 비교, 12종 원시/보너스/유효 능력치 조회, 로딩 오류 처리.
- 기존 herbalist-compare.html: V80 링크 추가.
- tools/build-v80-repeat-public.mjs, tools/check-v80-repeat.mjs, tools/check-v80-repeat-browser.mjs: 데이터 생성과 검증 및 브라우저 검사.

## 원본 근거

Piratez_Transformations.rul SHA-256 de399e11b6eb17fc2b40c7c6f1a823063d497991ef50a83800dd5ceb8e55b6ba. 원본 STR_NEPOTISM은 자체 ID를 forbiddenPreviousTransformations에 포함하지 않는다. 금지 이력은 STR_BRIDES_TO_THE_QUEEN, STR_SUN_WARRIORS_TRAINING, STR_JUDICAL_EDUCATION, STR_PERSON_OF_CULTURE_TRAINING. minRank 3, cost 100000, recoveryTime 0, flatOverallStatChange.mana 1, lowerBoundAtMinStats true, upperBoundAtStatCaps true, upperBoundAtMaxStats false. 재료 요구 없음. 일반 캣걸과 약초사 모두 허용한다.

Piratez_Bonuses.rul SHA-256 8566d58e82482a948bf2d5bc89651e7a82c852b6583ca94de10f3f8f94e85f23. STR_NEPOTISM의 stats.mana 15. Piratez.rul SHA-256 ac42ed92d3f86f8414e5a1451dc207b0f3eee9e15bac0b949e93371e172b32f6. 관련 연구는 STR_LOOT_DISTRIBUTION에 의존한다.

보존 OXCE 엔진 아카이브 SHA-256 4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb. src/Savegame/Soldier.cpp의 변환 가능 여부 판정은 필수 및 금지 과거 변환을 확인한다. Soldier::transform은 변환 이력 및 transformationBonuses 횟수를 증가시킨다. Soldier::getBonuses는 bonus 이름별로 규칙을 한 번씩 캐시에 넣으며 횟수만큼 반복 삽입하지 않는다. Soldier::prepareStatsWithBonuses는 캐시 규칙의 stats를 한 번씩 합산한다. Soldier::calculateStatChanges는 원시 변화량과 병종 최소값 및 statCaps를 반영한다. 따라서 반복 적용 횟수는 저장되지만 동일 +15 보너스가 횟수만큼 쌓이지 않는다. 기존 eligibility.js의 bonusStats도 이미 ID 집합을 사용하므로 전역 보너스 계산을 수정하지 않았다. 이 엔진 소스 확인은 실제 게임 바이너리 실행 인증이 아니다.

## 생산 결과

198회 실행, 198회 성공, 실패 0회. 각 순서의 0~21회를 모두 재생했다. 이 범위의 마나 최대치는 96.

| 순서 | 최대 마나 | 최초 도달 반복 횟수 | 고용/훈련 명목 비용 |
|---|---:|---:|---:|
| 약초사 → 혈연중시 | 95 | 11 | 1192000 |
| 혈연중시 → 약초사 | 95 | 20 | 2092000 |
| 약초사 → 총기 → 혈연중시 | 96 | 10 | 1097000 |
| 총기 → 약초사 → 혈연중시 | 96 | 11 | 1197000 |
| 혈연중시 → 약초사 → 총기 | 96 | 20 | 2097000 |
| 성장 → 약초사 → 혈연중시 | 95 | 1 | 192000 |
| 성장 → 총기 → 약초사 → 혈연중시 | 96 | 1 | 197000 |
| 성장 → 완파 → 총기 → 약초사 → 고양이 전사 → 혈연중시 | 96 | 1 | 227000 |
| 약초사 → 혈연중시 → 성장 | 95 | 1 | 192000 |

원시 마나 상한은 두 병종 모두 50. 약초사 최소 마나 40, 일반 캣걸 최소 30. 성장하지 않은 최저 출생 대원은 약초사 변환 직후 원시 30 / 보너스 30이다. 약초사 이후 최초 혈연중시는 최소값 보정으로 원시 40 / 보너스 45 / 유효 85, 두 번째 원시 41 / 보너스 45 / 유효 86이다. 11회부터 유효 95. 총기 훈련을 약초사 뒤에 적용하면 먼저 원시 40 및 보너스 31이 되어 혈연중시 10회로 96에 도달한다. 성장 완료 경로에서 1회 추가만으로 96이 되며 이후 반복은 비용만 증가한다. 원시 마나 50 + 약초사 30 + 기본 총기 1 + 혈연중시 15 = 96. 순서상 명목 비용 차이 900000은 전투 성장 자체의 시간/비용을 고려한 경제적 우위 증명이 아니다.

## 재현

기존 v.o2 원본, 바이너리 지도 및 해시 고정 소스, Node.js와 js-yaml 필요. 새 출력명을 사용할 수 있다.

```sh
node tools/atlas-v53-career-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --careerOut=campaign-career-v80-herbalist-nepotism-repeat.json --graph=campaign-forward-tree-v40-herbalist-ready.json --states=489 --herbalistRepeat=1 --maxRepeats=21 --financeMode=unlimited --forwardRecruitment=1 --forwardManufacture=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/build-v80-repeat-public.mjs
node tools/build-v80-repeat-public.mjs --check
node tools/check-v80-repeat.mjs
node tools/check-v80-repeat-browser.mjs
```

브라우저 검사는 playwright-core 및 Chromium/Edge 필요. CHROME_PATH로 실행 파일 지정 가능. 이번에는 격리 DevSpace에서 기존 프로젝트 node_modules를 참조하고 Edge headless 검사를 실행했다. V80 원장, 웹용 동일성, 링크, 9개 순서, 22개 횟수, 마나 및 비용 변화, 12종 상세, 390px 화면 가로 넘침, HTTP 404 처리 검사 통과. 새 Python 실행 없음.

## 한계와 다음 단계

실제 승급, 전투 성장 및 기존 캠페인의 전투 회수 조건을 가정한다. 자금 무제한, 실제 급여/시간/전투 성장 비용 및 게임 실행 인증 없음. 21회는 탐색 범위이지 원본 반복 상한이 아니다. 9개 순서만 실행했고 전체 반복 순열 및 여러 성장 배치를 완전 탐색하지 않았다. 전역 최대 마나/능력치라는 결론은 내리지 않는다. 운영 사이트 배포, 전체 사이트 회귀, 시각 디자인 검토 미실행. 다음은 다양한 출생 벡터와 복수 성장 위치를 실제 실행 상태에 따라 압축하는 탐색기를 생산하는 것이 적절하다.
