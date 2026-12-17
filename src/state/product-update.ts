// 앱을 열 때 한 번, 업데이트 서버(scripts/update-server.mjs)에 새로 반영할 상품 정보가 있는지 물어봐요.
// 서버가 없으면 앱에 들어 있는 값을 그대로 써요.
import { useEffect, useMemo, useState } from 'react';

import { bundledProducts, toProducts, type Config, type Product, type ProductsFile } from '@/core';

/** 배포한 앱에서는 주소를 따로 정했을 때만 연결해요. 주소일 뿐이고 API 키가 아니에요. */
const UPDATE_URL = process.env.EXPO_PUBLIC_UPDATE_URL ?? (__DEV__ ? 'http://localhost:8787' : '');
const POLL_WHILE_UPDATING = 3000;

interface UpdateResponse {
  file: ProductsFile;
  updating: boolean;
  /** 이번에 새로 반영한 항목 (예: "KB손해보험 휴대품") */
  changes: string[];
  error: string | null;
}

export interface UpdateStatus {
  updating: boolean;
  /** 이번 확인을 끝냈는지 */
  done: boolean;
  changes: string[];
  error: string | null;
  /** 마지막으로 확인한 때 (ISO) */
  checkedAt: string | null;
}

const initial: UpdateStatus = {
  updating: false,
  done: false,
  changes: [],
  error: null,
  checkedAt: bundledProducts._meta.fetchedAt ?? null,
};

export function useUpdatedProducts(fallback: Product[], config: Config): { products: Product[]; status: UpdateStatus } {
  const [products, setProducts] = useState(fallback);
  const [status, setStatus] = useState(initial);

  useEffect(() => {
    if (!UPDATE_URL) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = async (method: 'POST' | 'GET') => {
      try {
        const res = await fetch(`${UPDATE_URL}/update`, { method });
        if (!res.ok) throw new Error(String(res.status));
        const { file, updating, changes, error } = (await res.json()) as UpdateResponse;
        if (stopped) return;
        const next = toProducts(file, config);
        if (next.length) setProducts(next);
        setStatus({ updating, done: !updating, changes, error, checkedAt: file._meta.fetchedAt ?? null });
        // 검색이 끝날 때까지만 결과를 물어보고, 끝나면 멈춰요.
        if (updating) timer = setTimeout(() => ask('GET'), POLL_WHILE_UPDATING);
      } catch {
        if (!stopped) setStatus((cur) => ({ ...cur, updating: false }));
      }
    };
    timer = setTimeout(() => ask('POST'), 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [config]);

  return useMemo(() => ({ products, status }), [products, status]);
}
