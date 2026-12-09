import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@/navigation/compat';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import Disclaimer from '../../components/Disclaimer';
import { BodyState, Bullet, DarkChip, HeadRow, LockGate, Para, UnlockButton, SubHead, heroTxt, scoreColor } from '../../components/premium/Kit';
import { Image } from 'expo-image';
import { Closing, InfoRows, SajuIcon, SajuIconName } from '../../components/premium/SajuParts';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PreviewTeaser, TeaserIcon, TeaserRow } from '../../components/premium/PreviewTeaser';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { ReadingReveal, ReadingStepsKind, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { useApp } from '../../context/AppContext';
import { useSharedArg } from '../../context/SharedViewContext';
import { RootStackParamList } from '../../navigation/types';
import { ITEMS, Item, ThemeKind } from '../../services/premium/catalog';
import { pText } from '../../services/premium/helpers';
import { SajuFull, ThemeCareer, ThemeContent, ThemeHints, ThemeLove, ThemeMoney, ThemePreview } from '../../types/premium';
import { Pillar } from '../../types/content';
import { ReadingView, ThemeReading } from '../../types/reading';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { contentChatSource } from '../../services/server/consultApi';
import { EL_LUCK } from '../../services/premium/data';
import { ELEMENT_INFO, STEMS } from '../../data/sajuData';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import { themeSpec } from '../../services/share/shareSpecs';
import { Logo } from '../../components/Mascot';

const THEME_BANNER: Record<ThemeKind, number> = {
  love: require('../../../assets/figma/theme/love-hero.png'),
  money: require('../../../assets/figma/theme/money-hero.png'),
  career: require('../../../assets/figma/theme/career-hero.png'),
};

function ThemeHero({ kind, children }: { kind: ThemeKind; children: React.ReactNode }) {
  return (
    <View style={s.hero}>
      <Image source={THEME_BANNER[kind]} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <View style={s.heroLogo}><Logo height={30.5} /></View>
      {children}
    </View>
  );
}

const THEME_STEPS = { love: 'themeLove', money: 'themeMoney', career: 'themeCareer' } as const satisfies Record<ThemeKind, ReadingStepsKind>;

export default function ThemeScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Theme'>>();
  const { user: u } = useApp();
  // 공유 링크로 열면 공유된 테마
  const sharedArg = useSharedArg();
  const kind = (sharedArg || params?.kind) as ThemeKind;
  const ref = { kind: 'theme', theme: kind } as const;
  const content = usePremiumContent<ThemeContent<ThemeKind> & { details: ThemeDetails }>(ref);
  const { reading, retry } = useReading<ThemeReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<ThemePreview>(ref, !content.open);
  const making = usePreviewMaking(kind, preview.data?.kind === kind, !content.open && !preview.isError, PREVIEW_STEPS[kind].length);
  // 미리보기를 받기 전(만드는 중 포함)에는 잠금 · 가격을 띄우지 않는다
  const previewShown = !making.making && (preview.data?.kind === kind || preview.isError);
  if (!u?.natal) return null;
  const item = ITEMS.theme(kind);
  if (content.open && gate.show) return <ReadingStepsScreen title={item.title} kind={THEME_STEPS[kind]} reading={reading} />;
  const data = content.data?.data; const F = content.data?.F;
  // 상단 요약(무료): 열람했으면 본문에서, 아니면 미리보기에서
  const top = (data ? { kind, ...data } : preview.data?.kind === kind ? preview.data : undefined) as (ThemePreview & Partial<ThemeLove & ThemeMoney & ThemeCareer>) | undefined;
  const spec = data ? themeSpec(u, kind, data) : null;
  let hero: React.ReactNode = <BodyState error={preview.isError} />;
  if (top?.kind === 'love') {
    hero = (
      <ThemeHero kind={kind}>
        <Text style={heroTxt.eyebrow}>나의 연애 스타일</Text>
        <Text style={[heroTxt.summ, { fontSize: 20 }]}>{top.st}</Text>
        <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.82)', marginTop: 6 }}>사주와 MBTI로 읽는 나의 관계 스타일</Text>
      </ThemeHero>
    );
  } else if (top?.kind === 'money') {
    hero = (
      <ThemeHero kind={kind}>
        <Text style={heroTxt.eyebrow}>나의 돈 성향</Text>
        <Text style={[heroTxt.summ, { fontSize: 20 }]}>{top.t.name}</Text>
        <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.82)', marginTop: 4 }}>{top.t.desc}</Text>
      </ThemeHero>
    );
  } else if (top?.kind === 'career') {
    hero = (
      <ThemeHero kind={kind}>
        <Text style={heroTxt.eyebrow}>나에게 맞는 일</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{top.jobs.map((j, i) => <DarkChip key={j} gold={i < 2}>{j}</DarkChip>)}</View>
      </ThemeHero>
    );
  }

  return (
    <Screen talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined} title={item.title} back right={<ShareIconButton item={item} spec={spec} />}>
      <HeadRow item={item} caption={`${pText(u.natal.chart.day)}일주 · ${u.mbti}`} />
      {making.making ? <PreviewMakingCard gate={making} steps={PREVIEW_STEPS[kind]} /> : top ? <PreviewReveal gate={making}>{hero}{content.open ? null : <UnlockButton key={item.key} item={item} style={{ marginTop: 12 }} />}</PreviewReveal> : hero}
      {!content.open ? (previewShown ? <><PreviewReveal gate={making}><ThemeTeaser kind={kind} hints={preview.data?.kind === kind ? preview.data.hints : undefined} item={item} /></PreviewReveal><LockGate key={item.key} item={item} plain /></> : null)
        : data && F ? <ReadingReveal on={gate.appeared}><ThemeBody key={item.key} kind={kind} D={data.details} F={F} reading={reading} onRetry={retry} /></ReadingReveal>
        : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
      {/* 운알이 알림은 풀이를 다 읽은 여기서 (아래 공유·배너까지 내려가지 않아도) */}
      <TalkEnd />
      <ShareCta item={item} spec={spec} />
      <Disclaimer compact mt={24} />
    </Screen>
  );
}

