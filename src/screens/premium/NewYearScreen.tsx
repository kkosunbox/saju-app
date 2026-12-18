import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { RouteProp, useNavigation, useRoute } from '@/navigation/compat';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import ScoreRing from '../../components/ScoreRing';
import ScoreBar from '../../components/ScoreBar';
import Disclaimer from '../../components/Disclaimer';
import { BodyState, Bullet, ChipSelect, HeadRow, LockGate, UnlockButton, MonthLine, Para, Tip, scoreColor } from '../../components/premium/Kit';
import { Logo } from '../../components/Mascot';
import { Closing, InfoRows, Para as LuckPara, SajuHeading, SajuIconName, SubHead } from '../../components/premium/SajuParts';
import BitterCard from '../../components/premium/BitterCard';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PreviewTeaser, TeaserIcon } from '../../components/premium/PreviewTeaser';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { ReadingReveal, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { useApp } from '../../context/AppContext';
import { useSharedArg, useSharedView } from '../../context/SharedViewContext';
import { RootStackParamList } from '../../navigation/types';
import { ITEMS, Item, newYearFor } from '../../services/premium/catalog';
import { newYearOf } from '../../services/promo/promos';
import { useScopedPremium } from '../../context/ContentScopeContext';
import { CATS, pText } from '../../services/premium/helpers';
import { SajuFull, YearData, YearPreview } from '../../types/premium';
import { Pillar } from '../../types/content';
import { ReadingView, YearReading } from '../../types/reading';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { contentChatSource } from '../../services/server/consultApi';
import { EL_LUCK } from '../../services/premium/data';
import { BRANCHES, STEMS } from '../../data/sajuData';
import { colors, isDark } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import { newYearSpec } from '../../services/share/shareSpecs';

type FieldKey = 'money' | 'work' | 'love' | 'health' | 'people' | 'study';

export default function NewYearScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'NewYear'>>();
  const { user: u, today } = useApp();
  const { owned } = useScopedPremium();
  const cy = Number(today.slice(0, 4));
  // 공유 링크로 열면 공유된 해만 (해 고르기는 숨긴다)
  const sharedArg = useSharedArg();
  // 기본은 홈 배너와 같은 해 (11월부터는 새해)
  const [y, setY] = useState(sharedArg ? Number(sharedArg) : Number(params?.year) || newYearOf(today));
  const ref = { kind: 'newyear', year: y } as const;
  const content = usePremiumContent<YearContent>(ref);
  const { reading, retry } = useReading<YearReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<YearPreview>(ref, !content.open);
  const making = usePreviewMaking(`newyear-${y}`, !!preview.data, !content.open && !preview.isError, PREVIEW_STEPS.newyear.length);
  // 미리보기를 받기 전(만드는 중 포함)에는 잠금 · 가격을 띄우지 않는다
  const previewShown = !making.making && (!!preview.data || preview.isError);
  if (!u) return null;
  // 그해 월별 상세운세를 이미 연 달은 40알씩 빼서 판다
  const item = content.open ? ITEMS.newyear(y) : newYearFor(y, owned);
  if (content.open && gate.show) return <ReadingStepsScreen title="신년운세" kind="year" reading={reading} />;
  const D = content.data?.data; const F = content.data?.F;
  const top: YearPreview | undefined = D ?? preview.data;
  const idiom = top?.idiom ?? null;
  const spec = D ? newYearSpec(u, D) : null;

  return (
    <Screen talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined} title="신년운세" back right={<ShareIconButton item={item} spec={spec} />}>
      <HeadRow item={item} caption={`${top ? top.myAnimal + '띠 · ' : ''}${u.mbti}`} />
      {sharedArg === null ? <ChipSelect<number> items={[[cy, cy + '년', '올해'], [cy + 1, cy + 1 + '년', '새해 미리보기']]} value={y} onChange={setY} /> : null}
      {making.making ? <PreviewMakingCard gate={making} steps={PREVIEW_STEPS.newyear} title={`${y}년 미리보기를 만들고 있어요`} />
      : top && idiom ? (
        <PreviewReveal gate={making}><View style={s.hero}>
          <Image source={YEAR_HERO[y] ?? DEFAULT_YEAR_HERO} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          <View style={s.heroLogo}><Logo height={LOGO_H} /></View>
          <Text style={s.eyebrow}>{y}년 {STEMS[top.yp.stem].ko}{BRANCHES[top.yp.branch].ko}년 · {top.animal}의 해</Text>
          <Text accessibilityRole="header" style={s.idiom}>{idiom[0]}</Text>
          <View style={{ marginTop: 7 }}><ScoreRing key={y} score={top.total} size={96} stroke={7} color="#8B8050" gradientEndColor={IDIOM_GOLD} track="#535353" fontSize={32} label="올해 종합" /></View>
          <Text style={s.idiomLine}>{idiom[1]} · {idiom[2]}</Text>
          <View style={s.chips}>{top.kws.map(k => <View key={k} style={s.chip}><Text style={s.chipText}>{k}</Text></View>)}</View>
        </View>{content.open ? null : <UnlockButton key={item.key} item={item} style={{ marginTop: 12 }} />}</PreviewReveal>
      ) : <BodyState error={preview.isError} />}
      {!content.open ? (previewShown ? <><PreviewReveal gate={making}><YearTeaser y={y} hints={preview.data?.hints} item={item} /></PreviewReveal><LockGate key={item.key} item={item} plain /></> : null)
        : D ? <ReadingReveal on={gate.appeared}><NewYearBody D={D} F={F ?? null} reading={reading} onRetry={retry} /></ReadingReveal>
        : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
      {/* 운알이 알림은 풀이를 다 읽은 여기서 (아래 공유·배너까지 내려가지 않아도) */}
      <TalkEnd />
      <ShareCta item={item} spec={spec} />
      <Disclaimer compact mt={24} />
    </Screen>
  );
}

