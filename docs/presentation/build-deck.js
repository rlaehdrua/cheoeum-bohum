// 보험과 분쟁 발표 자료 생성 스크립트 (pptxgenjs)
// 실행: node build.js <출력 pptx 경로> <스크린샷 폴더>
const pptxgen = require('pptxgenjs');
const path = require('path');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

const OUT = process.argv[2] || 'deck.pptx';
const SHOTS = process.argv[3] || 'shots';

const THEME = {
  name: '보험과 분쟁',
  headFontFace: 'Malgun Gothic',
  bodyFontFace: 'Malgun Gothic',
  colors: {
    dk1: '15192B',
    lt1: 'FFFFFF',
    dk2: '14215C',
    lt2: 'F5F6FA',
    accent1: '2B50D6',
    accent2: 'C2410C',
    accent3: '8FA6F0',
    accent4: '5A6072',
    accent5: 'F2B27A',
    accent6: '1F3FB0',
    hlink: '2B50D6',
    folHlink: '1F3FB0',
  },
};
const H = THEME.colors; // 차트처럼 hex 만 받는 곳에 써요
const BLUE = H.accent1, ORANGE = H.accent2, NAVY = H.dk2, INK = H.dk1, GRAY = H.accent4, SOFT = 'EBF0FF', WARN = 'FFF3E6';
const GRID = 'E3E6EE';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
pres.title = '보험과 분쟁 — 가입하기 전에, 분쟁 사례부터';
pres.author = 'DScover 메인프로젝트 팀';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const W = 13.333, M = 0.6;

// ── 레이아웃 ──────────────────────────────────────────────
pres.defineSlideMaster({
  title: 'TITLE_DARK',
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 2.0, w: 7.4, h: 1.6, fontSize: 54, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: M, y: 3.75, w: 7.4, h: 1.2, fontSize: 22, color: 'C9D5FB', valign: 'top', margin: 0 }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'SECTION',
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 2.6, w: 8, h: 1.2, fontSize: 40, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: M, y: 3.95, w: 8, h: 0.9, fontSize: 18, color: 'C9D5FB', valign: 'top', margin: 0 }, text: '' } },
  ],
  slideNumber: { x: W - M - 0.6, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: '8FA6F0', align: 'right' },
});
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.45, w: W - 2 * M, h: 0.75, fontSize: 30, bold: true, color: C.text1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.2, w: W - 2 * M, h: 0.5, fontSize: 16, color: C.accent4, valign: 'top', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'source', type: 'body', x: M, y: 6.9, w: W - 2 * M - 0.8, h: 0.35, fontSize: 10, color: C.accent4, valign: 'middle', margin: 0 }, text: '' } },
  ],
  slideNumber: { x: W - M - 0.6, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: GRAY, align: 'right' },
});

// ── 도우미 ─────────────────────────────────────────────
const CHART_TEXT = { catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', titleFontFace: '+mn-lt', legendFontFace: '+mn-lt' };
const axis = () => ({
  ...CHART_TEXT,
  catAxisLabelColor: GRAY, valAxisLabelColor: GRAY, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  dataLabelColor: INK, dataLabelFontSize: 12,
  valGridLine: { color: GRID, size: 0.75 }, catGridLine: { style: 'none' },
  catAxisLineShow: false, valAxisLineShow: false,
  showLegend: false, titleColor: INK, titleFontSize: 14,
});

function content(title, lead, source) {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: currentSection });
  s.addText(title, { placeholder: 'title' });
  if (lead) s.addText(lead, { placeholder: 'body' });
  if (source) s.addText('출처: ' + source, { placeholder: 'source' });
  return s;
}

// 큰 숫자 카드
function stat(s, { x, y, w, h, num, unit, label, color = C.accent1, fill = C.background2, name }) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12, objectName: name + ' 카드' });
  s.addText([
    { text: num, options: { fontSize: 44, bold: true, color } },
    { text: unit ? ' ' + unit : '', options: { fontSize: 20, bold: true, color } },
  ], { x: x + 0.3, y: y + 0.25, w: w - 0.6, h: 0.95, margin: 0, valign: 'middle', isTextBox: true, objectName: name + ' 숫자' });
  s.addText(label, { x: x + 0.3, y: y + 1.2, w: w - 0.6, h: h - 1.4, fontSize: 14, color: C.text1, margin: 0, valign: 'top', isTextBox: true, objectName: name + ' 설명' });
}

// 번호 동그라미 + 짧은 글 (모티프: 방패 앱 색의 동그라미)
function dot(s, { x, y, n, color = C.accent1 }) {
  s.addShape(pres.shapes.OVAL, { x, y, w: 0.42, h: 0.42, fill: { color }, line: { color }, objectName: `번호 ${n}` });
  s.addText(String(n), { x, y, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
}

function note(s, text, { x, y, w, h, color = C.text1, size = 14, fill, name = '메모' }) {
  if (fill) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.1, objectName: name + ' 배경' });
  s.addText(text, { x: x + (fill ? 0.25 : 0), y: y + (fill ? 0.15 : 0), w: w - (fill ? 0.5 : 0), h: h - (fill ? 0.3 : 0), fontSize: size, color, margin: 0, valign: 'middle', isTextBox: true, objectName: name, paraSpaceAfter: 6 });
}

const shot = (f) => path.join(SHOTS, f);
const PHONE = 780 / 1688; // 스크린샷 가로:세로

let currentSection = '';
function section(t) { currentSection = t; pres.addSection({ title: t }); }

