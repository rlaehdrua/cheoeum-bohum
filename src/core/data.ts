// 앱에 번들되는 데이터. 상품은 검색으로 찾은 실제 상품이고 못 찾은 값은 예시로 채워요. 근거 조항은 실제 약관 2개를 풀어 쓴 요지예요. 바꿀 때는 data/*.json 만 교체해요.
import briefsJson from '../../data/briefs.json';
import clausesJson from '../../data/clauses.json';
import configJson from '../../data/config.json';
import realCasesJson from '../../data/real-cases.json';
import realProductsJson from '../../data/real-products.json';
import rulesJson from '../../data/rules.json';
import taxonomyJson from '../../data/taxonomy.json';
import termsJson from '../../data/terms-points.json';
import costsJson from '../../data/travel-costs.json';
import risksJson from '../../data/travel-risks.json';
import { toProducts } from './products';
import type { Dataset, ProductsFile } from './types';

/** 기본으로 들어가는 상품. 앱을 열 때 새로 찾은 값이 있으면 그 값이 대신해요 (src/state/product-update.ts). */
export const bundledProducts = realProductsJson as unknown as ProductsFile;

export const appData: Dataset = {
  products: toProducts(bundledProducts, configJson as unknown as Dataset['config']),
  clauses: clausesJson.clauses,
  clauseDocs: clausesJson._meta.documents,
  disputes: rulesJson.disputes as Dataset['disputes'],
  realCases: realCasesJson.cases as Dataset['realCases'],
  warnings: rulesJson.warnings as Dataset['warnings'],
  activities: taxonomyJson.activities as Dataset['activities'],
  regions: taxonomyJson.regions as Dataset['regions'],
  countries: risksJson.countries as Dataset['countries'],
  costs: costsJson as unknown as Dataset['costs'],
  terms: termsJson.points as unknown as Dataset['terms'],
  briefs: briefsJson as unknown as Dataset['briefs'],
  priorities: taxonomyJson.priorities as Dataset['priorities'],
  tiers: taxonomyJson.tiers as Dataset['tiers'],
  outcomes: taxonomyJson.outcomes as Dataset['outcomes'],
  config: configJson as unknown as Dataset['config'],
};
