import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { RouteProp, useNavigation, useRoute } from '@/navigation/compat';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import Icon from '../../components/Icon';
import PressableScale from '../../components/PressableScale';
import ScoreRing from '../../components/ScoreRing';
import ScoreBar from '../../components/ScoreBar';
import { emojiFor } from '../../components/KeywordChip';
import Disclaimer from '../../components/Disclaimer';
import { BodyState, Bullet, ChipSelect, FortuneCalendar, HeadRow, LockCard, LockGate, UnlockButton, Para, scoreColor } from '../../components/premium/Kit';
import { Closing, InfoRows, SajuHeading, SajuIconName, SubHead } from '../../components/premium/SajuParts';
import BitterCard from '../../components/premium/BitterCard';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PreviewTeaser, TeaserIcon } from '../../components/premium/PreviewTeaser';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { ReadingReveal, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { useApp } from '../../context/AppContext';
import { useSharedArg } from '../../context/SharedViewContext';
import { usePremium } from '../../context/PremiumContext';
import { RootStackParamList } from '../../navigation/types';
import { ITEMS, Item, newYearFor } from '../../services/premium/catalog';
import { useScopedPremium } from '../../context/ContentScopeContext';
import { WEEK, dayPillar, daysInMonth, monthPillarOf, pText, pad2 } from '../../services/premium/helpers';
import { MonthPreview, MonthReport, SajuFull } from '../../types/premium';
import { Pillar } from '../../types/content';
import { MonthReading, ReadingView } from '../../types/reading';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { contentChatSource } from '../../services/server/consultApi';
import { EL_LUCK } from '../../services/premium/data';
import { ELEMENT_INFO } from '../../data/sajuData';
import { parseISO, weekdayOf } from '../../utils/date';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import { monthlySpec } from '../../services/share/shareSpecs';

export default function MonthlyScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Monthly'>>();
  const { user: u, today } = useApp();
  const { owned } = useScopedPremium();
  const nav = useNavigation();
  const t = parseISO(today);
  // 공유 링크로 열면 공유된 달만 (달 고르기는 숨긴다)
  const sharedArg = useSharedArg();
  const [sel, setSel] = useState(sharedArg ? { y: Number(sharedArg.slice(0, 4)), m: Number(sharedArg.slice(5, 7)) }
    : params?.y && params?.m ? { y: Number(params.y), m: Number(params.m) } : { y: t.y, m: t.m });
  const ref = { kind: 'monthly', month: `${sel.y}-${pad2(sel.m)}` } as const;
  const content = usePremiumContent<MonthContent>(ref);
  const { reading, retry } = useReading<MonthReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<MonthPreview>(ref, !content.open);
  const making = usePreviewMaking(ref.month, !!preview.data, !content.open && !preview.isError, PREVIEW_STEPS.monthly.length);
  // 미리보기를 받기 전(만드는 중 포함)에는 잠금 · 가격을 띄우지 않는다
  const previewShown = !making.making && (!!preview.data || preview.isError);
  if (!u?.natal) return null;
  const item = ITEMS.monthly(sel.y, sel.m);
  if (content.open && gate.show) return <ReadingStepsScreen title="월별 상세운세" kind="month" reading={reading} heading={`${sel.y}년 ${sel.m}월의 운세를 풀고 있어요`} />;
  const R = content.data?.data; const F = content.data?.F;
  const top: MonthPreview | undefined = R ?? preview.data;
  const mp = monthPillarOf(sel.y, sel.m);
  // 고를 수 있는 달: 지난달부터 12개월 뒤까지(서버 카탈로그와 같은 범위) + 신년운세로 열린 해의 1~12월 + 지금 보는 달
  const picks = new Set<number>();
  for (let i = -1; i <= 12; i++) picks.add(t.y * 12 + t.m - 1 + i);
  for (let yy = t.y - 1; yy <= t.y + 1; yy++) {
    if (owned('newyear:' + yy)) for (let mm = 1; mm <= 12; mm++) picks.add(yy * 12 + mm - 1);
  }
  picks.add(sel.y * 12 + sel.m - 1);
  const months: [string, string, string][] = [...picks].sort((a, b) => a - b).map(n => {
    const [yy, mm] = [Math.floor(n / 12), (n % 12) + 1];
    return [`${yy}-${mm}`, `${mm}월`, yy !== t.y ? String(yy) : yy === t.y && mm === t.m ? '이번 달' : ''];
  });
  // 이 달을 함께 여는 신년운세 (공유 링크로 본 사람에겐 잇지 않는다, 파는 해만)
  const yearKey = 'newyear:' + sel.y;
  const viaYear = sharedArg === null && owned(yearKey);
  const yearForSale = sharedArg === null && Math.abs(sel.y - t.y) <= 1;
  const spec = R ? monthlySpec(u, R) : null;

  return (
    <Screen talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined} title="월별 상세운세" back right={<ShareIconButton item={item} spec={spec} />}>
      <HeadRow item={item} caption={`${sel.y}년 ${sel.m}월 1일 ~ ${daysInMonth(sel.y, sel.m)}일`} />
      {viaYear ? (
        <PressableScale onPress={() => nav.navigate('NewYear', { year: sel.y })} style={s.yearLink} scaleTo={0.98} accessibilityRole="link" accessibilityLabel={`${sel.y}년 신년운세 보기`}>
          <Text style={s.yearLinkText}>{sel.y}년 신년운세에 포함된 달이에요</Text>
          <Text style={s.yearLinkMore}>신년운세 보기 ›</Text>
        </PressableScale>
      ) : null}
      {sharedArg === null ? <ChipSelect<string> items={months} value={`${sel.y}-${sel.m}`} onChange={v => { const [yy, mm] = v.split('-').map(Number); setSel({ y: yy, m: mm }); }} /> : null}
      {making.making ? <PreviewMakingCard gate={making} steps={PREVIEW_STEPS.monthly} title={`${sel.m}월 미리보기를 만들고 있어요`} />
      : top ? (
        <PreviewReveal gate={making}><View style={s.hero}>
          <Image source={require('../../../assets/figma/monthly/hero.webp')} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          <ScoreRing key={item.key} score={top.avg} size={87} stroke={6} label="이달 점수" labelStyle={s.ringLabel} />
          <View style={{ flex: 1 }}>
            <Text style={s.eyebrow}>{u.nickname}님의 {sel.m}월 · {pText(mp)}월</Text>
            {/* 결제 전에 보여준 문장 그대로 (AI 한 줄은 본문 01에) */}
            <Text style={s.headline}>{top.line.headline}</Text>
            <Text style={s.heroSub}>{top.line.sub}</Text>
            <View style={s.chips}>{top.kws.map(k => <View key={k} style={s.chip}><Text style={s.chipText}>{k}</Text></View>)}</View>
          </View>
        </View>{content.open ? null : <UnlockButton key={item.key} item={item} style={{ marginTop: 12 }} />}</PreviewReveal>
      ) : <BodyState error={preview.isError} />}
      {!content.open && previewShown && yearForSale && !viaYear ? (
        <LockCard mt={12} title={`${sel.y}년 신년운세로 12달 모두 보기`} item={newYearFor(sel.y, owned)}
          onPress={() => nav.navigate('NewYear', { year: sel.y })} />
      ) : null}
      {!content.open ? (previewShown ? <><PreviewReveal gate={making}><MonthTeaser m={sel.m} hints={preview.data?.hints} item={item} /></PreviewReveal><LockGate key={item.key} item={item} plain /></> : null)
        : R && F ? <ReadingReveal on={gate.appeared}><MonthlyBody key={item.key} R={R} F={F} reading={reading} onRetry={retry} /></ReadingReveal>
        : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
      {/* 운알이 알림은 풀이를 다 읽은 여기서 (아래 공유·배너까지 내려가지 않아도) */}
      <TalkEnd />
      <ShareCta item={item} spec={spec} />
      <Disclaimer compact mt={24} />
    </Screen>
  );
}