// ── 1. 표지 ─────────────────────────────────────────────
section('표지');
{
  const s = pres.addSlide({ masterName: 'TITLE_DARK', sectionTitle: currentSection });
  s.addText('보험과 분쟁', { placeholder: 'title' });
  s.addText('가입하기 전에, 분쟁 사례부터 보여드릴게요\n해외여행자보험 분쟁 사례집 · DScover 메인프로젝트', { placeholder: 'body' });
  // 오른쪽: 이 발표의 출발점이 된 숫자
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.55, y: 1.75, w: 4.2, h: 4.0, fill: { color: '1F3FB0' }, line: { color: '1F3FB0' }, rectRadius: 0.15, objectName: '표지 숫자 카드' });
  s.addText('해외여행자보험 보험금 부지급', { x: 8.85, y: 2.0, w: 3.6, h: 0.4, fontSize: 14, color: 'C9D5FB', margin: 0, isTextBox: true });
  s.addText('+92%', { x: 8.85, y: 2.4, w: 3.6, h: 1.2, fontSize: 66, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
  s.addText('2,247건 → 4,306건 (2023→2025)', { x: 8.85, y: 3.6, w: 3.6, h: 0.4, fontSize: 14, color: 'FFFFFF', margin: 0, isTextBox: true });
  s.addText('같은 기간 청구는 +8.2%', { x: 8.85, y: 4.15, w: 3.6, h: 0.4, fontSize: 18, bold: true, color: 'F2B27A', margin: 0, isTextBox: true });
  s.addText('손해보험 5개사 · 손명수 의원실이 금감원에서 받은 자료 (2026.9 보도)', { x: 8.85, y: 4.75, w: 3.6, h: 0.75, fontSize: 11, color: 'C9D5FB', margin: 0, isTextBox: true });
  s.addNotes('안녕하세요. 저희가 만든 서비스는 "보험과 분쟁"입니다. 해외여행자보험에 가입하기 전에, 그 상품에서 자주 생기는 분쟁 사례를 먼저 보여주는 서비스예요. 오른쪽 숫자가 출발점입니다. 2023년부터 2025년까지 손해보험 5개사의 해외여행자보험 청구는 8% 늘었는데, 보험금을 받지 못한 건수는 92% 늘었습니다. 가입은 쉬워졌는데, 받지 못하는 사람은 훨씬 빨리 늘고 있다는 뜻이에요.');
}

// ── 2. 한눈에 보기 ────────────────────────────────────────
section('요약');
{
  const s = content('여행은 늘고, 보험은 쉬워졌지만, 분쟁은 더 빨리 늘었어요', '그래서 가격 비교 대신 "가입 전에 분쟁 사례를 확인하는" 서비스를 만들었어요',
    '법무부 출입국 통계(2025), 손명수 의원실·금감원 자료(연합투데이 2026.9.24), 뉴스1·헤럴드경제(2025 신계약 연령별)');
  const y = 2.05, w = 3.85, h = 2.55, g = 0.39;
  stat(s, { x: M, y, w, h, num: '2,958', unit: '만 명', label: '2025년 국민 해외 출국자\n코로나 이전(2019, 2,871만)을 넘어섰어요', name: '출국자' });
  stat(s, { x: M + w + g, y, w, h, num: '54.7', unit: '%', label: '2025년 신계약 중 20·30대\n보험이 처음인 세대가 절반이 넘어요', name: '2030' });
  stat(s, { x: M + 2 * (w + g), y, w, h, num: '+92', unit: '%', label: '보험금 부지급 증가 (2023→2025)\n청구 증가(+8.2%)의 11배예요', color: C.accent2, fill: WARN, name: '부지급' });
  // 아래: 해결 한 줄
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 5.0, w: W - 2 * M, h: 1.55, fill: { color: SOFT }, line: { color: SOFT }, rectRadius: 0.12, objectName: '해결 요약 배경' });
  const steps = ['여행 정보와 챙길 보장 고르기', '보장이 큰 순서로 13개 보험사 상품 보기', '그 상품에서 자주 생기는 분쟁 12가지 확인', '모두 확인해야 가입 결정 → 공식 페이지로'];
  steps.forEach((t, i) => {
    const x = M + 0.3 + i * 3.0;
    dot(s, { x, y: 5.3, n: i + 1 });
    s.addText(t, { x: x + 0.55, y: 5.2, w: 2.3, h: 1.1, fontSize: 14, color: C.text1, margin: 0, valign: 'middle', isTextBox: true, objectName: `해결 단계 ${i + 1}` });
  });
  s.addNotes('발표 전체를 한 장으로 말씀드리면 이렇습니다. 해외여행을 떠나는 사람은 2025년 2,958만 명으로 코로나 이전을 넘어섰고, 여행자보험 신규 가입자의 절반 이상이 20·30대입니다. 그런데 보험금을 받지 못하는 건수는 청구보다 11배 빠르게 늘었어요. 그래서 저희는 가격 순위가 아니라, 가입하기 전에 분쟁 사례를 확인하게 하는 네 단계 서비스를 만들었습니다.');
}

// ── 섹션: 왜 지금인가 ──────────────────────────────────────
section('왜 지금인가');
{
  const s = pres.addSlide({ masterName: 'SECTION', sectionTitle: currentSection });
  s.addText('왜 지금인가', { placeholder: 'title' });
  s.addText('여행자도, 여행자보험 가입자도 다시 빠르게 늘고 있어요', { placeholder: 'body' });
  s.addText([{ text: '29,575,501', options: { fontSize: 40, bold: true, color: 'FFFFFF' } }, { text: '\n2025년 국민 출국자 (명, 법무부)', options: { fontSize: 14, color: 'C9D5FB' } }],
    { x: 8.9, y: 2.7, w: 3.8, h: 1.6, margin: 0, valign: 'middle', isTextBox: true, objectName: '섹션 숫자' });
}

// 3. 출국자 추이
{
  const s = content('해외여행은 코로나 이전 수준을 넘어섰어요', '2021년 122만 명까지 줄었다가 4년 만에 24배로 늘었어요',
    '법무부 출입국 통계 (e-나라지표·한국관광데이터랩 가공, 2019~2025)');
  s.addChart(pres.charts.BAR, [{ name: '국민 출국자(만 명)', labels: ['2019', '2020', '2021', '2022', '2023', '2024', '2025'], values: [2871, 428, 122, 655, 2272, 2872, 2958] }], {
    x: M, y: 1.85, w: 8.4, h: 4.9, barDir: 'col', barGapWidthPct: 45,
    chartColors: ['C9D5FB', 'C9D5FB', 'C9D5FB', 'C9D5FB', 'C9D5FB', '8FA6F0', BLUE],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', valAxisLabelFormatCode: '#,##0', valAxisMaxVal: 3500,
    showTitle: true, title: '국민 해외 출국자 (만 명)', ...axis(), objectName: '출국자 추이 차트',
  });
  stat(s, { x: 9.3, y: 1.95, w: 3.43, h: 2.25, num: '24', unit: '배', label: '2021년 대비 2025년 출국자', name: '증가 배수' });
  stat(s, { x: 9.3, y: 4.45, w: 3.43, h: 2.25, num: '103', unit: '%', label: '2019년 대비 2025년 수준\n(2,871만 → 2,958만)', name: '회복률' });
  s.addNotes('해외 출국자 수입니다. 2019년 2,871만 명이었다가 코로나로 2021년에는 122만 명까지 줄었어요. 그 뒤 빠르게 회복해서 2024년에 2019년 수준을 되찾았고, 2025년에는 2,958만 명으로 코로나 이전을 넘어섰습니다. 출국 횟수 기준이라 한 사람이 여러 번 나간 경우도 포함돼요. 모두 법무부 출입국 통계입니다.');
}

