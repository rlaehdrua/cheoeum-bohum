// 보험과 분쟁 도메인 타입. UI·React와 무관한 순수 데이터 모양이에요.
// 단위는 data/real-products.json 의 _meta.units 를 따라요.

export type TierKey = 'basic' | 'standard' | 'premium';
export type RegionKey = 'asia' | 'europe' | 'americas';
export type PriorityKey = 'phone' | 'medical' | 'delay' | 'liability' | 'repat' | 'domestic';
export type ActivityKey = 'ski' | 'scuba' | 'sky';
export type Silson = 'yes' | 'no' | 'unknown';

/** null 은 "아직 확인하지 못했어요"라는 뜻이에요. 0(보장 없음)과 달라요. */
export interface Product {
  id: string;
  co: string;
  name: string;
  tier: TierKey | null;
  /** 원. 아시아·7일·30세 미만 기준 */
  base: number | null;
  /** 만 원 */
  medical: number | null;
  /** 만 원 */
  baggage: number | null;
  /** 원 */
  deduct: number | null;
  /** 만 원 */
  liability: number | null;
  /** 만 원 */
  delay: number | null;
  /** 의료 후송, 만 원 */
  repat: number | null;
  /** 일 */
  maxDays: number | null;
  /** 국내 의료비 보장(특약 포함) 여부 */
  domestic: boolean | null;
  covers: ActivityKey[] | null;
  oneLine: string;
  /** 상품 정보를 확인한 페이지 */
  source?: ProductSource;
  /** 가입하러 가는 보험사 공식 페이지 */
  join?: JoinLink;
  /** 값마다 확인한 곳 (예: 보험사 공식 페이지) */
  factSources?: Partial<Record<ProductFactKey, string>>;
  /** 확인하지 못해 다른 보험사 값을 참고해 채운 항목. 화면에 꼭 "예시"라고 표시해요. */
  estimated?: ProductFactKey[];
}

/** 보험사 공식 페이지. product 가 false 면 상품 페이지를 못 찾아 홈페이지예요. */
export interface JoinLink {
  url: string;
  product: boolean;
}

export interface ProductSource {
  /** 보험사 공식 페이지 / 제휴 판매 페이지 / 언론 보도 */
  label: string;
  url: string;
  /** 확인한 날 YYYY-MM-DD */
  checkedAt: string;
}

/** data/real-products.json 에서 근거 문장을 확인한 값 하나 */
export interface ProductFact {
  value: number;
  quote: string;
  url: string;
  source?: string;
}

export type ProductFactKey =
  | 'medical'
  | 'baggage'
  | 'deduct'
  | 'liability'
  | 'delay'
  | 'repat'
  | 'maxDays'
  | 'premium'
  | 'domestic';

/** data/real-products.json 의 한 항목. scripts/fetch-products.mjs 가 채워요. */
export interface RealProduct {
  status: 'found' | 'not_found';
  co?: string;
  name?: string;
  /** 고른 플랜. 없으면 빈 문자열 */
  plan?: string;
  oneLine?: string;
  source?: string;
  url?: string;
  facts?: Record<ProductFactKey, ProductFact | null>;
  fetchedAt?: string;
}

/** data/real-products.json 전체. 업데이트 서버(scripts/update-server.mjs)도 같은 모양으로 보내요. */
export interface ProductsFile {
  _meta: {
    insurers: { id: string; join?: JoinLink }[];
    /** 출처 종류 → 화면에 보이는 이름 */
    sources: Record<string, string>;
    fetchedAt?: string;
  };
  products: Record<string, RealProduct | undefined>;
}

/** 조항을 확인한 약관 문서 */
export interface ClauseDoc {
  co: string;
  title: string;
  edition: string;
  url: string;
}

export interface Clause {
  title: string;
  /** 약관을 쉬운 말로 풀어 쓴 요지. 원문 문장이 아니에요. */
  text: string;
  /** 어느 약관의 어느 조항인지. doc 은 보험사 id, pages 는 PDF 쪽수예요. */
  refs: { doc: string; article: string; pages: number[] }[];
}

/** 여행지에서 생길 수 있는 위험 하나. data/travel-risks.json */
export interface TravelRisk {
  title: string;
  what: string;
  advice: string;
  /** 특히 조심할 사람·계절·활동. 자료에 없으면 빈 문자열 */
  who: string;
  /** 관련 있는 보장. 보장과 바로 이어지지 않으면 null */
  cover: PriorityKey | null;
  /** 이어지는 분쟁 유형 id */
  dispute: string | null;
  sources: { publisher: string; date: string; url: string; quote: string }[];
}

export interface Country {
  key: string;
  label: string;
  region: RegionKey;
  /** 외교부 해외안전여행의 나라 페이지 */
  advisory: string;
  checkedAt: string;
  risks: TravelRisk[];
}