/** 결제 전 · 리포트에 담긴 것 (본문 섹션 제목과 같은 순서) */
const THEME_TOC: Record<ThemeKind, [string, string][]> = {
  love: [
    ['연애 패턴', '시작할 때 · 깊어질 때 · 다툴 때 · 회복할 때'],
    ['매력 포인트', '사주로 본 나의 끌림'],
    ['잘 맞는 사람', '사주 · 띠 · MBTI로 본 인연의 결'],
    ['연애할 때 조심할 점', '반복되는 실수와 푸는 법'],
    ['앞으로 5년 연애 흐름', '해마다 연애운 점수 · 흐름'],
    ['연애운이 좋은 달', '앞으로 1년 안에서'],
    ['연애에 힘이 실리는 대운', '10년 대운 기준'],
    ['지금 할 일', '지금 흐름에 맞춘 행동 · 마지막 한마디'],
  ],
  money: [
    ['돈 버는 방식', '재성으로 본 나의 수입 구조'],
    ['돈 쓰는 습관', '새는 곳과 지키는 법'],
    ['맞춤 관리법', '내 성향에 맞는 저축 · 투자 방식'],
    ['앞으로 5년 재물 흐름', '해마다 재물운 점수 · 흐름'],
    ['재물운이 좋은 달', '앞으로 1년 안에서'],
    ['재물에 힘이 실리는 대운', '10년 대운 기준'],
    ['지금 할 일', '지금 흐름에 맞춘 행동'],
    ['재물 개운법', '행운의 색 · 숫자 · 방향 · 마지막 한마디'],
  ],
  career: [
    ['직업 유형', '타고난 일의 기질'],
    ['잘 맞는 일', '기질별 직군 · 용신 업종'],
    ['일하는 방식', '일할 때의 강점 · 맞는 환경'],
    ['강점과 보완점', '살릴 것과 채울 것'],
    ['앞으로 5년 커리어 흐름', '해마다 커리어운 점수 · 흐름'],
    ['커리어운이 좋은 달', '앞으로 1년 안에서'],
    ['커리어에 힘이 실리는 대운', '10년 대운 기준'],
    ['지금 할 일', '지금 흐름에 맞춘 행동'],
    ['이직·승진·창업 타이밍', '움직일 때와 버틸 때 · 마지막 한마디'],
  ],
};