// 4. 여행자보험 가입 추이
{
  const s = content('여행자보험 가입도 다시 빠르게 늘고 있어요', '2021년 11만 건에서 2024년 286만 건으로, 3년 만에 25배가 됐어요',
    '보험연구원(2019·2021·2022, 2023은 상위 6개사 기준), 업계 집계 보도(2024) — 집계 기준이 연도마다 달라 추세로만 봐 주세요');
  s.addChart(pres.charts.LINE, [{ name: '해외여행자보험 가입(만 건)', labels: ['2019', '2021', '2022', '2023', '2024'], values: [250.8, 11.2, 77.7, 188, 286] }], {
    x: M, y: 1.85, w: 8.4, h: 4.9, lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 9, chartColors: [BLUE],
    showValue: true, dataLabelPosition: 't', dataLabelFormatCode: '#,##0.0', valAxisLabelFormatCode: '#,##0', valAxisMaxVal: 350, valAxisMinVal: 0,
    showTitle: true, title: '해외여행자보험 가입 건수 (만 건)', ...axis(), objectName: '보험 가입 추이 차트',
  });
  stat(s, { x: 9.3, y: 1.95, w: 3.43, h: 2.25, num: '25', unit: '배', label: '2021년 → 2024년 가입 건수', name: '가입 증가' });
  note(s, '2025년 1~4월 손해보험 10개사 여행자보험 신계약은 전년 같은 기간보다 38.9% 늘었고, 그중 97.7%가 해외여행자보험이에요.', { x: 9.3, y: 4.45, w: 3.43, h: 2.25, fill: C.background2, name: '2025 신계약 메모' });
  s.addNotes('여행자보험 가입 건수도 같은 흐름이에요. 2021년 11만 건에서 2024년 286만 건으로 늘었습니다. 다만 연도마다 집계한 회사 수가 달라서, 정확한 비교보다는 추세로 봐 주시면 됩니다. 2025년에도 1~4월 신계약이 39% 늘었어요. 가입하는 사람이 이렇게 많아지면 분쟁을 겪는 사람도 함께 늘 수밖에 없습니다.');
}

// 5. 2030
{
  const s = content('가입자 절반 이상이 20·30대, 보험이 처음인 세대예요', '보험을 잘 모르는 채로 휴대폰으로 몇 분 만에 가입하는 경우가 많아요',
    '뉴스1·헤럴드경제·더퍼블릭 보도(2025 여행자보험 신계약 연령별, 손해보험업계 집계)');
  s.addChart(pres.charts.DOUGHNUT, [{ name: '2025 신계약 연령별', labels: ['30대 29.6%', '20대 25.1%', '40대 21.5%', '50대 14.0%', '60대 7.9%', '10대 이하 1.8%'], values: [29.6, 25.1, 21.5, 14.0, 7.9, 1.8] }], {
    x: M, y: 1.8, w: 5.6, h: 4.95, holeSize: 55, chartColors: [BLUE, '1F3FB0', '8FA6F0', 'C9D5FB', 'DDE4FA', 'EEF0F5'],
    showPercent: false, showValue: false,
    showLegend: true, legendPos: 'r', legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: INK,
    showTitle: true, title: '2025 여행자보험 신계약 연령별 (%)', titleFontSize: 14, titleColor: INK, titleFontFace: '+mn-lt', objectName: '연령 도넛 차트',
  });
  s.addChart(pres.charts.BAR, [{ name: '20대 비중', labels: ['2021', '2025'], values: [9.1, 25.1] }], {
    x: 6.6, y: 1.8, w: 3.1, h: 4.95, barDir: 'col', barGapWidthPct: 60, chartColors: ['C9D5FB', BLUE],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0"%"', valAxisHidden: true, valAxisMaxVal: 30, valAxisMinVal: 0,
    showTitle: true, title: '20대 비중', ...axis(), valGridLine: { style: 'none' }, objectName: '20대 비중 차트',
  });
  stat(s, { x: 9.95, y: 1.95, w: 2.78, h: 2.25, num: '54.7', unit: '%', label: '20·30대 합계', name: '2030 합계' });
  stat(s, { x: 9.95, y: 4.45, w: 2.78, h: 2.25, num: '2.8', unit: '배', label: '20대 비중\n(2021→2025)', name: '20대 증가' });
  s.addNotes('누가 가입하는지도 중요합니다. 2025년 여행자보험 신계약의 30대가 29.6%, 20대가 25.1%로, 20·30대가 절반이 넘어요. 특히 20대 비중은 2021년 9.1%에서 2025년 25.1%로 세 배 가까이 늘었습니다. 이 세대는 보험 약관을 처음 접하는 경우가 많고, 휴대폰으로 몇 분 만에 가입해요. 무엇이 보상되지 않는지 모른 채 떠나기 쉬운 거죠.');
}

// ── 섹션: 무엇이 문제인가 ───────────────────────────────────
section('무엇이 문제인가');
{
  const s = pres.addSlide({ masterName: 'SECTION', sectionTitle: currentSection });
  s.addText('무엇이 문제인가', { placeholder: 'title' });
  s.addText('청구는 조금 늘었는데, 보험금을 못 받는 일은 훨씬 빨리 늘었어요', { placeholder: 'body' });
  s.addText([{ text: '3.20%', options: { fontSize: 40, bold: true, color: 'F2B27A' } }, { text: '\n2025년 해외여행자보험 부지급률\n(2023년 1.81%)', options: { fontSize: 14, color: 'C9D5FB' } }],
    { x: 8.9, y: 2.6, w: 3.8, h: 1.8, margin: 0, valign: 'middle', isTextBox: true, objectName: '섹션 숫자' });
}