/** 결제 전 · 리포트에 담긴 것 (본문 섹션 제목과 같은 순서) */
const monthToc = (m: number): [string, string][] => [
  [`${m}월 총운`, '이달을 한 줄로 · 전체 흐름'],
  ['이달의 사주 기운', '월운 십성 · 12운성이 내게 주는 뜻'],
  ['분야별 운세', '연애 · 재물 · 일 · 관계, 분야마다 할 일'],
  ['주차별 흐름', '1주부터 마지막 주까지 한 줄씩'],
  ['운세 달력', '날짜마다 점수 · 그날의 운세'],
  ['좋은 날과 조심할 날', '움직일 날 · 피할 날과 그 이유'],
  ['이달의 개운법', '용신에 맞춘 색 · 숫자 · 방향'],
  ['이달의 미션', '이달 기운에 맞춘 작은 실천'],
];

/** 결제 전 · 그달 월운에서 계산한 기운(제목만) + 목차. 제목 줄은 미리보기가 오면 채운다 (예전 서버면 목차만) */
function MonthTeaser({ m, hints, item }: { m: number; hints?: MonthPreview['hints']; item: Item }) {
  return (
    <PreviewTeaser
      title={`${m}월, 내게 들어오는 것`}
      caption="내 사주와 그달 기운으로 계산한 것"
      rows={hints ? [
        { icon: <TeaserIcon name="puzzle" />, label: '이달 들어오는 기운 · 십성과 12운성', title: hints.energy },
        { icon: <TeaserIcon name="saju" />, label: '특별한 기운', title: hints.special },
        { icon: <TeaserIcon name="coins" />, label: '가장 힘이 실리는 분야', title: hints.field },
        { icon: <TeaserIcon name="luck-season" />, label: '주차별 흐름 · 운세 달력', title: '언제 움직이고 언제 쉴지' },
      ] : []}
      toc={monthToc(m)}
      item={item}
    />
  );
}