/** 미리보기 제목 · 캡션: 카드가 실제로 계산한 근거 (연애 = 일간 천간합 · 태어난 해 띠, 재물 = 재성, 커리어 = 십성 분포) */
const THEME_TEASER_HEAD: Record<ThemeKind, [string, string]> = {
  love: ['내 사주 속 연애의 단서', '일간의 짝과 태어난 해 띠로 계산한 것'],
  money: ['내 사주 속 돈의 그릇', '사주 속 재성으로 계산한 것'],
  career: ['내 사주 속 일의 기질', '십성의 분포로 계산한 것'],
};

/** 결제 전 · 원국에서 계산한 유형(제목만) + 목차. 제목 줄은 미리보기가 오면 채운다 (예전 서버면 목차만) */
function ThemeTeaser({ kind, hints, item }: { kind: ThemeKind; hints?: ThemeHints; item: Item }) {
  let rows: TeaserRow[] = [];
  if (hints?.kind === 'love') rows = [
    { icon: <TeaserIcon name="heart" />, label: '끌리는 상대 · 일간', title: hints.partner },
    { icon: <TeaserIcon name="users" />, label: '잘 맞는 띠', title: hints.animals },
    { icon: <TeaserIcon name="luck-season" />, label: '연애운이 좋은 달 · 대운', title: '언제 인연이 가까워지는지' },
  ];
  else if (hints?.kind === 'money') rows = [
    { icon: <TeaserIcon name="database" />, label: '돈 버는 방식 · 재성', title: hints.wealth },
    { icon: <TeaserIcon name="luck-season" />, label: '재물운이 좋은 달 · 대운', title: '언제 벌고 언제 지킬지' },
  ];
  else if (hints?.kind === 'career') rows = [
    { icon: <TeaserIcon name="work" />, label: '직업 유형', title: hints.type },
    { icon: <TeaserIcon name="puzzle" />, label: '일할 때의 리더십', title: hints.leadership },
    { icon: <TeaserIcon name="luck-season" />, label: '이직·승진·창업 타이밍', title: '언제 움직이고 언제 버틸지' },
  ];
  return (
    <PreviewTeaser
      title={THEME_TEASER_HEAD[kind][0]}
      caption={THEME_TEASER_HEAD[kind][1]}
      rows={rows}
      toc={THEME_TOC[kind]}
      item={item}
    />
  );
}

interface ThemeDetails {
  years: { year: number; pillar: Pillar; group: string; score: number }[];
  months: { y: number; m: number; score: number }[];
  periods: { age: number; pillar: Pillar; group: string; score: number }[];
  love?: { partnerStem: number; goodAnimals: string[]; types: string[] };
  money?: { typeName: string; typeDesc: string; wealthCount: number; jeongjae: number; pyeonjae: number };
  career?: { type: string; typeDesc: string; leadership: string; jobs: string[]; yongsinJobs: string[] };
}

const THEME_COLOR: Record<ThemeKind, [string, string, SajuIconName]> = {
  love: [colors.love, colors.loveBg, 'heart'], money: [colors.money, colors.moneyBg, 'database'], career: [colors.work, colors.workBg, 'work'],
};

// 용신 업종 칩 — 칩마다 다른 파스텔 바탕 (Figma Ticker)
const TICKER_BG = ['#E7F0FF', '#DEF4FF', '#E4F6F2', '#F2E7FF', '#DEE5FF'];
function Ticker({ children, i }: { children: React.ReactNode; i: number }) {
  return <View style={[s.ticker, { backgroundColor: isDark ? colors.surface : TICKER_BG[i % TICKER_BG.length] }]}><Text style={s.tickerText}>{children}</Text></View>;
}

// 대운 칸 아이콘 — 테마 색으로 칠한 16px (Figma)
const PERIOD_ICON: Partial<Record<ThemeKind, number>> = {
  love: require('../../../assets/figma/theme/heart.svg'), money: require('../../../assets/figma/theme/database.svg'),
};