// 6. 청구 vs 부지급
{
  const s = content('청구는 8% 늘 때, 못 받은 보험금은 92% 늘었어요', '부지급률도 2년 연속 올랐어요: 100건 중 1.8건 → 3.2건',
    '손명수 의원실이 금융감독원에서 받은 자료 — 메리츠·삼성·현대·KB·DB 5개사 해외여행자보험 (연합투데이 2026.9.24)');
  s.addChart(pres.charts.BAR, [
    { name: '2023', labels: ['보험금 청구', '보험금 부지급'], values: [124427, 2247] },
    { name: '2025', labels: ['보험금 청구', '보험금 부지급'], values: [134636, 4306] },
  ], {
    x: M, y: 1.85, w: 3.9, h: 4.9, barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 50, chartColors: ['C9D5FB', BLUE],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', valAxisHidden: true, valAxisLogScaleBase: 10, valAxisMinVal: 1000,
    showTitle: true, title: '건수 (로그 눈금)', ...axis(), valGridLine: { style: 'none' }, showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: INK, objectName: '청구 부지급 건수 차트',
  });
  s.addChart(pres.charts.BAR, [{ name: '2023→2025 증가율', labels: ['청구', '부지급'], values: [8.2, 92] }], {
    x: 4.7, y: 1.85, w: 3.6, h: 4.9, barDir: 'col', barGapWidthPct: 55, chartColors: ['8FA6F0', ORANGE],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '"+"0.0"%"', valAxisHidden: true, valAxisMaxVal: 110, valAxisMinVal: 0,
    showTitle: true, title: '증가율 (2023→2025)', ...axis(), valGridLine: { style: 'none' }, objectName: '증가율 차트',
  });
  s.addChart(pres.charts.LINE, [{ name: '부지급률(%)', labels: ['2023', '2024', '2025'], values: [1.81, 2.55, 3.2] }], {
    x: 8.5, y: 1.85, w: 4.23, h: 4.9, lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 9, chartColors: [ORANGE],
    showValue: true, dataLabelPosition: 't', dataLabelFormatCode: '0.00"%"', valAxisMinVal: 0, valAxisMaxVal: 4, valAxisMajorUnit: 1, valAxisLabelFormatCode: '0"%"',
    showTitle: true, title: '부지급률 (청구 대비)', ...axis(), objectName: '부지급률 차트',
  });
  s.addNotes('핵심 근거입니다. 국회 정무위 손명수 의원실이 금융감독원에서 받은 5개 손해보험사 자료예요. 2023년에서 2025년 사이 보험금 청구는 12만 4천 건에서 13만 5천 건으로 8.2% 늘었는데, 보험금을 받지 못한 건수는 2,247건에서 4,306건으로 92% 늘었습니다. 부지급률은 1.81%에서 2.55%, 3.20%로 2년 연속 올랐어요. 여행자가 늘어서 생긴 문제라면 두 숫자가 같이 움직여야 하는데, 그렇지 않다는 게 저희가 주목한 지점입니다.');
}

// 7. 담보별
{
  const s = content('수하물은 6건 중 1건, 항공 지연은 12건 중 1건을 못 받았어요', '거절은 특정 보장에 몰려 있어요. 대부분 "약관 조건"을 몰라서 생기는 일이에요',
    '손명수 의원실·금융감독원 자료, 5개 손해보험사 2025년 담보별 부지급률 (연합투데이 2026.9.24)');
  s.addChart(pres.charts.BAR, [{ name: '2025 부지급률(%)', labels: ['위탁수하물 지연·분실', '항공기 지연·결항', '휴대품 손해', '상해·질병'], values: [16.31, 8.36, 1.85, 1.33] }], {
    x: M, y: 1.85, w: 6.6, h: 4.9, barDir: 'bar', barGapWidthPct: 45, chartColors: [ORANGE, 'F2B27A', 'C9D5FB', 'C9D5FB'],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00"%"', valAxisHidden: true, valAxisMaxVal: 20, valAxisMinVal: 0, catAxisOrientation: 'maxMin',
    showTitle: true, title: '2025년 보장별 부지급률', ...axis(), valGridLine: { style: 'none' }, catAxisLabelFontSize: 13, objectName: '담보별 부지급률 차트',
  });
  s.addChart(pres.charts.LINE, [{ name: '수하물 부지급률(%)', labels: ['2023', '2024', '2025'], values: [6.11, 11.61, 16.31] }], {
    x: 7.45, y: 1.85, w: 5.28, h: 2.85, lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 9, chartColors: [ORANGE],
    showValue: true, dataLabelPosition: 't', dataLabelFormatCode: '0.0"%"', valAxisMinVal: 0, valAxisMaxVal: 20, valAxisLabelFormatCode: '0"%"',
    showTitle: true, title: '위탁수하물 부지급률 추이', ...axis(), objectName: '수하물 추이 차트',
  });
  note(s, '항공기 지연·결항 청구는 2년 새 78.3% 늘었고(12,277 → 21,892건), 부지급은 251.9% 늘었어요(520 → 1,830건). 몇 시간 이상 지연돼야 하는지, 특약에 가입했는지 같은 조건을 모른 채 청구하는 경우가 많아요.', { x: 7.45, y: 4.95, w: 5.28, h: 1.8, fill: WARN, size: 14, name: '항공 지연 메모' });
  s.addNotes('어떤 보장에서 거절이 많을까요. 2025년 위탁수하물 지연·분실은 부지급률이 16.31%로, 청구한 6건 중 1건은 받지 못했습니다. 2023년 6.11%에서 두 배 넘게 올랐어요. 항공기 지연·결항도 8.36%입니다. 반면 상해·질병은 1.33%로 낮아요. 지연이 몇 시간 이상이어야 하는지, 특약에 가입했는지처럼 약관 조건을 모르고 청구한 경우가 많다는 뜻이고, 이 조건은 가입 전에 알 수 있는 정보입니다.');
}

// 8. 보험사별
{
  const s = content('같은 항공 지연이라도 보험사마다 결과가 11.6배 달라요', '상품마다 약관 조건이 달라서, 가입 전에 그 상품의 조건을 확인해야 해요',
    '손명수 의원실·금융감독원 자료, 항공기 지연·결항 담보 2026년 1~7월 부지급률 (연합투데이 2026.9.24)');
  s.addChart(pres.charts.BAR, [{ name: '항공 지연·결항 부지급률(%)', labels: ['DB손해보험', '삼성화재', '현대해상', 'KB손해보험', '메리츠화재'], values: [15.14, 5.63, 4.43, 2.53, 1.3] }], {
    x: M, y: 1.85, w: 7.6, h: 4.9, barDir: 'bar', barGapWidthPct: 45, chartColors: ['8FA6F0', '8FA6F0', '8FA6F0', '8FA6F0', '8FA6F0'],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00"%"', valAxisHidden: true, valAxisMaxVal: 18, valAxisMinVal: 0, catAxisOrientation: 'maxMin',
    showTitle: true, title: '항공기 지연·결항 부지급률 (2026년 1~7월)', ...axis(), valGridLine: { style: 'none' }, catAxisLabelFontSize: 13, objectName: '보험사별 부지급률 차트',
  });
  stat(s, { x: 8.55, y: 1.95, w: 4.18, h: 2.25, num: '11.6', unit: '배', label: '가장 높은 곳과 낮은 곳의 차이', color: C.accent2, fill: WARN, name: '보험사 차이' });
  note(s, '이 숫자는 보험사가 잘못했다는 뜻이 아니에요. 원 기사도 부지급률 차이가 곧 지급이 적정한지의 차이는 아니라고 밝혀요. 상품마다 보장 조건이 다르다는 뜻이고, 그래서 "어느 회사가 싼가"보다 "이 상품은 언제 안 주는가"를 먼저 알아야 해요.', { x: 8.55, y: 4.45, w: 4.18, h: 2.3, fill: C.background2, size: 13, name: '해석 메모' });
  s.addNotes('보험사별로 보면 같은 항공 지연·결항 보장인데도 부지급률이 1.3%에서 15.14%까지, 11.6배 차이가 납니다. 이건 어느 보험사가 잘못했다는 뜻이 아닙니다. 원 기사도 부지급률 차이가 곧 지급 적정성의 차이는 아니라고 밝히고 있어요. 상품마다 지연 시간 기준이나 특약 구성이 다르다는 뜻이고, 그래서 소비자는 가격보다 "이 상품이 언제 보상하지 않는지"를 먼저 알아야 합니다.');
}