/** 결제 전 · 리포트에 담긴 것 (본문 섹션 제목과 같은 순서) */
const yearToc = (y: number): [string, string][] => [
  [`${y}년 총운`, '올해를 한 줄로 · 전체 흐름'],
  ['올해의 사주 기운', '천간·지지 십성 · 12운성이 내게 주는 뜻'],
  ['10년 대운 속의 올해', '지금 대운의 몇 년째인지 · 대운과 올해가 만나는 모양'],
  ['특별한 기운', '띠 궁합 · 신살 · 합충 · 삼재'],
  ['분야별 6대 운세', '재물 · 일 · 연애 · 건강 · 관계 · 공부, 분야마다 전략'],
  ['올해 나를 돕는 사람', '올해 들어오는 인연 · 귀인 띠 · 잘 맞는 띠 · 맞춰 갈 띠'],
  ['12개월 흐름', `달마다 한 줄 · ${y}년 1~12월 상세운세 포함`],
  ['분기 전략', '1~4분기에 할 일'],
  [`${y}년 개운법`, '행운의 색·숫자·방향 · 습관으로 만들 것'],
  ['주의할 점', '조심할 것 · 올해를 위한 한마디'],
];

/** 결제 전 · 그해 세운에서 계산한 기운(제목만) + 목차. 제목 줄은 미리보기가 오면 채운다 (예전 서버면 목차만) */
function YearTeaser({ y, hints, item }: { y: number; hints?: YearPreview['hints']; item: Item }) {
  return (
    <PreviewTeaser
      title={`${y}년, 내게 들어오는 것`}
      caption="내 사주와 그해 기운으로 계산한 것"
      rows={hints ? [
        { icon: <TeaserIcon name="puzzle" />, label: '올해 들어오는 기운 · 십성과 12운성', title: hints.energy },
        { icon: <TeaserIcon name="saju" />, label: '특별한 기운', title: hints.special },
        { icon: <TeaserIcon name="field-money" />, label: '가장 힘이 실리는 분야', title: hints.field },
        { icon: <TeaserIcon name="luck-season" />, label: '12개월 흐름', title: '언제 움직이고 언제 조심할지' },
      ] : []}
      toc={yearToc(y)}
      item={item}
      tocCaption={`${yearToc(y).length}개 섹션 · 월별 상세운세 포함`}
    />
  );
}

