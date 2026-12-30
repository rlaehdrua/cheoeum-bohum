import type { Clause, ClauseDoc, Dataset } from './types';

export interface ClauseBasis {
  /** 이 상품을 파는 보험사의 약관인지. 아니면 다른 보험사 약관을 참고한 거예요. */
  own: boolean;
  sources: (ClauseDoc & { article: string; pages: string })[];
}

/** 조항의 출처. 그 보험사 약관이 있으면 그것만, 없으면 참고한 약관을 모두 돌려줘요. */
export function clauseBasis(clause: Clause, insurerId: string, data: Pick<Dataset, 'clauseDocs'>): ClauseBasis {
  const mine = clause.refs.filter((r) => r.doc === insurerId);
  return {
    own: mine.length > 0,
    sources: (mine.length ? mine : clause.refs).map((r) => {
      const doc = data.clauseDocs[r.doc];
      if (!doc) throw new Error(`조항 "${clause.title}"의 약관 ${r.doc}이 없어요`);
      return { ...doc, article: r.article, pages: r.pages.join('·') };
    }),
  };
}
