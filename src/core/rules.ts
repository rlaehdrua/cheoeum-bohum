// data/rules.json 의 조건·문장 템플릿을 해석하는 작은 엔진이에요.
import { man, won } from './format';
import type { Condition, Dataset, Product, TextPart, UserInput } from './types';

/** 규칙이 참조할 수 있는 상품 값: 상품 필드 + 파생 필드 */
export type ProductContext = Record<string, unknown>;

export function productContext(p: Product, data: Pick<Dataset, 'activities'>): ProductContext {
  return {
    ...p,
    notCovers: p.covers && data.activities.map((a) => a.key).filter((k) => !p.covers?.includes(k)),
  };
}

function isEmpty(v: unknown): boolean {
  if (v == null) return true;
  if (Array.isArray(v) || typeof v === 'string') return v.length === 0;
  return false;
}

/** 조건을 따져요. 확인하지 못한 상품 값(null)이 답을 가르면 null(모름)을 돌려줘요. */
export function testCondition(
  cond: Condition | undefined,
  product: ProductContext,
  user: UserInput,
): boolean | null {
  if (!cond) return true;
  if ('all' in cond) {
    const results = cond.all.map((c) => testCondition(c, product, user));
    if (results.includes(false)) return false;
    return results.includes(null) ? null : true;
  }
  const v = 'product' in cond ? product[cond.product] : (user as unknown as Record<string, unknown>)[cond.user];
  if ('product' in cond && v === null) return null;
  switch (cond.op) {
    case 'gt':
      return typeof v === 'number' && v > (cond.value as number);
    case 'lt':
      return typeof v === 'number' && v < (cond.value as number);
    case 'eq':
      return v === cond.value;
    case 'ne':
      return v !== cond.value;
    case 'nonEmpty':
      return !isEmpty(v);
    case 'empty':
      return isEmpty(v);
    default:
      throw new Error(`알 수 없는 조건 연산자: ${String((cond as { op: unknown }).op)}`);
  }
}

/** 확실히 참일 때만 true. 모르면 false 예요. */
export function evalCondition(cond: Condition | undefined, product: ProductContext, user: UserInput): boolean {
  return testCondition(cond, product, user) === true;
}

/** "{deduct|won}" 같은 자리표시자를 채워요. */
export function renderTemplate(
  tpl: string,
  product: ProductContext,
  data: Pick<Dataset, 'activities'>,
): string {
  const actLabel = (k: string) => data.activities.find((a) => a.key === k)?.label ?? k;
  return tpl.replace(/\{(\w+)(?:\|(\w+))?\}/g, (_m, field: string, fmt?: string) => {
    const v = product[field];
    if (v === undefined) throw new Error(`템플릿 필드 없음: ${field}`);
    if (v === null) throw new Error(`확인하지 못한 값을 문장에 넣을 수 없어요: ${field}`);
    switch (fmt) {
      case 'won':
        return won(v as number);
      case 'man':
        return man(v as number);
      case 'acts':
        return (v as string[]).map(actLabel).join(', ');
      case undefined:
        return Array.isArray(v) ? v.join(', ') : String(v);
      default:
        throw new Error(`알 수 없는 포맷: ${fmt}`);
    }
  });
}

/** 조건이 맞는 문장 조각만 이어 붙여요. */
export function renderParts(
  parts: TextPart[],
  product: ProductContext,
  user: UserInput,
  data: Pick<Dataset, 'activities'>,
): string {
  return parts
    .filter((p) => evalCondition(p.if, product, user))
    .map((p) => renderTemplate(p.text, product, data))
    .join(' ');
}