// 9. 원인: 약관
{
  const s = content('손해보험 민원의 절반 이상이 "보험금을 얼마나, 왜 안 주나"예요', '분쟁은 가입 순간이 아니라 청구 순간에 드러나요. 그때는 이미 늦어요',
    '금융감독원 2025년 금융민원 동향(2026.4.21) 정리 보도, 헤럴드경제(2026.7.5, 인슈어테크 플랫폼 보험 질문 5,000건 분석)');
  s.addChart(pres.charts.DOUGHNUT, [{ name: '2025 손해보험 민원 유형', labels: ['보험금 산정·지급 52.8%', '그 밖의 민원 47.2%'], values: [52.8, 47.2] }], {
    x: M, y: 1.8, w: 5.2, h: 4.95, holeSize: 60, chartColors: [ORANGE, 'E3E6EE'],
    showPercent: false, showValue: false,
    showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: INK,
    showTitle: true, title: '2025 손해보험 민원 48,281건', titleFontSize: 14, titleColor: INK, titleFontFace: '+mn-lt', objectName: '민원 유형 도넛',
  });
  stat(s, { x: 6.2, y: 1.95, w: 3.15, h: 2.25, num: '2.5', unit: '만 건', label: '보험금 산정·지급 민원\n(48,281건 × 52.8%)', color: C.accent2, fill: WARN, name: '산정 지급 민원' });
  stat(s, { x: 9.58, y: 1.95, w: 3.15, h: 2.25, num: '36.6', unit: '%', label: '보험 질문 중 "내 보험이 보장하나·청구 되나"', name: '보장 질문' });
  note(s, '약관은 60쪽이 넘고 전문용어가 많아요. 그래서 소비자는 "무엇이 보장되는지"를 청구할 때 처음 확인해요. 저희는 이 확인을 가입 전으로 옮기려고 해요.', { x: 6.2, y: 4.45, w: 6.53, h: 2.3, fill: SOFT, size: 15, name: '원인 메모' });
  s.addNotes('왜 이런 일이 생길까요. 2025년 손해보험 민원 4만 8천여 건 중 절반이 넘는 52.8%가 보험금 산정과 지급에 관한 것이었습니다. 약 2만 5천 건이에요. 또 한 인슈어테크 플랫폼이 보험 질문 5천 건을 분석했더니, 가장 많은 36.6%가 내 보험이 이걸 보장하는지, 청구가 되는지였어요. 소비자는 무엇이 보장되는지를 청구할 때 처음 확인한다는 뜻입니다. 저희는 이 확인을 가입 전으로 옮기기로 했습니다.');
}

// ── 섹션: 우리의 해결 ──────────────────────────────────────
section('해결: 보험과 분쟁');
{
  const s = pres.addSlide({ masterName: 'SECTION', sectionTitle: currentSection });
  s.addText('해결: 보험과 분쟁', { placeholder: 'title' });
  s.addText('가격 순위 대신, 가입하기 전에 그 상품의 분쟁 사례부터 보여줘요', { placeholder: 'body' });
  s.addText([{ text: '12', options: { fontSize: 40, bold: true, color: 'FFFFFF' } }, { text: '가지 분쟁 유형을\n모두 확인해야 가입 결정', options: { fontSize: 14, color: 'C9D5FB' } }],
    { x: 8.9, y: 2.6, w: 3.8, h: 1.8, margin: 0, valign: 'middle', isTextBox: true, objectName: '섹션 숫자' });
}

// 10. 비교표
{
  const s = content('기존 비교 서비스는 "얼마"를, 우리는 "언제 안 주나"를 보여줘요', '같은 상품 정보를 다른 질문으로 정리했어요', '보험과 분쟁 앱 (2026.12 기준)');
  const hd = (t, fill, color = 'FFFFFF') => ({ text: t, options: { bold: true, color, fill: { color: fill }, fontSize: 15, align: 'center', valign: 'middle' } });
  const c = (t, o = {}) => ({ text: t, options: { fontSize: 14, color: INK, valign: 'middle', ...o } });
  const rows = [
    [hd('', 'FFFFFF', INK), hd('기존 보험 비교 서비스', '8FA6F0'), hd('보험과 분쟁', BLUE)],
    [c('정렬 기준', { bold: true }), c('보험료가 싼 순서'), c('내가 고른 보장이 큰 순서 (보험료 순위 없음)')],
    [c('보여주는 것', { bold: true }), c('보험료·보장 금액'), c('그 상품에서 자주 생기는 분쟁 12가지 + 근거 조항')],
    [c('가입 버튼', { bold: true }), c('바로 가입'), c('분쟁 사례를 모두 "확인했어요" 해야 열림')],
    [c('모르는 값', { bold: true }), c('표시 방식이 서비스마다 달라요'), c('"예시"로 표시하고 순서에 쓰지 않아요 (확인값 73/117)')],
    [c('사례 출처', { bold: true }), c('—'), c('금감원 실제 사례 7개 유형 + 샘플 5개 유형, 구분 표시')],
  ];
  s.addTable(rows, { x: M, y: 1.95, w: W - 2 * M, colW: [2.2, 4.2, W - 2 * M - 6.4], rowH: [0.6, 0.8, 0.8, 0.8, 0.8, 0.8], border: { type: 'solid', pt: 0.75, color: GRID }, fill: { color: 'FFFFFF' }, margin: 0.12, objectName: '비교표' });
  s.addNotes('기존 보험 비교 서비스와 비교해 보겠습니다. 기존 서비스는 보험료가 싼 순서로 보여주고 바로 가입하게 해요. 저희는 보험료 순위를 매기지 않습니다. 사용자가 고른 보장이 큰 순서로 보여주고, 그 상품에서 자주 생기는 분쟁 12가지를 근거 조항과 함께 보여줘요. 그리고 사례를 모두 확인했다고 표시해야 가입 버튼이 열립니다. 확인하지 못한 값은 "예시"로 표시하고 순서에 쓰지 않아요.');
}

