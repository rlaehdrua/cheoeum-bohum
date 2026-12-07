// 앱에 번들되는 샘플 데이터. 실제 공시 약관으로 바꿀 때는 data/*.json 만 교체해요.
import clausesJson from '../../data/clauses.json';
import configJson from '../../data/config.json';
import productsJson from '../../data/products.json';
import realCasesJson from '../../data/real-cases.json';
import rulesJson from '../../data/rules.json';
import taxonomyJson from '../../data/taxonomy.json';
import type { Dataset } from './types';

export const sampleData: Dataset = {
  products: productsJson.products as Dataset['products'],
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
