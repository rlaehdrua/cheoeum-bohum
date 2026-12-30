// 긴 글 대신 먼저 보여줄 짧은 요지(data/briefs.json). 요지가 없으면 원래 글을 보여줘요.
import type { Dataset, DecisionGroups, DisputeCase } from './types';

export type Briefs = Record<string, Record<string, Record<string, string>>>;

export function brief(data: Pick<Dataset, 'briefs'>, group: string, id: string): Record<string, string> | null {
  return data.briefs[group]?.[id] ?? null;
}

/** 가입 결정 체크리스트: 내 조건에서 주의할 사례는 하나씩, 나머지는 한 번에 확인해요. 내용은 모두 화면에 보여요. */
export function decisionGroups(cases: DisputeCase[]): DecisionGroups {
  return { each: cases.filter((c) => c.hot), rest: cases.filter((c) => !c.hot) };
}