interface MonthDetails {
  pillar: Pillar; stemTenGod: string; branchTenGod: string; stage: string;
  flags: { key: string; label: string }[];
  weeks: { from: number; to: number; avg: number; bestDay: number; keyword: string }[];
}
type MonthContent = MonthReport & { details: MonthDetails };

const FIELDS: ['love' | 'money' | 'work' | 'relationship', SajuIconName, string][] = [['love', 'heart', '연애운'], ['money', 'coins', '재물운'], ['work', 'briefcase', '일·학업운'], ['relationship', 'users', '인간관계']];

/** 섹션 제목 — 이 화면 디자인은 설명 자간이 -0.07em */
function Head(p: { title: string; caption?: string }) {
  return <SubHead {...p} captionStyle={{ letterSpacing: -0.91 }} />;
}

/** 좋은 날 ✓ · 조심할 날 − 표시 (흰 칸 안의 16 아이콘) */
function DayMark({ good }: { good?: boolean }) {
  return <View style={s.dayMark}><Image source={good ? require('../../../assets/figma/monthly/good-day.svg') : require('../../../assets/figma/monthly/low-day.svg')} style={{ width: 16, height: 16 }} contentFit="contain" /></View>;
}

/** 점수·간지·날짜는 서버 계산값, 글은 AI 풀이 */
function MonthlyBody({ R, F, reading, onRetry }: { R: MonthContent; F: SajuFull; reading: ReadingView<MonthReading> | null; onRetry(): void }) {
  const { today } = useApp();
  const { missions, toggleMission } = usePremium();
  const [calSel, setCalSel] = useState<string | null>(null);
  const X = R.details;
  const bestSet = new Set(R.best.map(b => b.d));
  const L = EL_LUCK[F.yong];
  const picked = calSel ? R.days.find(d => d.iso === calSel) : undefined;
  const writing = reading?.status === 'writing';
  const { overview, days } = reading?.parts ?? {};
  const missionList = overview?.missions ?? (writing ? [] : R.missions);

  return (
    <>
      <ReadingBanner reading={reading} onRetry={onRetry} />

      <Head title={`01 · ${R.m}월 총운`} />
      <Card>{overview ? <><Text style={txt.h3}>{overview.headline}</Text><Para>{overview.summary}</Para></> : <PartPending writing={writing} lines={4} />}</Card>
      {/* 총운의 첫인상 바로 뒤에: 이달 가장 조심할 건 바깥이 아니라 내 버릇 (monthly-v22-bitter부터) */}
      <BitterCard bitter={overview?.bitter} label="이달 내 발목을 잡을 버릇" style={{ marginTop: 12 }} />

      <Head title="02 · 이달의 사주 기운" caption={'월운(月運) · ' + pText(X.pillar)} />
      <View style={s.grid3}>
        {([['천간', X.stemTenGod], ['지지', X.branchTenGod], ['12운성', X.stage]] as const).map(([l, v]) => (
          <Card key={l} style={s.cell3}><Text style={txt.caption}>{l}</Text><Text style={{ fontSize: 17, fontWeight: '700', marginTop: 6, color: colors.purple }}>{v}</Text></Card>
        ))}
      </View>
      <Card style={{ marginTop: 12 }}>
        {overview ? <Para mt={0}>{overview.energy}</Para> : <PartPending writing={writing} lines={3} />}
        {X.flags.map(f => <Bullet key={f.key}>{f.label}</Bullet>)}
      </Card>

      <Head title="03 · 분야별 운세" />
      <View style={{ gap: 10 }}>
        {FIELDS.map(([k, e, l]) => {
          const v = R.cat[k]; const t = overview?.fields[k];
          return (
            <Card key={k}>
              <View style={s.between}>
                <SajuHeading title={l} icon={e} />
                <Text style={{ fontSize: 18, fontWeight: '700', color: scoreColor(v) }}>{v}</Text>
              </View>
              <View style={{ marginTop: 10, marginBottom: 2 }}><ScoreBar value={v} color={colors.purpleSoft} /></View>
              {t ? (
                <>
                  <Text style={[txt.bodyStrong, { marginTop: 8 }]}>{t.headline}</Text>
                  <Para>{t.text}</Para>
                  <Text style={[txt.small, { marginTop: 6, color: colors.purple }]}>이달 해 볼 것 · {t.tip}</Text>
                </>
              ) : <PartPending writing={writing} lines={2} />}
            </Card>
          );
        })}
      </View>

      <Head title="04 · 주차별 흐름" />
      <View style={{ gap: 10 }}>
        {X.weeks.map((w, i) => {
          const t = days?.weeks[i];
          return (
            <Card key={w.from}>
              <View style={s.between}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{i + 1}주차 <Text style={[txt.caption, { fontWeight: '500' }]}>{R.m}/{w.from} ~ {R.m}/{w.to} · {emojiFor(w.keyword)} {w.keyword}</Text></Text>
                <Text style={{ fontWeight: '700', color: scoreColor(w.avg) }}>{w.avg}</Text>
              </View>
              {t ? (
                <>
                  <Text style={[txt.bodyStrong, { marginTop: 6 }]}>{t.title}</Text>
                  <Text style={[txt.body, { fontSize: 14, marginTop: 2 }]}>{t.text}</Text>
                </>
              ) : <PartPending writing={writing} lines={2} />}
            </Card>
          );
        })}
      </View>

      <Head title="05 · 운세 달력" caption="날짜를 누르면 그날의 운세가 보여요" />
      <Card style={{ padding: 14 }}>
        <FortuneCalendar days={R.days} first={R.first} today={today} sel={calSel} best={bestSet} onSelect={iso => setCalSel(c => (c === iso ? null : iso))} />
        {picked ? (
          <View style={s.calInfo}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.ink }}>{picked.d}일 {WEEK[weekdayOf(picked.iso)]}요일 · {pText(dayPillar(picked.iso))}일 · {picked.total}점</Text>
            <Text style={{ fontSize: 13, color: colors.inkSub }}>{picked.c.summary}</Text>
            <Text style={{ fontSize: 12, color: colors.inkMute }}>緣 {picked.c.love} · 財 {picked.c.money} · 業 {picked.c.work} · 人 {picked.c.relationship} · 행운의 시간 {picked.c.luckyTime}</Text>
            <Text style={{ fontSize: 12, color: colors.success }}>✓ {picked.c.goodActions[0]}</Text>
            <Text style={{ fontSize: 12, color: colors.danger }}>✕ {picked.c.avoidActions[0]}</Text>
          </View>
        ) : null}
      </Card>

      <Head title="06 · 좋은 날과 조심할 날" />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 18 }}>
        {R.best.map((x, i) => (
          <View key={x.iso} style={[s.lrow, i ? s.topLine : null]}>
            <DayMark good />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{x.d}일 {WEEK[weekdayOf(x.iso)]}요일 · {pText(dayPillar(x.iso))}일</Text>
              {days ? <Text style={txt.small}>{days.bestDays[i]}</Text> : writing ? <PartPending writing lines={2} /> : <Text style={txt.small}>{x.c.summary}</Text>}
            </View>
            <Text style={{ color: colors.purple, fontSize: 17, fontWeight: '700' }}>{x.total}</Text>
          </View>
        ))}
        {R.low.map((x, i) => (
          <View key={x.iso} style={[s.lrow, s.topLine]}>
            <DayMark />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{x.d}일 {WEEK[weekdayOf(x.iso)]}요일 · {pText(dayPillar(x.iso))}일</Text>
              {days ? <Text style={txt.small}>{days.lowDays[i]}</Text> : writing ? <PartPending writing lines={2} /> : <Text style={txt.small}>{x.c.avoidActions[0]}을(를) 피하고, 큰 결정은 하루 미뤄보세요.</Text>}
            </View>
            <Text style={{ color: colors.inkMute, fontSize: 17, fontWeight: '700' }}>{x.total}</Text>
          </View>
        ))}
      </Card>

      <Head title="07 · 이달의 개운법" caption={`용신 ${ELEMENT_INFO[F.yong].ko}(${ELEMENT_INFO[F.yong].hanja}) 기준`} />
      <InfoRows rowStyle={{ paddingRight: 20 }} rows={[['luck-color', '행운의 색', L.color], ['luck-number', '행운의 숫자', L.num], ['luck-food', '추천 음식', L.food], ['luck-activity', '추천 활동', L.act]]} />

      <Head title="08 · 이달의 미션" caption="이달 기운에 맞춘 작은 실천" />
      <View style={{ paddingLeft: 4 }}>
        {missionList.length ? missionList.map((x, i) => {
          const key = `${R.y}-${R.m}-${i}`; const on = !!missions[key];
          return (
            <PressableScale key={key} onPress={() => toggleMission(key)} style={s.mission} scaleTo={0.98} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
              <View style={[s.box, on && s.boxOn]}>{on ? <Icon name="check" size={11} color={colors.accent} strokeWidth={2.6} /> : null}</View>
              <Text style={[s.missionText, on && s.missionOn]}>{x}</Text>
            </PressableScale>
          );
        }) : <PartPending writing={writing} lines={3} />}
      </View>
      {overview ? <Closing title="이달을 위한 한마디" style={{ marginTop: 32 }}>{overview.closing}</Closing> : null}
    </>
  );
}

