// 실시간 서버(npm run live)에서 최신 상품 정보를 받아요. 서버가 없으면 앱에 들어 있는 값을 그대로 써요.
import { useCallback, useEffect, useState } from 'react';

import { bundledProducts, toProducts, type Config, type Product, type ProductsFile } from '@/core';

/** 배포한 앱에서는 주소를 따로 정했을 때만 연결해요. 주소일 뿐이고 API 키가 아니에요. */
const LIVE_URL = process.env.EXPO_PUBLIC_LIVE_URL ?? (__DEV__ ? 'http://localhost:8787' : '');
const POLL_WHILE_CHECKING = 4000;
const POLL_IDLE = 60000;

interface LiveResponse {
  file: ProductsFile;
  refreshing: boolean;
  checking: string | null;
  error: string | null;
}

export interface LiveStatus {
  connected: boolean;
  refreshing: boolean;
  /** 지금 확인 중인 보험사 */
  checking: string | null;
  error: string | null;
  /** 마지막으로 확인한 때 (ISO) */
  checkedAt: string | null;
  refresh: () => void;
}

const offline = { connected: false, refreshing: false, checking: null, error: null };

export function useLiveProducts(fallback: Product[], config: Config): { products: Product[]; live: LiveStatus } {
  const [products, setProducts] = useState(fallback);
  const [checkedAt, setCheckedAt] = useState(bundledProducts._meta.fetchedAt ?? null);
  const [status, setStatus] = useState<Omit<LiveStatus, 'refresh' | 'checkedAt'>>(offline);

  const load = useCallback(
    async (path: '/products' | '/refresh') => {
      if (!LIVE_URL) return;
      try {
        const res = await fetch(LIVE_URL + path, { method: path === '/refresh' ? 'POST' : 'GET' });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as LiveResponse;
        const next = toProducts(body.file, config);
        if (next.length) {
          setProducts(next);
          setCheckedAt(body.file._meta.fetchedAt ?? null);
        }
        setStatus({ connected: true, refreshing: body.refreshing, checking: body.checking, error: body.error });
      } catch {
        // 서버가 꺼져 있거나 응답이 이상하면 마지막으로 받은 값을 계속 보여줘요.
        setStatus(offline);
      }
    },
    [config],
  );

  const { refreshing } = status;
  useEffect(() => {
    const first = setTimeout(() => load('/products'), 0);
    const timer = setInterval(() => load('/products'), refreshing ? POLL_WHILE_CHECKING : POLL_IDLE);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load, refreshing]);

  return { products, live: { ...status, checkedAt, refresh: () => void load('/refresh') } };
}