interface YearDetails {
  stemTenGod: string; branchTenGod: string; stage: string;
  flags: { key: string; label: string }[]; samjae: string | null; spouseYear: boolean;
  fields: { key: FieldKey; label: string; score: number }[];
  months: { m: number; pillar: Pillar; tenGod: string }[];
  /** 올해가 걸친 대운 (첫 대운 전이면 null) · 예전 서버는 없다 */
  daeun?: YearDaeun | null;
  people?: YearPeople;
}
interface YearDaeun {
  ages: string; pillar: Pillar; stemGroup: string; branchGroup: string;
  /** 대운의 몇 년째 (1이면 올해 바뀌는 해) */
  yearOf: number;
  previous: { ages: string; pillar: Pillar } | null; next: { ages: string; pillar: Pillar } | null;
  meet: { key: string; label: string }[]; toneLabel: string;
}
type PeopleKey = 'gwiin' | 'good' | 'careful';
type YearPeople = Record<PeopleKey, string[]>;
type YearContent = YearData & { details: YearDetails };

// Figma 운픽_16 분야 카드: 입체 아이콘(20 틀)과 분야별 막대 색
const FIELD_ICON: Record<FieldKey, SajuIconName> = { money: 'field-money', work: 'field-work', love: 'field-love', health: 'field-health', people: 'field-people', study: 'field-study' };
const FIELD_BAR: Record<FieldKey, string> = { money: '#FCA542', work: '#7E4607', love: '#E77A7A', health: '#B13535', people: '#5FB884', study: colors.purpleSoft };
// 달 카드 아래 분야 점수 이름 (Figma 문구)
const CAT_LABEL: Record<(typeof CATS)[number], string> = { love: '인연운', money: '재물운', work: '학업운', relationship: '대인운' };

