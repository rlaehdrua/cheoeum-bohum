@AGENTS.md

# 처음보험 프로젝트 메모

- 해외여행자보험 **분쟁 사례집** (DScover 학회 + 보험사 지원 포트폴리오, 출시 아님). 상품을 고르면 그 상품에서 자주 생기는 분쟁 사례를 보여주고, 확인한 뒤 가입 여부를 정하게 해요. 가격 비교·추천 순위는 하지 않아요. 개요는 README.md.
- 기획 원본: claude.ai 디자인 캔버스 "여행자보험 비교 앱 프로토타입" (https://claude.ai/artifact/9eUUEAiBTvrqy3nN133PPQ). 2026-12-07에 목적을 '상품 추천'에서 '분쟁 사례집'으로 바꿔서, 디자인 토큰·말투만 프로토타입을 따르고 흐름·로직은 README가 기준이에요. 이전 추천 버전은 git 태그 `backup/recommend-v1`.
- 분쟁 사례·가입 결정 로직은 `src/core/`에만 둬요. React/RN import 금지. 바꾸면 `npm test`.
- 상품·약관·분쟁 사례 문구·상수는 `data/*.json`. 코드에 하드코딩하지 않아요.
- UI 문구는 친절한 "~해요" 말투. 이모지 대신 `src/ui/icons.tsx`의 선형 SVG 아이콘. 터치 영역 44px 이상.
- 상품은 `npm run fetch:products`(`scripts/fetch-products.mjs`)가 찾은 실제 상품이에요(`data/real-products.json`). 근거 문장이 출처 페이지와 맞는 값만 쓰고, 모르는 값은 `null`("확인 필요")로 둬요. 0이나 샘플 값으로 채우지 않고, 보험료도 지어내지 않아요. 가상 상품은 테스트용(`src/core/__tests__/fixtures/products.json`)이에요.
- 상품·약관 화면에는 `PRODUCT_NOTE`(출처, 확인 필요, 샘플 약관, 가입 권유 아님)를 유지해요. 첫 화면에는 붙이지 않아요. 분쟁 사례가 나오는 화면에는 `CASE_NOTE`를 붙이고, 사례마다 "실제 분쟁 사례"(출처 있음) / "샘플 사례"를 표시해요.
- 실제 사례는 `npm run fetch:cases`(`scripts/fetch-cases.mjs`, Claude API)가 `data/real-cases.json`에 채워요. 사례를 지어내서 실제 사례로 넣지 않아요. API 키는 `.env.local`의 `ANTHROPIC_API_KEY`에만 두고, 앱 코드에서 읽거나 `EXPO_PUBLIC_`을 붙이지 않아요.
- 끝내기 전에: `npm run typecheck && npm run lint && npm test`.