// 11. 서비스 흐름 (스크린샷)
{
  const s = content('네 단계로, 가입 전에 분쟁 사례를 확인해요', '실제 앱 화면이에요 (웹·휴대폰 같은 코드, Expo)', '보험과 분쟁 앱 화면 (2026.12.24 캡처)');
  const items = [
    { f: '2_info.png', n: 1, t: '여행 정보', d: '나이·여행지·기간·실손\n챙길 보장 6가지 중 선택' },
    { f: '3_products.png', n: 2, t: '상품 고르기', d: '13개 보험사 상품을\n고른 보장이 큰 순서로' },
    { f: '4b_case_open.png', n: 3, t: '분쟁 사례', d: '12가지 사례를 키워드로\n펼쳐 보고 근거 조항 확인' },
    { f: '5_decide.png', n: 4, t: '가입 결정', d: '모두 확인하면 가입 결정\n공식 가입 페이지로 연결' },
  ];
  const ph = 3.55, pw = ph * PHONE, gap = (W - 2 * M - 4 * 2.85) / 3;
  items.forEach((it, i) => {
    const x = M + i * (2.85 + gap);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.85, w: 2.85, h: 4.9, fill: { color: C.background2 }, line: { color: C.background2 }, rectRadius: 0.12, objectName: `단계 ${it.n} 카드` });
    s.addImage({ path: shot(it.f), x: x + (2.85 - pw) / 2, y: 2.0, w: pw, h: ph, altText: `${it.t} 화면`, objectName: `단계 ${it.n} 화면` });
    dot(s, { x: x + 0.2, y: 5.68, n: it.n });
    s.addText(it.t, { x: x + 0.72, y: 5.62, w: 2.0, h: 0.5, fontSize: 15, bold: true, color: C.text1, margin: 0, valign: 'middle', isTextBox: true });
    s.addText(it.d, { x: x + 0.2, y: 6.1, w: 2.5, h: 0.6, fontSize: 11, color: C.accent4, margin: 0, valign: 'top', isTextBox: true });
  });
  s.addNotes('실제 앱 화면입니다. 첫째, 여행 정보에서 나이, 여행지, 기간, 실손보험 여부와 가장 챙기고 싶은 보장을 골라요. 둘째, 13개 손해보험사 상품을 그 보장이 큰 순서로 보여줍니다. 셋째, 상품을 고르면 분쟁 사례 12가지를 키워드로 보여주고, 누르면 무슨 일이 있었는지, 고객 주장, 보험사 판단, 결과, 근거 조항까지 펼쳐져요. 넷째, 사례를 모두 확인해야 가입을 정할 수 있고, 정하면 보험사 공식 가입 페이지로 연결됩니다.');
}

// 12. 통계 ↔ 사례 매핑
{
  const s = content('통계에서 거절이 많은 보장을 앱의 분쟁 사례가 그대로 짚어요', '12가지 중 7가지는 금융감독원이 공개한 실제 분쟁 사례예요',
    '부지급률: 손명수 의원실·금감원 자료(2025) / 앱 사례: data/real-cases.json (금융감독원 보도자료·분쟁 사례, 2026.12.7 검수)');
  const hd = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontSize: 14, valign: 'middle' } });
  const c = (t, o = {}) => ({ text: t, options: { fontSize: 13, color: INK, valign: 'middle', ...o } });
  const real = (t) => c(t, { color: BLUE, bold: true });
  const rows = [
    [hd('통계 속 거절 보장'), hd('2025 부지급률'), hd('앱의 분쟁 사례'), hd('사례 종류'), hd('결과')],
    [c('위탁수하물·휴대품'), c('16.31% · 1.85%', { bold: true, color: ORANGE }), c('휴대품 분실 — 잃어버린 휴대폰은 보상 안 됨'), real('실제 (금감원)'), c('거절')],
    [c(''), c(''), c('휴대품 보상액 — 1개당 한도·감가'), real('실제 (금감원)'), c('일부 지급')],
    [c('항공기 지연·결항'), c('8.36%', { bold: true, color: ORANGE }), c('항공 지연 시간 — 4시간 미만이라 보상 안 됨'), real('실제 (금감원)'), c('거절')],
    [c(''), c(''), c('결항·지연 미보장 — 특약 미가입'), real('실제 (금감원)'), c('거절')],
    [c('상해·질병(의료비)'), c('1.33%', { bold: true }), c('실손보험 중복 — 나눠서 보상'), real('실제 (금감원)'), c('일부 지급')],
    [c(''), c(''), c('레저 중 부상 · 이송 비용 미보장'), real('실제 (금감원)'), c('거절')],
    [c('가입 시점·서류 등'), c('—'), c('출국 후 가입 · 원래 앓던 병 · 서류 누락 등 5가지'), c('샘플 (유형 기반)', { color: GRAY }), c('—')],
  ];
  s.addTable(rows, { x: M, y: 1.85, w: W - 2 * M, colW: [2.3, 1.75, 5.03, 1.65, 1.4], rowH: 0.6, border: { type: 'solid', pt: 0.75, color: GRID }, fill: { color: 'FFFFFF' }, margin: 0.1, objectName: '통계 사례 매핑표' });
  s.addNotes('통계에서 거절이 많았던 보장과 저희 앱의 분쟁 사례를 나란히 놓았습니다. 부지급률이 가장 높은 수하물·휴대품, 항공 지연에 대해 금융감독원이 공개한 실제 사례가 각각 두 개씩 들어 있어요. 예를 들어 앞 비행기가 4시간 미만 지연돼 연결편을 놓친 경우, 보상받지 못했습니다. 12가지 중 7가지가 금감원 실제 사례이고, 실제 사례를 찾지 못한 5가지는 "샘플 사례"라고 화면에 분명히 표시해요. 사례를 지어내서 실제처럼 쓰지 않는 것이 원칙입니다.');
}