/** 점수·간지·신살은 서버 계산값, 글은 AI 풀이 */
function NewYearBody({ D, F, reading, onRetry }: { D: YearContent; F: SajuFull | null; reading: ReadingView<YearReading> | null; onRetry(): void }) {
  const nav = useNavigation();
  const y = D.y; const X = D.details;
  const writing = reading?.status === 'writing';
  const { overview, fields, months, context } = reading?.parts ?? {};
  // 대운 속의 올해 · 올해의 사람은 newyear-v14부터 · 그 전에 산 신년운세는 예전 화면 그대로 (다시 쓰지 않는다)
  const hasContext = (!!context || writing) && X.daeun !== undefined;
  // 섹션 번호는 보이는 섹션 순서대로
  let no = 0;
  const num = () => String(++no).padStart(2, '0');
  // 공유 링크로 연 사람은 그 달 상세운세가 없으니 이동하지 않는다
  const shared = useSharedView();
  const goMonth = shared ? undefined : (m: number) => nav.navigate('Monthly', { y, m });
  const L = F ? EL_LUCK[F.yong] : null;

  return (
    <>
      <ReadingBanner reading={reading} onRetry={onRetry} />

      <SubHead title={`${num()} · ${y}년 총운`} />
      <Card>
        {overview ? (
          <>
            <Text style={txt.h3}>{overview.headline}</Text>
            <Para>{overview.summary}</Para>
          </>
        ) : <PartPending writing={writing} lines={4} />}
      </Card>
      {/* 총운의 첫인상 바로 뒤에: 올해 가장 조심할 건 바깥이 아니라 내 버릇 (newyear-v24-bitter부터) */}
      <BitterCard bitter={overview?.bitter} label="올해 내 발목을 잡을 버릇" style={{ marginTop: 12 }} />

      <SubHead title={`${num()} · 올해의 사주 기운`} caption="세운(歲運)과 나의 관계" />
      <View style={s.grid3}>
        {([['천간 십성', X.stemTenGod], ['지지 십성', X.branchTenGod], ['12운성', X.stage]] as const).map(([l, v]) => (
          <Card key={l} style={s.cell3}>
            <Text style={txt.caption}>{l}</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', marginTop: 6, color: colors.purple }}>{v}</Text>
          </Card>
        ))}
      </View>
      {overview ? <Card style={{ marginTop: 12 }}><Para mt={0}>{overview.energy}</Para></Card> : writing ? <Card style={{ marginTop: 12 }}><PartPending writing lines={3} /></Card> : null}

      {hasContext ? (
        <>
          <SubHead title={`${num()} · 10년 대운 속의 올해`} caption={X.daeun ? `${X.daeun.ages} 대운의 ${X.daeun.yearOf}년째` : '첫 대운을 앞둔 해'} />
          {X.daeun ? <DaeunStrip d={X.daeun} /> : null}
          <Card style={X.daeun ? { marginTop: 10 } : undefined}>
            {context ? (
              <>
                <Text style={txt.h3}>{context.daeun.headline}</Text>
                <Para>{context.daeun.text}</Para>
                {context.daeun.turn ? <Tip title={X.daeun?.yearOf === 1 ? '대운이 바뀌는 해' : '다음 대운을 준비할 때'} style={{ marginTop: 10 }}>{context.daeun.turn}</Tip> : null}
              </>
            ) : <PartPending writing={writing} lines={4} />}
          </Card>
        </>
      ) : null}

      <SubHead title={`${num()} · 특별한 기운`} caption="띠 궁합 · 신살 · 합충 · 삼재" />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 18 }}>
        {X.flags.map((f, i) => (
          <View key={f.key} style={[s.flag, i ? s.topLine : null]}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.purpleSoft }}>{FLAG_ICON[f.key.startsWith('zodiac') ? 'zodiac' : f.key] ?? '氣'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{f.label}</Text>
              {overview?.flags[i] ? <Text style={[txt.body, { fontSize: 14, marginTop: 2 }]}>{overview.flags[i]}</Text> : <PartPending writing={writing} lines={2} />}
            </View>
          </View>
        ))}
        {X.samjae ? null : (
          <View style={[s.flag, s.topLine]}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.purpleSoft }}>安</Text>
            <View style={{ flex: 1 }}><Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>삼재 아님</Text><Text style={[txt.body, { fontSize: 14, marginTop: 2 }]}>{D.myAnimal}띠는 올해 삼재에 해당하지 않아요.</Text></View>
          </View>
        )}
      </Card>

      <SubHead title={`${num()} · 분야별 6대 운세`} />
      <View style={{ gap: 10 }}>
        {X.fields.map(f => {
          const t = fields?.[f.key];
          return (
            <Card key={f.key}>
              <View style={s.between}>
                <SajuHeading title={f.label} icon={FIELD_ICON[f.key]} />
                <Text style={{ fontSize: 18, fontWeight: '700', color: scoreColor(f.score) }}>{f.score}</Text>
              </View>
              <View style={{ marginTop: 10, marginBottom: 2 }}><ScoreBar value={f.score} color={FIELD_BAR[f.key]} /></View>
              {t ? (
                <>
                  <Text style={[txt.bodyStrong, { marginTop: 8 }]}>{t.headline}</Text>
                  <Para>{t.text}</Para>
                  <Tip title="올해의 전략" style={{ marginTop: 10 }}>{t.strategy}</Tip>
                </>
              ) : <PartPending writing={writing} lines={3} />}
            </Card>
          );
        })}
      </View>

      {hasContext && X.people ? (
        <>
          <SubHead title={`${num()} · 올해 나를 돕는 사람`} caption="올해 들어오는 인연 · 띠로 본 귀인과 궁합" />
          <Card>
            {context ? (
              <>
                <Text style={txt.h3}>{context.people.headline}</Text>
                <Para>{context.people.arrives}</Para>
              </>
            ) : <PartPending writing={writing} lines={3} />}
          </Card>
          <Card style={{ marginTop: 10, paddingVertical: 4, paddingHorizontal: 18 }}>
            {PEOPLE_ROWS.filter(([k]) => X.people![k].length).map(([k, mark, label], i) => (
              <View key={k} style={[s.flag, i ? s.topLine : null]}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: colors.purpleSoft }}>{mark}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{label} · {X.people![k].join('·')}띠</Text>
                  {context?.people[k] ? <Text style={[txt.body, { fontSize: 14, marginTop: 2 }]}>{context.people[k]}</Text> : <PartPending writing={writing} lines={2} />}
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SubHead title={`${num()} · 12개월 흐름`} caption={shared ? '달마다 들어오는 기운' : `${y}년 1~12월 상세운세가 함께 열려 있어요 · 달을 누르면 이어서 볼 수 있어요`} captionStyle={{ letterSpacing: -0.91 }} />
      <MonthLine months={D.months} onPress={goMonth} />
      <View style={{ gap: 10, marginTop: 12 }}>
        {D.months.map((x, i) => {
          const mp = X.months[i]; const t = months?.months[i];
          return (
            <Card key={x.m} onPress={goMonth && (() => goMonth(x.m))} accessibilityLabel={`${x.m}월 상세운세`}>
              <View style={s.between}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: colors.ink }}>{x.m}월</Text>
                  <Text style={txt.caption}>{pText(mp.pillar)} · {mp.tenGod}</Text>
                </View>
                <Text style={{ fontSize: 17, fontWeight: '700', color: scoreColor(x.total) }}>{x.total}</Text>
              </View>
              {t ? (
                <>
                  <Text style={[txt.bodyStrong, { marginTop: 6 }]}>{t.title}</Text>
                  <Text style={[txt.body, { fontSize: 14, marginTop: 2 }]}>{t.text}</Text>
                </>
              ) : <PartPending writing={writing} lines={2} />}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {CATS.map(c => <Text key={c} style={s.catScore}>{CAT_LABEL[c]} · {x[c]}</Text>)}
              </View>
              {goMonth ? <Text style={s.monthMore}>{x.m}월 상세운세 보기 ›</Text> : null}
            </Card>
          );
        })}
      </View>

      <SubHead title={`${num()} · 분기 전략`} />
      <View style={s.grid2}>
        {D.qs.map((v, i) => {
          const t = months?.quarters[i];
          return (
            <Card key={i} style={s.cell2}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.purpleSoft }}>{i + 1}분기 · {i * 3 + 1}~{i * 3 + 3}월</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', marginTop: 4, color: scoreColor(v) }}>{v}</Text>
              {t ? (
                <>
                  <Text style={[txt.bodyStrong, { marginTop: 2, fontSize: 14 }]}>{t.title}</Text>
                  <Text style={[txt.small, { marginTop: 4 }]}>{t.text}</Text>
                </>
              ) : <PartPending writing={writing} lines={2} />}
            </Card>
          );
        })}
      </View>

      <SubHead title={`${num()} · ${y}년 개운법`} />
      {L ? <InfoRows rowStyle={{ paddingRight: 20 }} rows={[['luck-color', '올해의 행운의 색', L.color], ['luck-number', '행운의 숫자', L.num], ['luck-direction', '좋은 방향', L.dir], ['luck-items', '곁에 두면 좋은 물건', L.items]]} /> : null}
      {overview ? (
        <Card style={{ marginTop: 16 }}>
          <LuckPara mt={0}>{overview.luck.text}</LuckPara>
          <Text style={[s.label, { marginTop: 16 }]}>올해 습관으로 만들 것</Text>
          <View style={{ marginTop: 6 }}>{overview.luck.actions.map((t, i) => <Bullet key={i}>{t}</Bullet>)}</View>
        </Card>
      ) : writing ? <Card style={{ marginTop: 12 }}><PartPending writing /></Card> : null}

      <SubHead title={`${num()} · 주의할 점`} />
      {overview ? (
        <>
          <Card style={s.caution}>{overview.cautions.map((t, i) => <Bullet key={i} color={CAUTION_DOT}>{t}</Bullet>)}</Card>
          <Closing title="올해를 위한 한마디" top={10}>{overview.closing}</Closing>
        </>
      ) : <Card><PartPending writing={writing} lines={3} /></Card>}
    </>
  );
}