const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const HERO_SUB = '#DDDDDD';

const s = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  // 327×152 밤하늘 카드: 링 87 (왼 24) · 20 · 글 (위 17 · 눈썹 18 · 8 · 제목 21 · 8 · 부제 36 · 8 · 칩 18 · 아래 18)
  hero: { flexDirection: 'row', alignItems: 'center', gap: 20, minHeight: 152, marginTop: 12, borderRadius: 12, overflow: 'hidden', paddingLeft: 24, paddingRight: 20, paddingTop: 17, paddingBottom: 18, backgroundColor: '#122047' },
  ringLabel: { ...sansW('600'), fontSize: 10, lineHeight: 12, opacity: 0.8, marginTop: 0, ...TIGHT },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: HERO_SUB, ...TIGHT },
  headline: { ...sansW('700'), fontSize: 18, lineHeight: 21, letterSpacing: -0.9, color: colors.white, marginTop: 8, ...TIGHT },
  heroSub: { ...sansW('600'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: HERO_SUB, marginTop: 8, ...TIGHT },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  // Figma 테두리 0.5는 바깥에 그려 크기에 안 들어가므로 안쪽 여백에서 그만큼 뺀다 (18 높이)
  chip: { paddingHorizontal: 3.5, paddingVertical: 1.5, borderRadius: 5, borderWidth: 0.5, borderColor: colors.white },
  chipText: { ...sansW('600'), fontSize: 12, lineHeight: 14, letterSpacing: 0, color: colors.white, opacity: 0.8, ...TIGHT },
  grid3: { flexDirection: 'row', gap: 8 },
  cell3: { flex: 1, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center' },
  yearLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 12, borderRadius: radius.sm, backgroundColor: colors.lavenderSoft, paddingVertical: 10, paddingHorizontal: 14 },
  yearLinkText: { flex: 1, ...sansW('500'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: colors.inkSub },
  yearLinkMore: { ...sansW('600'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: colors.purple },
  calInfo: { marginTop: 12, backgroundColor: colors.lavenderSoft, borderRadius: radius.sm, paddingVertical: 12, paddingHorizontal: 14, gap: 3 },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  lrow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  dayMark: { width: 31, height: 31, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  // 미션: 카드 없이 32 높이 줄, 한 것은 하늘색 굵게
  mission: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  box: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: isDark ? colors.lineStrong : '#E8E8E8', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: isDark ? colors.surface : '#E7F0FF', borderColor: isDark ? colors.surface : '#E7F0FF' },
  missionText: { flex: 1, ...sansW('600'), fontSize: 12, lineHeight: 18, letterSpacing: -0.48, color: colors.inkMute, paddingVertical: 7 },
  missionOn: { ...sansW('700'), color: colors.accent },
});