// 13. 데이터 원칙
{
  const s = content('확인한 값만 쓰고, 모르는 값은 "예시"라고 밝혀요', '13개 보험사 × 9개 항목 = 117개 값 중 73개(62%)를 출처 문장으로 확인했어요',
    'data/real-products.json (Claude API 웹 검색 + 출처 문장 대조, 2026.12.23 기준)');
  const ins = ['라이나', '현대해상', 'AXA', '카카오페이', 'DB', '메리츠', '삼성화재', '신한EZ', '한화', '하나', 'KB', '롯데', 'NH농협'];
  const val = [9, 9, 8, 8, 6, 6, 6, 6, 5, 4, 3, 2, 1];
  s.addChart(pres.charts.BAR, [
    { name: '확인한 값', labels: ins, values: val },
    { name: '예시로 채운 값', labels: ins, values: val.map((v) => 9 - v) },
  ], {
    x: M, y: 1.85, w: 7.4, h: 4.9, barDir: 'bar', barGrouping: 'stacked', barGapWidthPct: 35, chartColors: [BLUE, '9AA0B2'], catAxisOrientation: 'maxMin',
    showValue: true, dataLabelPosition: 'ctr', dataLabelColor: 'FFFFFF', dataLabelFormatCode: '0;;;', valAxisHidden: true, valAxisMaxVal: 9, valAxisMinVal: 0,
    showTitle: true, title: '보험사별 확인한 값 (9개 중)', ...axis(), dataLabelColor: 'FFFFFF', valGridLine: { style: 'none' }, catAxisLabelFontSize: 12,
    showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: INK, objectName: '확인값 차트',
  });
  s.addChart(pres.charts.DOUGHNUT, [{ name: '확인한 값의 출처', labels: ['보험사 공식 21', '보험다모아 공시 13', '제휴 판매처 7', '언론 2', '비교·후기 글 30'], values: [21, 13, 7, 2, 30] }], {
    x: 8.2, y: 1.85, w: 4.53, h: 3.3, holeSize: 55, chartColors: [BLUE, '1F3FB0', '8FA6F0', 'C9D5FB', 'E3E6EE'],
    showPercent: false, showValue: false,
    showLegend: true, legendPos: 'r', legendFontSize: 11, legendFontFace: '+mn-lt', legendColor: INK,
    showTitle: true, title: '확인한 73개 값의 출처', titleFontSize: 13, titleColor: INK, titleFontFace: '+mn-lt', objectName: '출처 도넛',
  });
  note(s, '· 예시 값은 다른 보험사의 확인값으로 채우고 화면에 "예시"라고 표시해요\n· 상품 순서에는 확인한 값만 써요\n· 보험사 이름이 없는 페이지의 값은 쓰지 않아요', { x: 8.2, y: 5.3, w: 4.53, h: 1.45, fill: C.background2, size: 12, name: '데이터 원칙 메모' });
  s.addNotes('신뢰를 위해 데이터 원칙을 세웠습니다. 보험사 13곳의 9개 항목, 117개 값 중 출처 페이지의 문장과 맞는 값 73개만 확인값으로 씁니다. 라이나와 현대해상은 9개를 모두 확인했고, NH농협은 보험료 하나만 확인했어요. 모르는 값은 다른 보험사 값으로 채우되 화면에 "예시"라고 표시하고, 상품 순서에는 쓰지 않습니다. 오른쪽은 확인한 값의 출처예요. 비교·후기 글이 가장 많아서, 공식 출처 비중을 높이는 게 다음 과제입니다.');
}