/** 점수·시기·유형은 서버 계산값, 글은 AI 풀이 */
function ThemeBody({ kind, D, F, reading, onRetry }: { kind: ThemeKind; D: ThemeDetails; F: SajuFull; reading: ReadingView<ThemeReading> | null; onRetry(): void }) {
  const writing = reading?.status === 'writing';
  const P = reading?.parts ?? {};
  const core = P.core; const timing = P.timing;
  const [color, bg, icon] = THEME_COLOR[kind];
  const name = { love: '연애', money: '재물', career: '커리어' }[kind];
  const pending = (lines = 3) => <PartPending writing={writing} lines={lines} />;
  let n = 0; const no = () => String(++n).padStart(2, '0');

  return (
    <>
      <ReadingBanner reading={reading} onRetry={onRetry} />
      <Card style={{ marginTop: 16 }}>
        {core ? (<><Text style={txt.h3}>{core.headline}</Text><Para>{core.summary}</Para></>) : pending(4)}
      </Card>

      {kind === 'love' ? (
        <>
          {/* AI가 패턴을 비워 둔 예전 풀이는 빈 섹션 대신 섹션째 숨긴다 */}
          {P.core?.pattern?.length === 0 ? null : (
            <>
              <SubHead title={`${no()} · 연애 패턴`} caption="시작할 때 · 깊어질 때 · 다툴 때 · 회복할 때" />
              {P.core?.pattern ? (
                <View style={{ gap: 10 }}>
                  {P.core.pattern.map((x, i) => (
                    <Card key={i}>
                      <Text style={[txt.caption, { color }]}>{['시작할 때', '깊어질 때', '다툴 때', '회복할 때'][i]}</Text>
                      <Text style={[txt.h3, { marginTop: 4 }]}>{x.title}</Text>
                      <Para>{x.text}</Para>
                    </Card>
                  ))}
                </View>
              ) : <Card>{pending(6)}</Card>}
            </>
          )}
          <SubHead title={`${no()} · 매력 포인트`} />
          <Card>{P.core?.charms ? P.core.charms.map((t, i) => <Bullet key={i} color={colors.love}>{t}</Bullet>) : pending()}</Card>
          <SubHead title={`${no()} · 잘 맞는 사람`} caption="사주 · 띠 · MBTI로 본 인연의 결" />
          {D.love ? (
            <View style={s.grid3}>
              {([['끌리는 일간', `${STEMS[D.love.partnerStem].ko}(${STEMS[D.love.partnerStem].hanja})`], ['잘 맞는 띠', D.love.goodAnimals.join('·')], ['잘 맞는 MBTI', D.love.types.join(' ')]] as const).map(([l, v]) => (
                <Card key={l} style={s.cell3}><Text style={txt.caption}>{l}</Text><Text style={{ fontSize: 14, fontWeight: '700', marginTop: 6, color: colors.ink, textAlign: 'center' }}>{v}</Text></Card>
              ))}
            </View>
          ) : null}
          {P.match ? (
            <View style={{ gap: 10, marginTop: 12 }}>
              {P.match.match.map((x, i) => <Card key={i}><Text style={txt.h3}>{x.title}</Text><Para>{x.text}</Para></Card>)}
              <Card>
                <Text style={[txt.caption, { color: colors.thai }]}>부딪히기 쉬운 사람</Text>
                <Text style={[txt.h3, { marginTop: 4 }]}>{P.match.clash.title}</Text>
                <Para>{P.match.clash.text}</Para>
              </Card>
              <Card>
                <Text style={s.label}>내가 호감 있을 때 보이는 신호</Text>
                {P.match.signals.map((t, i) => <Bullet key={i} color={colors.love}>{t}</Bullet>)}
              </Card>
            </View>
          ) : <Card style={{ marginTop: 12 }}>{pending(5)}</Card>}
          <SubHead title={`${no()} · 연애할 때 조심할 점`} />
          <Card>{P.core?.cautions ? P.core.cautions.map((t, i) => <Bullet key={i} color={colors.love}>{t}</Bullet>) : pending()}</Card>
        </>
      ) : null}

      {kind === 'money' ? (
        <>
          <SubHead title={`${no()} · 돈 버는 방식`} caption={D.money ? `재성 ${D.money.wealthCount}개 · 정재 ${D.money.jeongjae} · 편재 ${D.money.pyeonjae}` : undefined} />
          {P.core?.earn ? (
            <>
              <Card><Para mt={0}>{P.core.earn.text}</Para></Card>
              <View style={{ gap: 10, marginTop: 10 }}>{P.core.earn.ways.map((x, i) => <Card key={i}><Text style={txt.h3}>{x.title}</Text><Para>{x.text}</Para></Card>)}</View>
            </>
          ) : <Card>{pending(5)}</Card>}
          <SubHead title={`${no()} · 돈 쓰는 습관`} />
          <Card>
            {P.core?.spend ? (<><Para mt={0}>{P.core.spend.text}</Para><Text style={[s.label, { marginTop: 12 }]}>돈이 새기 쉬운 곳</Text>{P.core.spend.leaks.map((t, i) => <Bullet key={i} color={colors.money}>{t}</Bullet>)}</>) : pending(4)}
          </Card>
          <SubHead title={`${no()} · 맞춤 관리법`} />
          <Card>
            {P.core?.manage ? (<><Para mt={0}>{P.core.manage.text}</Para><Text style={[s.label, { marginTop: 12 }]}>재물 습관</Text>{P.core.manage.habits.map((t, i) => <Bullet key={i} color={colors.money}>{t}</Bullet>)}</>) : pending(4)}
          </Card>
        </>
      ) : null}

      {kind === 'career' && D.career ? (
        <>
          <SubHead title={`${no()} · 직업 유형`} />
          <Card>
            <Text style={txt.h3}>{D.career.type}</Text>
            <Text style={[txt.small, { marginTop: 2 }]}>{D.career.typeDesc}</Text>
            {P.core ? <Para mt={10}>{P.core.type}</Para> : pending()}
          </Card>
          <SubHead title={`${no()} · 잘 맞는 일`} caption="위의 기질별 직군과 용신 업종에서" />
          <Text style={s.tickerLabel}>용신 {ELEMENT_INFO[F.yong].ko}({ELEMENT_INFO[F.yong].hanja})의 업종</Text>
          <View style={s.chips}>{D.career.yongsinJobs.map((j, i) => <Ticker key={j} i={i}>{j}</Ticker>)}</View>
          {P.core ? <View style={{ gap: 10, marginTop: 12 }}>{P.core.jobs.map((x, i) => <Card key={i}><Text style={txt.h3}>{x.title}</Text><Para>{x.text}</Para></Card>)}</View> : <Card style={{ marginTop: 12 }}>{pending(5)}</Card>}
          <SubHead title={`${no()} · 일하는 방식`} />
          <Card>
            {P.core ? (
              <>
                <Para mt={0}>{P.core.style}</Para>
                <Text style={[s.label, { marginTop: 14 }]}>리더십 · {D.career.leadership}</Text>
                <Para mt={4}>{P.core.leadership}</Para>
                <Text style={[s.label, { marginTop: 14 }]}>맞는 환경</Text>
                <Para mt={4}>{P.core.environment}</Para>
              </>
            ) : pending(6)}
          </Card>
          <SubHead title={`${no()} · 강점과 보완점`} />
          <Card>
            {P.core ? (
              <>
                <Text style={[s.label, { color: colors.success }]}>강점</Text>
                {P.core.strengths.map((t, i) => <Bullet key={i} color={colors.success}>{t}</Bullet>)}
                <Text style={[s.label, { color: colors.thai, marginTop: 12 }]}>보완점</Text>
                {P.core.weaknesses.map((t, i) => <Bullet key={i} color="#C27A2C">{t}</Bullet>)}
              </>
            ) : pending(5)}
          </Card>
        </>
      ) : null}

      <SubHead title={`${no()} · 앞으로 5년 ${name} 흐름`} />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {D.years.map((x, i) => {
          const t = timing?.years[i];
          return (
            <View key={x.year} style={[s.yrow, i ? s.topLine : null]}>
              <View style={s.between}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.ink }}>{x.year}년 <Text style={[txt.caption, { fontWeight: '500' }]}>{pText(x.pillar)} · {x.group}</Text></Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: scoreColor(x.score) }}>{x.score}</Text>
              </View>
              <View style={s.track}><View style={[s.fill, { width: `${Math.max(0, Math.min(100, (x.score - 40) / 0.59))}%`, backgroundColor: color }]} /></View>
              {t ? <Text style={[txt.bodyStrong, { marginTop: 6 }]}>{t.title}</Text> : null}
              {t ? <Text style={[txt.small, { marginTop: 2 }]}>{t.text}</Text> : <PartPending writing={writing} lines={1} />}
            </View>
          );
        })}
      </Card>

      <SubHead title={`${no()} · ${name}운이 좋은 달`} caption="앞으로 1년 안에서" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {D.months.map(x => (
          <View key={`${x.y}-${x.m}`} style={[s.mtile, { backgroundColor: bg }]}>
            <Text style={txt.caption}>{x.y}년</Text>
            <Text style={{ fontSize: 22, fontWeight: '700', color }}>{x.m}월</Text>
            <Text style={txt.small}>{x.score}점</Text>
          </View>
        ))}
      </View>
      {timing ? <Card style={{ marginTop: 10 }}>{timing.months.map((t, i) => <Bullet key={i} color={color}>{t}</Bullet>)}</Card> : writing ? <Card style={{ marginTop: 10 }}>{pending()}</Card> : null}

      <SubHead title={`${no()} · ${name}에 힘이 실리는 대운`} caption="10년 대운 기준" />
      {D.periods.length ? (
        <View style={{ gap: 10 }}>
          {D.periods.map((p, i) => (
            <Card key={p.age}>
              <View style={s.between}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={s.iconBox}>{PERIOD_ICON[kind] ? <Image source={PERIOD_ICON[kind]} style={{ width: 16, height: 16 }} contentFit="contain" /> : <SajuIcon name={icon} />}</View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>{p.age}~{p.age + 9}세 <Text style={[txt.caption, { fontWeight: '500' }]}>{pText(p.pillar)} · {p.group}</Text></Text>
                </View>
                <Text style={{ fontWeight: '700', color: scoreColor(p.score) }}>{p.score}</Text>
              </View>
              {timing?.periods[i] ? <Para>{timing.periods[i]}</Para> : pending(2)}
            </Card>
          ))}
        </View>
      ) : <Card><Para mt={0}>앞으로의 대운은 {name}이 한꺼번에 몰리기보다 고르게 흐르는 편이에요. 해마다의 흐름을 참고해 꾸준히 쌓아 가세요.</Para></Card>}

      <SubHead title={`${no()} · 지금 할 일`} />
      <Card>{timing ? <Para mt={0}>{timing.now}</Para> : pending()}</Card>
      {kind === 'career' ? (
        <>
          <SubHead title={`${no()} · 이직·승진·창업 타이밍`} />
          <Card>{timing?.move ? <Para mt={0}>{timing.move}</Para> : pending()}</Card>
        </>
      ) : null}
      {kind === 'money' ? (
        <>
          <SubHead title={`${no()} · 재물 개운법`} />
          <InfoRows rows={[['luck-color-gold', '지갑 · 소품 색', EL_LUCK[F.yong].color], ['luck-direction-gold', '돈이 들어오는 방향', EL_LUCK[F.yong].dir], ['luck-number-gold', '행운의 숫자', EL_LUCK[F.yong].num]]} />
          {timing?.luck ? <Card style={{ marginTop: 10 }}><Para mt={0}>{timing.luck}</Para></Card> : null}
          <Text style={s.moneyNote}>투자·대출 등 금전 결정은 운세가 아닌 전문가 상담을 바탕으로 해주세요.</Text>
        </>
      ) : null}
      {core ? <Closing title="마지막 한마디" top={3} style={{ marginTop: kind === 'career' ? 32 : 16 }}>{core.closing}</Closing> : null}
    </>
  );
}