/** 실제로 든 금액 하나. data/travel-costs.json */
export interface TravelCost {
  cover: Exclude<PriorityKey, 'domestic'>;
  /** common 흔한 경우, serious 큰 경우. 화면 이름은 taxonomy 의 costLabels */
  scale: 'common' | 'serious';
  situation: string;
  /** 만 원 (환율은 파일의 ratesAt 기준) */
  min: number;
  max: number;
  /** 원문 통화 금액 */
  original: string;
  per: 'total' | 'visit' | 'day' | 'item';
  kind: 'actual_case' | 'official_estimate' | 'price_list' | 'statistic';
  /** 기준 연도. 모르면 빈 문자열 */
  year: string;
  source: { publisher: string; date: string; url: string; quote: string };
}

export interface TravelCosts {
  _meta: { ratesAt: string; checkedAt: string };
  common: TravelCost[];
  countries: Record<string, TravelCost[]>;
}

/** 약관 전문에서 뽑은 조건 하나. data/terms-points.json (scripts/analyze-terms.mjs) */
export interface TermsPoint {
  cover: PriorityKey;
  /** plus 유리한 조건, limit 줄거나 까다로운 조건, exclude 보상하지 않는 것 */
  kind: 'plus' | 'limit' | 'exclude';
  /** 특히 누구에게 중요한지 */
  when: 'all' | 'long' | 'silson' | 'leisure';
  text: string;
  article: string;
  /** 약관 PDF 쪽수 */
  page: number;
}

export interface Labeled<K extends string> {
  key: K;
  label: string;
}

/** 가장 챙기고 싶은 보장 선택지 (data/taxonomy.json) */
export interface Priority extends Labeled<PriorityKey> {
  /** 카드에 붙는 짧은 이름 */
  short: string;
  /** 비교할 상품 값 */
  fact: Exclude<ProductFactKey, 'premium' | 'maxDays' | 'deduct'>;
  /** 실제 금액 두 단계의 이름 [흔한 경우, 큰 경우] */
  costLabels?: [string, string];
  /** 고르면 함께 보여줄 주의할 점 */
  note?: string;
}

export interface Tier extends Labeled<TierKey> {
  desc: string;
}

// ── 규칙(JSON) ────────────────────────────────────────────

export type CompareOp = 'gt' | 'lt' | 'eq' | 'ne' | 'nonEmpty' | 'empty';

export type Condition =
  | { product: string; op: CompareOp; value?: unknown }
  | { user: string; op: CompareOp; value?: unknown }
  | { all: Condition[] };

export interface TextPart {
  if?: Condition;
  text: string;
}

export type Outcome = 'denied' | 'partial' | 'paid';

/** 분쟁 사례 규칙. 사례 문구는 샘플이에요 (실제 분쟁조정 결정이 아니에요). */
export interface DisputeRule {
  id: string;
  /** 분쟁 유형 (휴대품, 해외 의료비 …) */
  category: string;
  /** 목록에 보이는 짧은 이름 (data/rules.json) */
  keyword: string;
  title: string;
  clause: string;
  outcome: Outcome;
  /** 이 상품에서 생길 수 있는 분쟁일 때만 보여줘요 */
  showIf?: Condition;
  /** 내 조건에서 특히 생기기 쉬운지 */
  hotIf?: Condition;
  /** 무슨 일이 있었는지 */
  story: string;
  /** 고객 주장 */
  customer: string;
  /** 보험사 판단 */
  insurer: TextPart[];
  /** 이 상품이라면 */
  here: TextPart[];
  /** showIf 에 쓰인 상품 값을 확인하지 못했을 때 here 대신 쓰는 문장. 없으면 그 사례를 보여주지 않아요. */
  unknown?: TextPart[];
  /** 가입 전 확인 문장 (가입 결정 체크리스트) */
  check: string;
  /** 실제 사례를 찾을 때 쓰는 검색 힌트 (scripts/fetch-cases.mjs) */
  search?: string;
}

/** 실제 분쟁 사례의 출처 */
export interface CaseSource {
  /** 발행 기관 (예: 금융감독원) */
  publisher: string;
  title: string;
  /** 사건번호·결정번호. 없으면 빈 문자열 */
  caseNo: string;
  /** YYYY-MM-DD 또는 YYYY-MM. 모르면 빈 문자열 */
  date: string;
  url: string;
}

/** data/real-cases.json 의 한 항목. scripts/fetch-cases.mjs 가 채워요. */
export interface RealCase {
  status: 'found' | 'not_found';
  /** 출처 URL이 실제로 있는지 확인됐는지 */
  verified?: boolean;
  confidence?: 'high' | 'medium' | 'low';
  headline?: string;
  story?: string;
  customer?: string;
  insurer?: string;
  outcome?: Outcome;
  source?: CaseSource;
  note?: string;
}

export interface WarningRule {
  id: string;
  text: string;
  if?: Condition;
}