// ── 섹션: 기대 효과와 다음 단계 ─────────────────────────────
section('기대 효과와 다음 단계');
// 14. 기대 효과
{
  const s = content('가입 전 3분이 청구 후의 분쟁을 줄여요', '소비자·보험사·감독 모두에게 같은 방향의 이득이 있어요',
    '부지급·민원 건수: 손명수 의원실·금감원 자료(2025, 5개사), 금감원 2025년 금융민원 동향 정리 보도');
  const cards = [
    { t: '소비자', num: '4,306', unit: '건', d: '2025년 5개사에서 못 받은 보험금 청구. 조건을 알고 가입하면 "몰라서 못 받는" 경우를 줄일 수 있어요', color: C.accent1, fill: C.background2 },
    { t: '보험사', num: '16.31', unit: '%', d: '수하물 부지급률. 거절이 많은 보장일수록 가입 전 안내가 민원과 분쟁 비용을 줄여요', color: C.accent2, fill: WARN },
    { t: '감독·사회', num: '2.5', unit: '만 건', d: '2025년 손해보험 보험금 산정·지급 민원. 분쟁 사례를 먼저 알리는 것은 금감원 유의사항 안내와 같은 방향이에요', color: C.text2, fill: SOFT },
  ];
  const w = 3.85, g = 0.39;
  cards.forEach((c, i) => {
    const x = M + i * (w + g);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.9, w, h: 3.65, fill: { color: c.fill }, line: { color: c.fill }, rectRadius: 0.12, objectName: `${c.t} 카드` });
    s.addText(c.t, { x: x + 0.3, y: 2.15, w: w - 0.6, h: 0.45, fontSize: 18, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText([{ text: c.num, options: { fontSize: 48, bold: true, color: c.color } }, { text: ' ' + c.unit, options: { fontSize: 20, bold: true, color: c.color } }], { x: x + 0.3, y: 2.75, w: w - 0.6, h: 1.1, margin: 0, valign: 'middle', isTextBox: true });
    s.addText(c.d, { x: x + 0.3, y: 3.95, w: w - 0.6, h: 1.45, fontSize: 14, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
  });
  dot(s, { x: M + 0.25, y: 5.98, n: '!', color: C.accent4 });
  note(s, '위 숫자는 줄일 수 있는 "대상"의 크기예요. 얼마나 줄어드는지는 아직 측정하지 않았고, 다음 단계에서 사례를 본 사람과 안 본 사람의 약관 이해도를 비교해 확인할 계획이에요.', { x: M + 0.85, y: 5.8, w: W - 2 * M - 0.85, h: 0.8, color: C.accent4, size: 13, name: '기대치 안내' });
  s.addNotes('기대 효과입니다. 소비자에게는 2025년 5개사에서만 4,306건이었던 "몰라서 못 받는" 보험금을 줄일 수 있어요. 보험사에게는 부지급률이 16%가 넘는 수하물처럼 거절이 많은 보장에서, 가입 전 안내가 민원과 분쟁 비용을 줄입니다. 감독 측면에서도 금감원이 휴가철마다 내는 유의사항 안내와 같은 방향이에요. 다만 이 효과는 아직 측정하지 않은 기대치입니다.');
}

// 15. 한계와 다음 단계
{
  const s = content('지금의 한계와 다음 단계', '학회 포트폴리오로 만든 시제품이라, 데이터를 더 채우고 효과를 측정해야 해요', '보험과 분쟁 앱 데이터 (2026.12.24 기준)');
  s.addChart(pres.charts.BAR, [
    { name: '완료', labels: ['상품 값 확인 (73/117)', '실제 분쟁 사례 (7/12 유형)', '공식 상품 페이지 연결 (8/13사)'], values: [62, 58, 62] },
    { name: '남은 것', labels: ['상품 값 확인 (73/117)', '실제 분쟁 사례 (7/12 유형)', '공식 상품 페이지 연결 (8/13사)'], values: [38, 42, 38] },
  ], {
    x: M, y: 1.85, w: 6.9, h: 4.9, barDir: 'bar', barGrouping: 'stacked', barGapWidthPct: 55, chartColors: [BLUE, '9AA0B2'], catAxisOrientation: 'maxMin',
    showValue: true, dataLabelPosition: 'ctr', dataLabelFormatCode: '0"%"', valAxisHidden: true, valAxisMaxVal: 100, valAxisMinVal: 0,
    showTitle: true, title: '지금까지 채운 비율 (%)', ...axis(), dataLabelColor: 'FFFFFF', valGridLine: { style: 'none' }, catAxisLabelFontSize: 12,
    showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: INK, objectName: '진행률 차트',
  });
  const next = [
    ['남은 44개 값', '보험사 공식 상품요약서로 확인해 예시 값을 줄여요'],
    ['실제 사례 5개 유형', '금감원 분쟁조정 결정례를 더 찾아 샘플을 바꿔요'],
    ['효과 측정', '사례를 본 집단과 안 본 집단의 약관 이해도를 비교해요'],
    ['장기 체류', '유학·워킹홀리데이 상품과 나이별 가입 가능 여부를 더해요'],
  ];
  next.forEach(([h, d], i) => {
    const y = 1.95 + i * 1.2;
    dot(s, { x: 7.85, y: y + 0.08, n: i + 1 });
    s.addText(h, { x: 8.4, y, w: 4.33, h: 0.45, fontSize: 16, bold: true, color: C.text1, margin: 0, valign: 'middle', isTextBox: true });
    s.addText(d, { x: 8.4, y: y + 0.45, w: 4.33, h: 0.6, fontSize: 13, color: C.accent4, margin: 0, valign: 'top', isTextBox: true });
  });
  s.addNotes('한계도 분명히 말씀드립니다. 상품 값은 62%만 확인했고, 실제 분쟁 사례는 12개 유형 중 7개, 공식 상품 페이지 연결은 13곳 중 8곳입니다. 다음 단계로 남은 44개 값을 보험사 공식 상품요약서로 확인하고, 금감원 분쟁조정 결정례를 더 찾아 샘플 사례를 실제 사례로 바꾸려 해요. 그리고 사례를 본 사람과 안 본 사람의 약관 이해도를 비교해 효과를 실제로 측정하고, 유학이나 워킹홀리데이 같은 장기 체류 상품도 더할 계획입니다.');
}

// 16. 마무리
section('마무리');
{
  const s = pres.addSlide({ masterName: 'TITLE_DARK', sectionTitle: currentSection });
  s.addText('가입하기 전에,\n분쟁 사례부터', { placeholder: 'title' });
  s.addText('보험과 분쟁 · 감사합니다', { placeholder: 'body' });
  const kv = [['+8.2%', '청구 증가'], ['+92%', '부지급 증가'], ['12', '가입 전 확인하는 분쟁 유형']];
  kv.forEach(([n, l], i) => {
    const y = 1.85 + i * 1.35;
    s.addText(n, { x: 8.8, y, w: 1.9, h: 1.0, fontSize: 36, bold: true, color: i === 1 ? 'F2B27A' : 'FFFFFF', margin: 0, valign: 'middle', isTextBox: true });
    s.addText(l, { x: 10.75, y, w: 2.0, h: 1.0, fontSize: 14, color: 'C9D5FB', margin: 0, valign: 'middle', isTextBox: true });
  });
  s.addNotes('정리하겠습니다. 청구는 8% 늘었지만 못 받은 보험금은 92% 늘었습니다. 저희는 그 차이가 "몰라서"에서 온다고 보고, 가입하기 전에 12가지 분쟁 사례를 먼저 확인하게 하는 서비스를 만들었어요. 들어 주셔서 감사합니다.');
}

// 17. 부록: 출처
section('부록');
{
  const s = content('부록: 근거 자료 출처', '발표의 모든 수치는 아래 자료에서 가져왔어요', '조사일 2026.12.24');
  const hd = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontSize: 12, valign: 'middle' } });
  const c = (t) => ({ text: t, options: { fontSize: 11, color: INK, valign: 'middle' } });
  const rows = [
    [hd('쓴 곳'), hd('수치'), hd('출처')],
    [c('3·요약'), c('출국자 2019~2025'), c('법무부 출입국 통계 — e-나라지표·한국관광데이터랩 가공(2019~2024), 법무부 통계월보(2025년 국민 출국 29,575,501명)')],
    [c('4'), c('여행자보험 가입 건수'), c('보험연구원 KiRi 리포트(2019·2021~2023), 업계 집계 보도(2024), 2025년 1~4월 손보 10개사 신계약')],
    [c('5'), c('신계약 연령별 비중'), c('뉴스1·헤럴드경제·더퍼블릭(2025, 손해보험업계 집계)')],
    [c('1·6·7·8·14'), c('청구·부지급·부지급률'), c('손명수 의원실이 금융감독원에서 받은 5개사 자료 — 연합투데이 2026.9.24 "여행자보험 청구 8% 늘 때 보험금 부지급 92% 급증"')],
    [c('9·14'), c('손해보험 민원·유형 비중'), c('금융감독원 「2025년도 금융민원 및 금융상담 동향」(2026.4.21) 정리 보도')],
    [c('9'), c('보험 질문 36.59%'), c('헤럴드경제 2026.7.5 (인슈어테크 플랫폼 2분기 보험 질문 5,000건 분석)')],
    [c('10~13·15'), c('앱 데이터'), c('data/real-products.json, data/real-cases.json, data/rules.json (보험과 분쟁 저장소)')],
  ];
  s.addTable(rows, { x: M, y: 1.85, w: W - 2 * M, colW: [1.6, 2.6, W - 2 * M - 4.2], rowH: 0.56, border: { type: 'solid', pt: 0.75, color: GRID }, fill: { color: 'FFFFFF' }, margin: 0.08, objectName: '출처표' });
  s.addNotes('발표에 쓴 수치의 출처입니다. 질문이 있으시면 이 표를 보며 답하겠습니다.');
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