const PEOPLE_ROWS: [PeopleKey, string, string][] = [['gwiin', '貴', '귀인 띠'], ['good', '合', '잘 맞는 띠'], ['careful', '和', '맞춰 갈 띠']];

/** 지금 대운 간지 · 10년 중 올해 자리(칸) · 대운과 올해가 만나는 모양 */
function DaeunStrip({ d }: { d: YearDaeun }) {
  const group = (g: string) => g.split('(')[0];
  const chips = [d.toneLabel, ...d.meet.map(m => m.label)];
  return (
    <Card>
      <View style={s.between}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <Text style={s.daeunHanja}>{STEMS[d.pillar.stem].hanja}{BRANCHES[d.pillar.branch].hanja}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{STEMS[d.pillar.stem].ko}{BRANCHES[d.pillar.branch].ko} 대운 · {d.ages}</Text>
            <Text style={[txt.caption, { marginTop: 2 }]}>천간 {group(d.stemGroup)} · 지지 {group(d.branchGroup)}</Text>
          </View>
        </View>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.purple }}>{d.yearOf}<Text style={txt.caption}> / 10년</Text></Text>
      </View>
      <View style={s.decade} accessibilityLabel={`10년 중 ${d.yearOf}년째`}>
        {Array.from({ length: 10 }, (_, i) => (
          <View key={i} style={[s.decadeCell, { backgroundColor: i + 1 === d.yearOf ? colors.purple : i + 1 < d.yearOf ? colors.purpleSoft : colors.lineStrong, opacity: i + 1 < d.yearOf ? 0.45 : 1 }]} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {chips.map(c => <Text key={c} style={s.meetChip}>{c}</Text>)}
      </View>
    </Card>
  );
}

const CAUTION_DOT = '#E54D4D';
const CAUTION_BG = '#FFF2F2';
const DEFAULT_YEAR_HERO = require('../../../assets/figma/new-year/hero.webp');
const YEAR_HERO: Partial<Record<number, number>> = {
  2026: require('../../../assets/figma/new-year/hero-2026.webp'),
  2027: require('../../../assets/figma/new-year/hero-2027.webp'),
};
// Figma 운픽_16 상단 카드: 흰 로고 레터링이 28.76×16 — Logo 는 65×55 틀이라 너비에 맞춘 높이
const LOGO_H = 28.76 / 65 * 55;
const IDIOM_GOLD = '#F2DE6B';
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const FLAG_ICON: Record<string, string> = { zodiac: '合', dohwa: '桃', yeokma: '驛', gwiin: '貴', dayClash: '沖', dayHap: '人', samjae: '災' };

const s = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  // 두 연도 모두 Figma 327×264: 링 y=73, 설명 y=177, 칩 y=212.
  // 넓은 화면은 같은 배경 비율을 유지하고, 늘어난 높이를 위아래로 나눈다.
  hero: { aspectRatio: 327 / 264, minHeight: 264, marginTop: 12, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingTop: 18, paddingBottom: 34, paddingHorizontal: 16, backgroundColor: colors.heroBg },
  heroLogo: { position: 'absolute', left: 12, top: 9 },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#DDDDDD', textAlign: 'center', ...TIGHT },
  // Figma 줄 높이 18은 26px 글자에 너무 낮아 26으로 두고 위 간격을 4로 줄여 글자 위치를 맞춘다
  idiom: { ...sansW('700'), fontSize: 26, lineHeight: 26, letterSpacing: -1.3, color: colors.white, marginTop: 4, textAlign: 'center', ...TIGHT },
  idiomLine: { ...sansW('600'), fontSize: 14, lineHeight: 18, letterSpacing: -0.7, color: IDIOM_GOLD, marginTop: 8, textAlign: 'center', ...TIGHT },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 17 },
  // Figma 테두리 0.5는 바깥에 그려 크기에 안 들어가므로 안쪽 여백에서 그만큼 뺀다 (18 높이)
  chip: { paddingHorizontal: 3.5, paddingVertical: 1.5, borderRadius: 5, borderWidth: 0.5, borderColor: colors.white },
  chipText: { ...sansW('600'), fontSize: 12, lineHeight: 14, letterSpacing: 0, color: colors.white, opacity: 0.8, ...TIGHT },
  grid3: { flexDirection: 'row', gap: 8 },
  cell3: { flex: 1, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell2: { width: '47%', flexGrow: 1, padding: 16 },
  flag: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 14 },
  label: { ...sansW('600'), fontSize: 16, lineHeight: 19, letterSpacing: -0.8, color: colors.ink },
  monthMore: { ...sansW('600'), fontSize: 13, lineHeight: 16, letterSpacing: -0.65, color: colors.purple, marginTop: 10, textAlign: 'right' },
  catScore: { ...sansW('500'), fontSize: 11, lineHeight: 13, letterSpacing: -0.55, color: colors.inkMute },
  caution: { backgroundColor: isDark ? colors.card : CAUTION_BG },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  daeunHanja: { fontSize: 24, fontWeight: '800', color: colors.purple, letterSpacing: 1 },
  decade: { flexDirection: 'row', gap: 4, marginTop: 14 },
  decadeCell: { flex: 1, height: 8, borderRadius: 4 },
  meetChip: { ...sansW('600'), fontSize: 12, lineHeight: 14, letterSpacing: -0.5, color: colors.purple, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface },
});

