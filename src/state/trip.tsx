// 화면 간에 공유하는 입력 상태 + 사례 확인 체크. 계산은 모두 core에 맡겨요.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { listProducts, appData, type Dataset, type ProductEntry, type UserInput } from '@/core';

import { useUpdatedProducts, type UpdateStatus } from './product-update';

const initialInput: UserInput = {
  age: 22,
  region: 'europe',
  days: 7,
  silson: 'unknown',
  priorities: [],
};

interface TripState {
  data: Dataset;
  /** 앱을 열 때 한 번 하는 상품 정보 업데이트 */
  productUpdate: UpdateStatus;
  input: UserInput;
  update: (patch: Partial<UserInput>) => void;
  /** 모든 상품 + 분쟁 사례 + 내 조건과 안 맞는 점 */
  entries: ProductEntry[];
  entry: (id: string) => ProductEntry | undefined;
  /** 상품별로 "확인했어요"를 누른 사례 id */
  checked: (productId: string) => string[];
  toggleCheck: (productId: string, caseId: string) => void;
}

const Ctx = createContext<TripState | null>(null);
const none: string[] = [];

export function TripProvider({ children, data: base = appData }: { children: ReactNode; data?: Dataset }) {
  const { products, status: productUpdate } = useUpdatedProducts(base.products, base.config);
  const [input, setInput] = useState<UserInput>(initialInput);
  const [checks, setChecks] = useState<Record<string, string[]>>({});

  const value = useMemo<TripState>(() => {
    const data = { ...base, products };
    const entries = listProducts(input, data);
    return {
      data,
      productUpdate,
      input,
      update: (patch) => setInput((cur) => ({ ...cur, ...patch })),
      entries,
      entry: (id) => entries.find((e) => e.product.id === id),
      checked: (productId) => checks[productId] ?? none,
      toggleCheck: (productId, caseId) =>
        setChecks((cur) => {
          const list = cur[productId] ?? none;
          return {
            ...cur,
            [productId]: list.includes(caseId) ? list.filter((x) => x !== caseId) : [...list, caseId],
          };
        }),
    };
  }, [input, checks, base, products, productUpdate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTrip(): TripState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTrip은 TripProvider 안에서 써야 해요');
  return v;
}