const s = StyleSheet.create({
  hero: { minHeight: 140, marginTop: 12, borderRadius: 12, overflow: 'hidden', backgroundColor: '#0B193D', paddingHorizontal: 16, paddingTop: 44, paddingBottom: 20 },
  heroLogo: { position: 'absolute', top: 12, left: 16 },
  mtile: { flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, borderRadius: radius.lg },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  // 용신 업종: 섹션 왼쪽 끝에서 6 들여 놓는다 (Figma x 30)
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 8, paddingHorizontal: 6 },
  tickerLabel: { ...sansW('600'), fontSize: 12, lineHeight: 17, letterSpacing: -0.48, color: isDark ? colors.ink : '#000000', marginBottom: 8, paddingHorizontal: 6 },
  ticker: { height: 32, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 30 },
  tickerText: { ...sansW('600'), fontSize: 13, color: isDark ? colors.ink : '#000000', opacity: 0.8 },
  iconBox: { width: 31, height: 31, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  grid3: { flexDirection: 'row', gap: 8 },
  cell3: { flex: 1, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: colors.inkSub },
  moneyNote: { ...sansW('700'), fontSize: 12, lineHeight: 17, letterSpacing: -0.48, color: isDark ? colors.inkMute : '#838383', textAlign: 'center', marginTop: 16 },
  yrow: { paddingVertical: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden', marginTop: 8 },
  fill: { height: 6, borderRadius: 3 },
});