export interface Config {
  links: {
    /** 내보험찾아줌 (생명·손해보험협회) */
    myInsurance: string;
  };
  /** 오래 머무는 여행: 이 일수를 넘으면 의료 후송 보장을 확인해요 */
  longStay: {
    overDays: number;
    /** 권장 의료 후송 보장, 만 원 */
    minRepat: number;
  };
  /** 보장 금액 견주기 */
  coverage: {
    /** 휴대품 1개당 한도, 만 원 (AXA·카카오페이 약관) */
    itemCap: number;
  };
  /** 상품 1개 추천 */
  recommend: {
    /** 보장을 얼마나 중요하게 볼지: 고른 보장, 여행지 위험과 이어지는 보장, 해외 의료비, 나머지 */
    weights: { chosen: number; risk: number; medical: number; base: number };
    /** 이 일수를 넘으면 오래 머무는 여행의 약관 조건을 봐요 */
    longDays: number;
    /** 상품 안내에서 확인한 가입 나이 (상품 id → 만 나이) */
    minAge: Record<string, number | undefined>;
  };
  premium: {
    regionFactor: Record<RegionKey, number>;
    dayIntercept: number;
    daySlope: number;
    baseDays: number;
    ageCutoff: number;
    ageFactor: number;
    roundTo: number;
    /** 공시 보험료의 기준 조건. 공시 값을 이 조건의 보험료로 보고 base 를 거꾸로 구해요. */
    reference: { age: number; region: RegionKey; days: number };
  };
}

/** 코어가 쓰는 모든 데이터. JSON 파일을 그대로 담아요. */
export interface Dataset {
  products: Product[];
  clauses: Record<string, Clause>;
  clauseDocs: Record<string, ClauseDoc>;
  disputes: DisputeRule[];
  /** 분쟁 사례 id → 실제 사례. 없는 유형은 샘플 문구를 써요. */
  realCases: Record<string, RealCase>;
  warnings: WarningRule[];
  activities: Labeled<ActivityKey>[];
  regions: Labeled<RegionKey>[];
  /** 위험 정보가 있는 여행지 */
  countries: Country[];
  costs: TravelCosts;
  /** 상품 id → 약관에서 뽑은 조건. 약관 전문을 읽은 상품만 있어요. */
  terms: Record<string, TermsPoint[] | undefined>;
  /** 묶음 → id → 짧은 요지 */
  briefs: Record<string, Record<string, Record<string, string>>>;
  priorities: Priority[];
  tiers: Tier[];
  outcomes: Labeled<Outcome>[];
  config: Config;
}

// ── 입력·출력 ─────────────────────────────────────────────

export interface UserInput {
  age: number;
  region: RegionKey;
  /** 고른 나라(Country.key). 고르지 않아도 돼요. */
  country?: string | null;
  days: number;
  silson: Silson;
  /** 가장 챙기고 싶은 보장. 고르면 그 보장이 큰 상품부터 보여줘요. */
  priorities: PriorityKey[];
}

export interface PricedProduct extends Product {
  /** 참고 보험료, 원. 모르면 null */
  price: number | null;
}

/** 한 상품에서 생길 수 있는 분쟁 사례 (문장 템플릿을 채운 결과) */
export interface DisputeCase {
  id: string;
  category: string;
  /** 목록에 보이는 짧은 이름 (data/rules.json) */
  keyword: string;
  title: string;
  outcome: Outcome;
  outcomeLabel: string;
  story: string;
  customer: string;
  insurer: string;
  here: string;
  check: string;
  clauseId: string;
  /** 실제 분쟁 사례면 출처가 있어요. 없으면 샘플 사례예요. */
  source?: CaseSource;
  /** 내 조건에서 특히 생기기 쉬운지 (주황 강조, 맨 위) */
  hot: boolean;
  /** 내 상황(AI)이나 여행지 위험 때문에 이 사례를 맨 위에 올린 이유 */
  why?: string;
  /** 이유가 고른 나라의 위험에서 왔으면 'country' */
  whyFrom?: 'country';
}

/** 상품 고르기 화면의 한 줄 */
export interface ProductEntry {
  product: PricedProduct;
  cases: DisputeCase[];
  /** 내 조건과 안 맞는 점 (기간·의료 후송) */
  issues: string[];
  warnings: string[];
  /** 고른 보장마다 이 상품의 값 (카드에 보여줘요) */
  matches: PriorityMatch[];
}

export interface PriorityMatch {
  key: PriorityKey;
  label: string;
  value: string;
  /** 확인하지 못해 다른 보험사를 참고한 값이에요. 순서에는 쓰지 않아요. */
  estimated: boolean;
}

/** 가입 결정 체크리스트 진행 상황 */
export interface DecisionSummary {
  total: number;
  done: number;
  /** 아직 확인하지 않은 사례 */
  pending: DisputeCase[];
  /** 모두 확인했는지 */
  ready: boolean;
}

/** 가입 결정 화면에서 하나씩 확인할 사례와 한 번에 확인할 사례 */
export interface DecisionGroups {
  each: DisputeCase[];
  rest: DisputeCase[];
}
