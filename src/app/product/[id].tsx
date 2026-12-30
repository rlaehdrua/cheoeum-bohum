// ③ 상품 상세: 보장이 충분한지 / 자주 생기는 분쟁 / 한도 / 약관. 요지를 먼저 보여주고 긴 글은 접어 둬요.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { brief, priceText, productSummary, type Clause, type DisputeCase } from '@/core';
import { useAiReady } from '@/state/ai';
import { useTrip } from '@/state/trip';
import { ClauseSource } from '@/ui/clause-source';
import { Badge, Card, CASE_NOTE, OutlineButton, PrimaryButton, Screen, T } from '@/ui/components';
import { CompanyName } from '@/ui/company-name';
import { CoverageCheck } from '@/ui/coverage';
import { Icon, type IconName } from '@/ui/icons';
import { sticky, useWide } from '@/ui/layout';
import { color, radius } from '@/ui/theme';

const openSource = (url: string) => Linking.openURL(url);

type Tab = 'cover' | 'cases' | 'summary' | 'clauses';

function Row({ label, text }: { label: string; text: string }) {
  return (
    <View style={{ gap: 2 }}>
      <T w="semibold" size={12} c={color.textMuted}>
        {label}
      </T>
      <T size={14} c={color.textSub} lh={1.6}>
        {text}
      </T>
    </View>
  );
}

