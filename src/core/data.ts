// 앱에 번들되는 데이터. 상품은 검색으로 확인한 실제 상품이고, 약관 문구는 아직 샘플이에요. 바꿀 때는 data/*.json 만 교체해요.
import clausesJson from '../../data/clauses.json';
import configJson from '../../data/config.json';
import realCasesJson from '../../data/real-cases.json';
import realProductsJson from '../../data/real-products.json';
import rulesJson from '../../data/rules.json';
import taxonomyJson from '../../data/taxonomy.json';
import { fromRealProduct } from './products';
import type { Dataset, RealProduct } from './types';

const found = realProductsJson.products as Record<string, RealProduct | undefined>;

export const appData: Dataset = {
  products: realProductsJson._meta.insurers.flatMap(({ id }) => {
    const r = found[id];
    return (r && fromRealProduct(id, r, realProductsJson._meta.sources)) || [];
  }),
  clauses: clausesJson.clauses,
  disputes: rulesJson.disputes as Dataset['disputes'],
  realCases: realCasesJson.cases as Dataset['realCases'],
  warnings: rulesJson.warnings as Dataset['warnings'],
  activities: taxonomyJson.activities as Dataset['activities'],
  regions: taxonomyJson.regions as Dataset['regions'],
  tiers: taxonomyJson.tiers as Dataset['tiers'],
  outcomes: taxonomyJson.outcomes as Dataset['outcomes'],
  config: configJson as unknown as Dataset['config'],
};
