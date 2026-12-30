@AGENTS.md

# 보험과 분쟁 프로젝트 메모

- 서비스 이름은 2026-12-23에 "처음보험"에서 "보험과 분쟁"으로 바꿨어요(화면·`app.json`의 `name`·`src/ui/brand.tsx`의 `BRAND`). `app.json`의 `slug`와 GitHub 저장소 이름은 예전 그대로 `cheoeum-bohum`이에요(바꾸면 Expo 빌드·링크가 달라져요).

- 해외여행자보험 **분쟁 사례집** (DScover 학회 + 보험사 지원 포트폴리오, 출시 아님). 상품을 고르면 그 상품에서 자주 생기는 분쟁 사례를 보여주고, 확인한 뒤 가입 여부를 정하게 해요. 2026-12-30부터 내 조건에 가장 잘 맞는 상품 1개도 추천해요. 보험료 순위는 매기지 않아요. 상품 순서는 사용자가 고른 보장(`priorities`)의 확인된 값으로만 정해요(예시 값은 순서에 안 써요). 개요는 README.md.
- 기획 원본: claude.ai 디자인 캔버스 "여행자보험 비교 앱 프로토타입" (https://claude.ai/artifact/9eUUEAiBTvrqy3nN133PPQ). 2026-12-07에 목적을 '상품 추천'에서 '분쟁 사례집'으로 바꿔서, 디자인 토큰·말투만 프로토타입을 따르고 흐름·로직은 README가 기준이에요. 이전 추천 버전은 git 태그 `backup/recommend-v1`.
- 분쟁 사례·가입 결정 로직은 `src/core/`에만 둬요. React/RN import 금지. 바꾸면 `npm test`.
- 상품·약관·분쟁 사례 문구·상수는 `data/*.json`. 코드에 하드코딩하지 않아요.
- UI 문구는 친절한 "~해요" 말투. 이모지 대신 `src/ui/icons.tsx`의 선형 SVG 아이콘. 터치 영역 44px 이상.
- 상품은 `npm run fetch:products`(`scripts/fetch-products.mjs`)가 찾은 실제 상품이에요(`data/real-products.json`). 근거 문장이 출처 페이지와 맞는 값만 쓰고, 모르는 값은 파일에 `null`로 둬요. 앱이 다른 보험사의 확인된 값으로 채우고(`fillEstimates`) `estimated`에 적어요. 이 값은 화면에 꼭 "예시"라고 표시하고, 확인한 값처럼 쓰거나 JSON에 사실로 넣지 않아요. 가상 상품은 테스트용(`src/core/__tests__/fixtures/products.json`)이에요.
- 상품 안내 문구(`PRODUCT_NOTE`)는 2026-12-23에 사용자가 뺐어요. 대신 값마다 출처나 "예시 · 다른 보험사 참고"를 표시해요. 분쟁 사례가 나오는 화면에는 `CASE_NOTE`를 붙이고, 사례마다 "실제 분쟁 사례"(출처 있음) / "샘플 사례"를 표시해요.
- 앱을 열 때 한 번, `scripts/update-server.mjs`가 새로 반영할 상품 정보를 검색해요(`npm start`·`npm run web`이 같이 켜요) → `src/state/product-update.ts`. 계속 확인하는 실시간 방식은 쓰지 않아요. 키는 서버에만 있고 앱은 결과만 받아요. 서버가 없어도 앱이 돌아가야 해요.
- 실제 사례는 `npm run fetch:cases`(`scripts/fetch-cases.mjs`, Claude API)가 `data/real-cases.json`에 채워요. 사례를 지어내서 실제 사례로 넣지 않아요. API 키는 `.env.local`의 `ANTHROPIC_API_KEY`에만 두고, 앱 코드에서 읽거나 `EXPO_PUBLIC_`을 붙이지 않아요.
- 화면에는 짧은 요지(`data/briefs.json`)를 먼저 보여주고 긴 글은 "자세히"로 접어요. 원문을 바꾸면 `npm run build:briefs`를 다시 돌려요.
- 상품 추천은 `src/core/recommend.ts`에서만 정해요. 확인된 한도와 `config.json`의 `recommend` 비중만 쓰고, 보험료와 예시 값은 쓰지 않아요. AI가 고른 답은 `parseRecommendation`으로 근거 번호와 숫자를 확인한 문장만 보여줘요. 약관을 안 읽은 상품이면 화면에 그렇다고 적어요.
- 보장 금액은 추천하지 않고, 출처 있는 실제 금액(`data/travel-costs.json`)에 상품 한도가 닿는지만 알려줘요. 예시 한도는 견주지 않아요.
- 끝내기 전에: `npm run typecheck && npm run lint && npm test`.