function CaseCard({
  c,
  index,
  expanded,
  onToggle,
  clauseOpen,
  onClause,
}: {
  c: DisputeCase;
  index: number;
  /** 키워드를 눌러 내용을 펼쳤는지 */
  expanded: boolean;
  onToggle: () => void;
  /** 근거 조항 팝업이 열려 있는지. 팝업 없이 탭으로 옮겨 가는 화면에서는 넘기지 않아요. */
  clauseOpen?: boolean;
  onClause: () => void;
}) {
  return (
    <Card style={clauseOpen ? { borderColor: color.clauseLine } : c.hot ? { borderColor: color.warnLine } : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        onPress={onToggle}
        style={[s.keyword, expanded && { marginBottom: -8 }]}
      >
        <View style={[s.num, { backgroundColor: c.hot ? color.warnStrong : color.primary }]}>
          <T w="bold" size={13} c="#FFFFFF">
            {index + 1}
          </T>
        </View>
        <View style={s.keywordText}>
          <T w="bold" size={16} lh={1.4}>
            {c.keyword}
          </T>
          {c.hot ? <Badge label="주의" tone="warn" /> : null}
        </View>
        <View style={expanded ? { transform: [{ rotate: '180deg' }] } : undefined}>
          <Icon name="chevronDown" size={20} color={color.textMuted} />
        </View>
      </Pressable>
      {expanded ? <CaseBody c={c} clauseOpen={clauseOpen} onClause={onClause} /> : null}
    </Card>
  );
}

function CaseBody({ c, clauseOpen, onClause }: { c: DisputeCase; clauseOpen?: boolean; onClause: () => void }) {
  const { data } = useTrip();
  const source = c.source;
  const short = brief(data, 'cases', c.id);
  /** 요지만 먼저 보여주고, 누르면 전체 글을 보여줘요. */
  const [full, setFull] = useState(false);
  const long = full || !short;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <Badge label={source ? '실제' : '샘플'} tone={source ? 'primary' : 'neutral'} />
        <Badge label={c.outcomeLabel} tone={c.outcome === 'paid' ? 'primary' : 'warn'} />
      </View>
      {short ? (
        <View style={{ gap: 6 }}>
          <Fact label="상황" text={short.happened} />
          <Fact label="이유" text={short.why} strong />
        </View>
      ) : null}
      {long ? (
        <>
          {c.why ? <Row label={c.whyFrom === 'country' ? '내 여행지와 이어지는 이유' : '내 상황에서 고른 이유 (AI)'} text={c.why} /> : null}
          <Row label="무슨 일이 있었나요" text={c.story} />
          <Row label="고객 주장" text={c.customer} />
          <Row label="보험사 판단" text={c.insurer} />
          <View style={s.here}>
            <T w="bold" size={13} c={color.primaryDeep}>
              이 상품이라면
            </T>
            <T size={14} c={color.text} lh={1.6}>
              {c.here}
            </T>
          </View>
        </>
      ) : null}
      {source ? (
        <T size={12} c={color.textMuted} lh={1.5}>
          출처: {(long ? [source.publisher, source.title, source.caseNo, source.date] : [source.publisher, source.date]).filter(Boolean).join(' · ')}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
        {short ? (
          <LinkButton icon={full ? 'minus' : 'plus'} label={full ? '접기' : '자세히'} onPress={() => setFull(!full)} expanded={full} />
        ) : null}
        <LinkButton icon="doc" label={clauseOpen ? '조항 닫기' : '근거 조항'} onPress={onClause} expanded={clauseOpen} />
        {source ? <LinkButton icon="chevronRight" label="원문" link onPress={() => Linking.openURL(source.url)} /> : null}
      </View>
    </>
  );
}

function Fact({ label, text, strong }: { label: string; text: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <T w="semibold" size={13} c={color.textMuted} lh={1.6}>
        {label}
      </T>
      <T w={strong ? 'semibold' : 'regular'} size={14} lh={1.5} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

function LinkButton({ icon, label, onPress, expanded, link }: { icon: IconName; label: string; onPress: () => void; expanded?: boolean; link?: boolean }) {
  return (
    <Pressable
      accessibilityRole={link ? 'link' : 'button'}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      aria-expanded={expanded}
      onPress={onPress}
      style={s.link}
    >
      <Icon name={icon} size={16} color={color.primaryDeep} />
      <T w="semibold" size={13} c={color.primaryDeep}>
        {label}
      </T>
    </Pressable>
  );
}

/** 조항 내용: 보상해요 / 안 해요 / 조건 세 줄로 먼저 보여주고, 풀어 쓴 글은 눌러서 봐요. 요지가 없는 조항은 글을 그대로 보여줘요. */
function ClauseText({ id }: { id: string }) {
  const { data } = useTrip();
  const [full, setFull] = useState(false);
  const short = brief(data, 'clauses', id);
  const rows = short ? ([['보상해요', short.yes, 'primary'], ['안 해요', short.no, 'warn'], ['조건', short.condition, 'neutral']] as const).filter(([, t]) => t) : [];
  return (
    <>
      {rows.map(([label, text, tone]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 72 }}>
            <Badge label={label} tone={tone} />
          </View>
          <T size={14} lh={1.5} style={{ flex: 1 }}>
            {text}
          </T>
        </View>
      ))}
      {full || !rows.length ? (
        <T size={14} c={color.textSub} lh={1.7}>
          {data.clauses[id].text}
        </T>
      ) : null}
      {rows.length ? <LinkButton icon={full ? 'minus' : 'plus'} label={full ? '접기' : '자세히'} onPress={() => setFull(!full)} expanded={full} /> : null}
    </>
  );
}

/** 넓은 화면에서 사례 오른쪽에 뜨는 근거 조항 팝업 */
function ClausePopup({ index, clauseId, clause, insurerId, onClose }: { index: number; clauseId: string; clause: Clause; insurerId: string; onClose: () => void }) {
  return (
    <View style={s.popup} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="semibold" size={13} c={color.textSub}>
          사례 {index + 1}의 근거 조항
        </T>
        <Pressable accessibilityRole="button" accessibilityLabel="근거 조항 닫기" onPress={onClose} style={s.close}>
          <Icon name="close" size={20} color={color.textSub} />
        </Pressable>
      </View>
      <T w="bold" size={16} lh={1.4} accessibilityRole="header">
        {clause.title}
      </T>
      <ClauseText key={clauseId} id={clauseId} />
      <T size={12} c={color.textMuted} lh={1.5}>
        약관을 쉬운 말로 줄였어요. 정확한 문장은 원문에 있어요.
      </T>
      <ClauseSource clause={clause} insurerId={insurerId} />
    </View>
  );
}

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, entry } = useTrip();
  const [tab, setTab] = useState<Tab>('cover');
  /** 펼쳐 본 사례 id. 여러 개를 함께 펼쳐 둘 수 있어요. */
  const [expanded, setExpanded] = useState<string[]>([]);
  /** 근거 조항을 보고 있는 사례 id */
  const [openCase, setOpenCase] = useState<string | null>(null);
  const wide = useWide();
  const aiReady = useAiReady();

  const e = entry(String(id));
  if (!e) {
    return (
      <Screen>
        <T>상품을 찾을 수 없어요.</T>
      </Screen>
    );
  }
  const q = e.product;
  const cases = e.cases;
  const tierLabel = data.tiers.find((t) => t.key === q.tier)?.label;

  const openIndex = cases.findIndex((c) => c.id === openCase);
  const highlight = cases[openIndex]?.clauseId ?? null;

  // 좁은 화면의 약관 원문 탭: 사례 순서대로 근거 조항, 강조된 조항을 맨 위로
  const clauseIds = [...new Set(cases.map((c) => c.clauseId))];
  if (highlight) clauseIds.sort((a, b) => Number(b === highlight) - Number(a === highlight));

  const tabs: { key: Tab; label: string }[] = [
    { key: 'cover', label: '충분할까' },
    { key: 'cases', label: `분쟁 ${cases.length}` },
    { key: 'summary', label: '한도' },
    { key: 'clauses', label: '약관' },
  ];

  const shortPoint = brief(data, 'products', q.id);
  const point = shortPoint ? shortPoint.point : q.oneLine;

  const decideButton = <PrimaryButton label="가입하기" onPress={() => router.push(`/decide/${q.id}`)} />;

  const head = (
    <View style={{ gap: 6, flex: wide ? 1 : undefined }}>
      <CompanyName id={q.id} name={[q.co, tierLabel].filter(Boolean).join(' · ')} />
      <T w="bold" size={wide ? 28 : 22} accessibilityRole="header">
        {q.name}
      </T>
      {point ? (
        <T size={14} c={color.textSub} lh={1.5}>
          {point}
        </T>
      ) : null}
      <T size={13} c={color.primary}>
        {priceText(q)}
      </T>
      {q.source ? (
        <Pressable accessibilityRole="link" onPress={() => openSource(q.source!.url)} style={s.link}>
          <T w="semibold" size={13} c={color.primaryDeep}>
            출처: {q.source.label} ({q.source.checkedAt} 확인)
          </T>
          <Icon name="chevronRight" size={16} color={color.primaryDeep} />
        </Pressable>
      ) : null}
    </View>
  );

  const casesBlock = (
    <View style={{ gap: 10 }}>
      {aiReady ? (
        <OutlineButton label="내 상황으로 미리 겪어보기 (AI 시험판)" onPress={() => router.push(`/simulate/${q.id}`)} />
      ) : null}
      <T size={12} c={color.textMuted} lh={1.5}>
        {CASE_NOTE}
      </T>
      {cases.map((c, i) => (
        <CaseCard
          key={c.id}
          c={c}
          index={i}
          expanded={expanded.includes(c.id)}
          onToggle={() => {
            const on = expanded.includes(c.id);
            setExpanded(on ? expanded.filter((x) => x !== c.id) : [...expanded, c.id]);
            if (on && openCase === c.id) setOpenCase(null);
          }}
          clauseOpen={wide ? c.id === openCase : undefined}
          onClause={() => {
            if (wide) {
              setOpenCase(c.id === openCase ? null : c.id);
            } else {
              setOpenCase(c.id);
              setTab('clauses');
            }
          }}
        />
      ))}
    </View>
  );

  const summaryBlock = (
    <View style={s.grid}>
      {productSummary(q, data).map((kv) => (
        <View key={kv.label} style={[s.cell, wide && { width: '47%' }]}>
          <T size={12} c={color.textMuted}>
            {kv.label}
          </T>
          <T w="semibold" size={14} lh={1.4}>
            {kv.value}
          </T>
          {kv.note ? (
            <T size={11} c={kv.estimated ? color.warnText : color.textMuted} lh={1.4}>
              {kv.note}
            </T>
          ) : null}
        </View>
      ))}
    </View>
  );

  const clausesBlock = (
    <View style={{ gap: 10 }}>
      <T size={13} c={color.textMuted} lh={1.5}>
        약관을 쉬운 말로 줄였어요. 정확한 문장은 원문에 있어요.
      </T>
      {clauseIds.map((cid) => {
        const c = data.clauses[cid];
        const hl = highlight === cid;
        return (
          <Card key={cid} style={hl ? { backgroundColor: color.clauseBg, borderColor: color.clauseLine } : undefined}>
            <T w="bold" size={14}>
              {c.title}
            </T>
            <ClauseText id={cid} />
            <ClauseSource clause={c} insurerId={e.product.id} />
          </Card>
        );
      })}
    </View>
  );

  const stepOpt = <Stack.Screen options={{ headerRight: () => <T size={13} c={color.textMuted}>3 / 4</T> }} />;

  // 웹 넓은 화면: 탭 없이 한 화면에. 왼쪽은 분쟁 사례, 오른쪽은 보장 금액 견주기와 한도예요. "근거 조항 보기"를 누르면 그 조항만 오른쪽 위에 떠요.
  if (wide) {
    return (
      <Screen maxWidth={1120}>
        {stepOpt}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
          {head}
          <View style={{ minWidth: 220 }}>{decideButton}</View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
          <View style={{ flex: 1.15, gap: 12 }}>
            <T w="bold" size={17} accessibilityRole="header">
              분쟁 사례 {cases.length}
            </T>
            {casesBlock}
          </View>
          <View style={{ flex: 1, gap: 12 }}>
            {highlight ? (
              <View style={[sticky(24), { zIndex: 2 }]}>
              <ClausePopup index={openIndex} clauseId={highlight} clause={data.clauses[highlight]} insurerId={e.product.id} onClose={() => setOpenCase(null)} />
              </View>
            ) : null}
            <T w="bold" size={17} accessibilityRole="header">
              내 여행에 충분할까요?
            </T>
            <CoverageCheck product={q} />
            <T w="bold" size={17} accessibilityRole="header">
              한도 한눈에 보기
            </T>
            {summaryBlock}
          </View>
        </View>
        <View style={{ alignSelf: 'flex-end', minWidth: 280 }}>{decideButton}</View>
      </Screen>
    );
  }

  return (
    <Screen footer={decideButton}>
      {stepOpt}
      {head}

      <View style={s.tabs} accessibilityRole="tablist">
        {tabs.map((t) => {
          const on = tab === t.key;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setTab(t.key)}
              style={[s.tab, on && s.tabOn]}
            >
              <T w={on ? 'bold' : 'medium'} size={13} c={on ? color.text : color.textSub}>
                {t.label}
              </T>
            </Pressable>
          );
        })}
      </View>

      {tab === 'cover' ? <CoverageCheck product={q} /> : null}
      {tab === 'cases' ? casesBlock : null}
      {tab === 'summary' ? summaryBlock : null}
      {tab === 'clauses' ? clausesBlock : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.sm, backgroundColor: color.neutralSoft, gap: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabOn: { backgroundColor: color.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: '48.5%',
    flexGrow: 1,
    padding: 12,
    borderRadius: radius.sm,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    gap: 4,
  },
  // 카드 안쪽 여백(16)까지 덮어서 카드 줄 전체를 누를 수 있게 해요.
  keyword: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, margin: -16, paddingHorizontal: 16 },
  keywordText: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  here: { padding: 12, borderRadius: radius.sm, backgroundColor: color.primaryTint, gap: 4 },
  popup: {
    padding: 20,
    paddingTop: 10,
    marginBottom: 8,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.clauseLine,
    backgroundColor: color.clauseBg,
    boxShadow: '0 8px 24px rgba(21, 25, 43, 0.14)',
    gap: 10,
  },
  close: { width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
});
