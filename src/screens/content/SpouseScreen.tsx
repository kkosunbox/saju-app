import React from 'react';
import { useNavigation } from '@/navigation/compat';
import { router } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import Disclaimer from '../../components/Disclaimer';
import FreeContentRow from '../../components/home/FreeContentRow';
import PromoSlot from '../../components/PromoSlot';
import { BodyState, Bullet, HeadRow, LockGate, Para, SubHead, Tip } from '../../components/premium/Kit';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { ReadingReveal, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { ReadingView, SpouseReading } from '../../types/reading';
import { useApp } from '../../context/AppContext';
import { useContentScope, useScopedPremium } from '../../context/ContentScopeContext';
import { PreviewTeaser, TeaserRow } from '../../components/premium/PreviewTeaser';
import PrimaryButton from '../../components/PrimaryButton';
import { useSharedView } from '../../context/SharedViewContext';
import { ITEMS, Item } from '../../services/premium/catalog';
import { pText } from '../../services/premium/helpers';
import { promosOf } from '../../services/promo/promos';
import { SpousePreview, SpouseReport, SpouseWhy } from '../../types/premium';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { contentChatSource } from '../../services/server/consultApi';
import { ELEMENT_INFO } from '../../data/sajuData';
import { MBTI_INFO } from '../../data/mbtiData';
import { colors, isDark } from '../../theme/colors';
import { fonts, radius, sansW, SCREEN_PX, txt } from '../../theme/typography';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import { spouseSpec } from '../../services/share/shareSpecs';
import FriendCompare from '../../components/FriendCompare';
import LoadingScreen from '../../components/LoadingScreen';
import { Logo } from '../../components/Mascot';
import SpouseShareSpotlight, { useSpouseShareSpotlight } from './SpouseShareSpotlight';
import { spousePortraitFor } from './spousePortraits';
import { useExperiment } from '../../services/experiments';
import { trackAction } from '../../services/screenViews';

/** 프리미엄: 미래 배우자 리포트 — 첫 화면은 무료로 보여주고 나머지는 잠금 */
export default function SpouseScreen() {
  const { user: u, account, today } = useApp();
  const nav = useNavigation();
  const profileId = useContentScope()?.profileId ?? undefined;
  const shared = useSharedView();
  const { openUnlock } = useScopedPremium();
  const content = usePremiumContent<SpouseReport>({ kind: 'spouse' });
  const { reading, retry } = useReading<SpouseReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<SpousePreview>({ kind: 'spouse' }, !content.open);
  const making = usePreviewMaking('spouse', !!preview.data, !content.open && !preview.isError, PREVIEW_STEPS.spouse.length);
  const spotlight = useSpouseShareSpotlight(content.open && !!content.data?.data && !gate.show && !making.making);
  // A/B: 결제 전 화면 (services/experiments.ts). 그룹이 정해지기 전엔 잠긴 부분을 그리지 않는다
  const variant = useExperiment('spouse_preview');
  const lockedShown = !content.open && !!preview.data && !making.making && !!variant && !shared;
  // 잠긴 화면을 본 그룹을 남긴다 (게스트가 가입하면 회원으로 한 번 더). 루트의 화면 기록이 이 화면으로 바뀐 뒤 보내도록 한 틱 미룬다
  React.useEffect(() => {
    if (!lockedShown) return;
    const t = setTimeout(() => trackAction(`spouse_preview_${variant}`), 0);
    return () => clearTimeout(t);
  }, [lockedShown, variant, account?.id]);
  if (!u) return null;
  const item = ITEMS.spouse();
  if (content.open && gate.show) return <ReadingStepsScreen title="미래 배우자 리포트" kind="spouse" reading={reading} />;
  const R = content.data?.data;
  // 첫 화면(무료): 열람했으면 본문에서, 아니면 미리보기에서
  const sum: SpousePreview | undefined = R
    ? { spouseEl: R.spouseEl, headline: R.headline, mbti: R.mbti[0], animal: R.animals[0], ageGap: R.ageGap, thisYear: R.yearIdx[0].v, bestYear: R.bestYear.yy }
    : preview.data;
  if (making.making || (!sum && !content.open)) {
    return (
      <Screen title="미래 배우자 리포트" back>
        <HeadRow item={item} caption="배우자의 별을 찾는 중" />
        {preview.isError ? <BodyState error onRetry={() => preview.refetch()} />
          : <PreviewMakingCard gate={making} steps={PREVIEW_STEPS.spouse} title="미래 배우자를 그리고 있어요" />}
      </Screen>
    );
  }
  if (!sum) return <LoadingScreen />;
  const el = ELEMENT_INFO[sum.spouseEl];
  const portrait = spousePortraitFor(content.data?.person ?? u, sum.spouseEl, R?.persona.hanja);
  const showBlurredPortrait = !account && !content.open;
  const portraitSource = showBlurredPortrait ? portrait?.preview : portrait?.full;
  const guestLockLabel = portraitSource ? '가입하고 배우자 이미지 보기' : '가입하고 미리보기 이어가기';
  const spec = spouseSpec(u, sum, content.open && R ? portrait?.full : undefined);
  const recommendations = content.open && R && !shared ? promosOf(nav, today) : null;

  return (
    <View style={s.frame}>
      <View style={s.frame} importantForAccessibility={spotlight.visible ? 'no-hide-descendants' : 'auto'} aria-hidden={spotlight.visible}>
        <Screen talkAction={recommendations ? { label: '다음 사주 풀이 둘러보기', onPress: () => router.navigate('/content') } : undefined} talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined} title="미래 배우자 리포트" back right={<ShareIconButton item={item} spec={spec} onOpen={spotlight.dismiss} />}>
          <FriendCompare route="Spouse" spec={spec} />
          <HeadRow item={item} caption={`배우자의 별 · ${el.ko}(${el.hanja})`} />
          <PreviewReveal gate={making}>
            <View style={s.hero} testID="spouse-portrait">
              {portraitSource ? <Image source={portraitSource} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}
              {showBlurredPortrait && portraitSource ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.previewWash]} /> : null}
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']}
                locations={[0.176, 0.746]}
                style={s.heroShade}
              />
              <View style={s.heroTop}><Logo height={30} /></View>
              <View style={s.heroCopy}>
                <Text style={s.eyebrow}>{u.nickname}님의 미래 배우자는</Text>
                <Text style={s.headline}>{sum.headline.replace(', ', ',\n')}</Text>
                <View style={s.chips}>
                  <View style={[s.chip, { borderColor: GOLD }]}><Text style={[s.chipText, { color: GOLD, opacity: 1 }]}>{sum.mbti}</Text></View>
                  <View style={s.chip}><Text style={s.chipText}>{sum.animal}띠</Text></View>
                  <View style={s.chip}><Text style={s.chipText}>{sum.ageGap}</Text></View>
                </View>
              </View>
            </View>
            {variant === 'a' && showBlurredPortrait && portraitSource ? <PrimaryButton label="가입하고 배우자 이미지 보기" onPress={() => openUnlock(item)} style={{ marginTop: 12 }} /> : null}
            <View style={s.stats}>
              <View style={s.stat}><Text style={s.statLabel}>올해 인연 지수</Text><Text style={s.statNum}>{sum.thisYear}</Text></View>
              <View style={s.stat}><Text style={s.statLabel}>인연이 가장 강한 해</Text><Text style={s.statNum}>{sum.bestYear}</Text></View>
            </View>
          </PreviewReveal>

          {/* a: 열기 패널을 요약 바로 아래에 두고 그 밑에 왜 이런 사람일까 · 목차 / b: 12-04 이전 화면 (흐린 본문 위 열기 패널) */}
          {!content.open ? (
            variant === 'a' ? <><LockGate item={item} plain guestActionLabel={guestLockLabel} /><PreviewDetail why={sum.why} item={item} /></>
              : variant === 'b' ? <LockGate item={item} guestActionLabel={guestLockLabel} />
              : null
          )
            : R ? <ReadingReveal on={gate.appeared}><SpouseBody R={R} reading={reading} onRetry={retry} /></ReadingReveal>
            : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
          {/* 운알이 알림은 풀이를 다 읽은 여기서 (아래 공유·배너까지 내려가지 않아도) */}
          <TalkEnd />
          {recommendations ? (
            <>
              <SubHead title="이어서 보기" />
              <View style={s.recommendations}>
                <PromoSlot
                  screen="spouse_report"
                  profileId={profileId}
                  cta="내 연애·결혼 운세 보기 →"
                  promo={{
                    ...recommendations['theme-love'],
                    desc: '내 연애 패턴부터 인연이 강한 달과 결혼 흐름까지',
                    go: () => router.push({ pathname: '/premium/theme/[kind]', params: { kind: 'love', profileId } }),
                  }}
                />
                <PromoSlot
                  screen="spouse_report"
                  profileId={profileId}
                  cta={`${recommendations.sajuDeep.verb} →`}
                  promo={{
                    ...recommendations.sajuDeep,
                    desc: '오행으로 풀어보는 내 본성과 타고난 운',
                    go: () => router.push({ pathname: '/premium/saju', params: { profileId } }),
                  }}
                />
              </View>
              <View style={s.freeContent}>
                <FreeContentRow inset={SCREEN_PX} />
              </View>
            </>
          ) : null}
          <ShareCta item={item} spec={spec} />
          <Disclaimer compact />
        </Screen>
      </View>
      {spotlight.visible ? (
        <SpouseShareSpotlight dismiss={spotlight.dismiss} openCard={() => {
          spotlight.dismiss();
          nav.navigate('Share', { spec });
        }} />
      ) : null}
    </View>
  );
}

/** 지수·조건·시기는 서버 계산값, 글은 AI 풀이 */
function SpouseBody({ R, reading, onRetry }: { R: SpouseReport; reading: ReadingView<SpouseReading> | null; onRetry(): void }) {
  const el = ELEMENT_INFO[R.spouseEl];
  const writing = reading?.status === 'writing';
  const { portrait, mine, timing } = reading?.parts ?? {};
  const pending = (lines = 3) => <PartPending writing={writing} lines={lines} />;
  return (
    <>
        <ReadingBanner reading={reading} onRetry={onRetry} />
        <SubHead title="01 · 그 사람은 이런 사람" caption={`${el.ko}(${el.hanja})의 기운 · ${R.persona.img}`} />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconBox icon="user" size={38} />
            <View style={{ flex: 1 }}><Text style={txt.h3}>{R.persona.core}</Text></View>
          </View>
          {portrait ? (
            <>
              <Text style={[txt.bodyStrong, { marginTop: 12 }]}>{portrait.headline}</Text>
              <Para mt={6}>{portrait.summary}</Para>
              <Text style={[s.label, { marginTop: 14 }]}>첫인상</Text>
              <Para mt={4}>{portrait.look}</Para>
            </>
          ) : pending(5)}
        </Card>
        {portrait ? <View style={{ gap: 10, marginTop: 10 }}>{portrait.traits.map((x, i) => <Card key={i}><Text style={txt.h3}>{x.title}</Text><Para>{x.text}</Para></Card>)}</View> : null}
        {R.why ? <WhyCard why={R.why} /> : null}

        <SubHead title="02 · 사랑하는 방식과 경제관" />
        <Card>
          {portrait ? (
            <>
              <Heading icon="heart">사랑을 표현하는 방식</Heading>
              <Para>{portrait.love}</Para>
              <Heading icon="money" mt={16}>돈을 대하는 방식</Heading>
              <Para>{portrait.money}</Para>
              <Heading icon="work" mt={16}>일하는 모습</Heading>
              <Para>{portrait.work}</Para>
            </>
          ) : pending(6)}
          <Text style={[txt.caption, { marginTop: 16 }]}>이런 일을 하고 있을 가능성이 커요</Text>
          <View style={s.wrap}>{R.jobs.map(j => <View key={j} style={s.job}><Text style={s.jobText}>{j}</Text></View>)}</View>
        </Card>

        <SubHead title="03 · 이런 신호가 보이면 그 사람이에요" />
        <Card style={{ gap: 10 }}>{portrait ? portrait.signs.map(t => <SignRow key={t}>{t}</SignRow>) : pending(5)}</Card>

        <SubHead title="04 · 찰떡 조건" caption="MBTI · 띠 · 나이" />
        <View style={s.grid}>
          <Card style={s.cell}><Text style={txt.caption}>MBTI</Text><Text style={s.big}>{R.mbti.join(' · ')}</Text><Text style={txt.caption}>{MBTI_INFO[R.mbti[0] as keyof typeof MBTI_INFO]?.nickname}</Text></Card>
          <Card style={s.cell}><Text style={txt.caption}>잘 맞는 띠</Text><Text style={s.big}>{R.animals.join(' · ')}</Text><Text style={txt.caption}>합을 이루는 띠</Text></Card>
        </View>
        <Card style={{ marginTop: 10 }}>
          <Text style={txt.h3}>{R.ageGap} 상대</Text>
          {portrait ? <Para>{portrait.match}</Para> : pending(3)}
          <View style={s.avoid}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>조금 더 노력이 필요한 상대</Text>
            <Text style={[txt.small, { marginTop: 4 }]}>{R.avoidMbti} 유형{R.avoidAnimals.length ? ` · ${R.avoidAnimals.join('·')}띠` : ''}</Text>
          </View>
        </Card>

        <SubHead title="05 · 나의 배우자 운" caption={`배우자의 별 ${R.star.n}개${R.star.type ? ` · ${R.star.type[0]}` : ''}`} />
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          <View style={s.lrow}>
            <IconBox icon="star" />
            <View style={{ flex: 1 }}><Text style={txt.h3}>배우자의 별</Text>{mine ? <Text style={[txt.small, { marginTop: 2 }]}>{mine.star}</Text> : pending(2)}</View>
          </View>
          <View style={[s.lrow, s.line]}>
            <IconBox icon="users" />
            <View style={{ flex: 1 }}><Text style={txt.h3}>배우자 자리 · {R.stage[0]}</Text>{mine ? <Text style={[txt.small, { marginTop: 2 }]}>{mine.seat}</Text> : pending(2)}</View>
          </View>
        </Card>

        <SubHead title="06 · 언제 만날까요?" caption="앞으로 6년 인연 지수" />
        <Card style={{ paddingTop: 13 }}>
          <YearChart data={R.yearIdx} best={R.bestYear.yy} />
          <View style={{ marginTop: 4 }}>
            {R.yearIdx.map((x, i) => {
              const t = timing?.years[i];
              return (
                <View key={x.yy} style={[s.yrow, i ? s.line : null]}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: x.yy === R.bestYear.yy ? colors.love : colors.ink }}>{x.yy}년 · {x.v}{t ? ` · ${t.title}` : ''}</Text>
                  {t ? <Text style={[txt.small, { marginTop: 2 }]}>{t.text}</Text> : <Text style={[txt.small, { marginTop: 2 }]}>{x.why.join(' · ')}</Text>}
                </View>
              );
            })}
          </View>
        </Card>
        {R.daeLove.length ? (
          <Card style={{ marginTop: 10, paddingVertical: 4, paddingHorizontal: 16 }}>
            {R.daeLove.map((d, i) => (
              <View key={d.age} style={[s.lrow, i ? s.line : null]}>
                <IconBox icon="heartBox" />
                <View style={{ flex: 1 }}>
                  <Text style={txt.h3}>{d.age}~{d.age + 9}세 · {pText(d.p)} 대운</Text>
                  {timing?.periods[i] ? <Text style={txt.small}>{timing.periods[i]}</Text> : <Text style={txt.small}>배우자의 별이 들어오는 10년</Text>}
                </View>
              </View>
            ))}
          </Card>
        ) : null}
        <Text style={[txt.caption, { marginTop: 14, marginBottom: 8 }]}>앞으로 1년 중 연애운이 강한 달</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {R.months.map(x => (
            <View key={`${x.y}-${x.m}`} style={s.month}><Text style={txt.caption}>{x.y}년</Text><Text style={{ fontFamily: fonts.serif, fontSize: 20, fontWeight: '600', color: colors.love }}>{x.m}월</Text></View>
          ))}
        </View>
        {timing ? <Card style={{ marginTop: 10 }}>{timing.months.map((t, i) => <Bullet key={i} color={colors.love}>{t}</Bullet>)}</Card> : null}

        <SubHead title="07 · 어디서, 어떻게 만날까요?" />
        <Card>{timing ? <><Text style={txt.h3}>인연이 들어오는 길</Text><Para>{timing.meet.text}</Para></> : pending(3)}</Card>
        {timing ? <View style={{ gap: 10, marginTop: 10 }}>{timing.meet.places.map((x, i) => <Card key={i}><Text style={txt.h3}>{x.title}</Text><Para>{x.text}</Para></Card>)}</View> : null}

        <SubHead title="08 · 결혼 생활 미리보기" />
        <Card>
          {mine ? (
            <>
              <Text style={txt.h3}>{mine.married.title}</Text>
              <Para>{mine.married.text}</Para>
              <Text style={[s.label, { marginTop: 14 }]}>다투기 쉬운 지점과 푸는 법</Text>
              <Para mt={4}>{mine.conflict}</Para>
            </>
          ) : pending(5)}
        </Card>

        <SubHead title="09 · 내가 놓치기 쉬운 것" caption="좋은 인연을 붙잡으려면" />
        <Card style={{ gap: 10 }}>{mine ? mine.blind.map(t => <SignRow key={t} care>{t}</SignRow>) : pending(3)}</Card>

        <SubHead title="10 · 인연을 끌어오는 법" />
        <Card>{timing ? timing.advice.map(a => <Bullet key={a}>{a}</Bullet>) : pending(3)}</Card>
        <Tip title="기억해 두세요">{timing?.closing ?? '운세는 흐름을 참고하는 콘텐츠예요. 좋은 인연은 결국 내가 알아보는 눈에서 시작돼요.'}</Tip>
    </>
  );
}

// Figma 운픽_22 아이콘 — 01은 하늘색 선 아이콘, 02·05는 입체 그림(제목 옆 20 · 흰 네모 31 안)
const ICONS = {
  user: require('../../../assets/figma/saju/user.svg'),
  heart: require('../../../assets/figma/spouse/love3d.webp'),
  money: require('../../../assets/figma/spouse/money3d.webp'),
  work: require('../../../assets/figma/spouse/work3d.webp'),
  star: require('../../../assets/figma/spouse/star3d.webp'),
  users: require('../../../assets/figma/spouse/users3d.webp'),
  heartBox: require('../../../assets/figma/spouse/love3d.webp'),
};
export type IconName = keyof typeof ICONS;
// 흰 네모 안 그림 크기 (Figma: 별·커플 17 · 하트 20, 나머지 20)
const INNER: Partial<Record<IconName, number>> = { star: 17, users: 17 };
const INK = isDark ? colors.ink : '#000000';
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const GOLD = '#FFE54A';
// 06 꺾은선 — Figma 빨강 · 연분홍
const RED = isDark ? colors.love : '#E5363B';
const PINK = isDark ? colors.loveBg : '#FDE5E9';

/** 흰 바탕 둥근 네모 + 아이콘 (회색 카드 위) */
export function IconBox({ icon, size = 31 }: { icon: IconName; size?: number }) {
  const inner = INNER[icon] ?? 20;
  return (
    <View style={[s.iconBox, { width: size, height: size }]}>
      <Image source={ICONS[icon]} style={{ width: inner, height: inner }} contentFit="contain" accessible={false} />
    </View>
  );
}

// 흰 칸 124 높이 안 위치 (Figma 297×135 그림을 칸 기준으로 옮긴 값)
const CH = { h: 124, pad: 12, top: 30, bottom: 71, base: 99, year: 110, grid: [22, 59, 78] };

/** 06 · 앞으로 6년 인연 지수 — 흰 칸 위 빨간 꺾은선, 가장 높은 해는 말풍선 + 분홍 알약 */
export function YearChart({ data, best }: { data: { yy: number; v: number }[]; best: number }) {
  const [w, setW] = React.useState(295);
  const col = (w - CH.pad * 2) / data.length;
  const vs = data.map(d => d.v);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const pts = data.map((d, i) => ({
    x: CH.pad + col * (i + 0.5),
    y: hi === lo ? (CH.top + CH.bottom) / 2 : CH.bottom - ((d.v - lo) / (hi - lo)) * (CH.bottom - CH.top),
  }));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = pts.length ? `${line} L${pts[pts.length - 1].x.toFixed(1)} ${CH.base} L${pts[0].x.toFixed(1)} ${CH.base} Z` : '';
  return (
    <View style={s.chart} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={data.map(d => `${d.yy}년 ${d.v}`).join(', ')}>
      <Svg width={w} height={CH.h} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="spouseArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={RED} stopOpacity={0.14} />
            <Stop offset="1" stopColor={RED} stopOpacity={0} />
          </SvgGradient>
        </Defs>
        {CH.grid.map(y => <Line key={y} x1={CH.pad} x2={w - CH.pad} y1={y} y2={y} stroke={colors.line} strokeWidth={0.5} strokeDasharray="2 2" />)}
        <Line x1={CH.pad} x2={w - CH.pad} y1={CH.base} y2={CH.base} stroke={colors.line} strokeWidth={1} />
        <Path d={area} fill="url(#spouseArea)" />
        <Path d={line} stroke={RED} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
        {pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={3.2} fill={colors.surface} stroke={RED} strokeWidth={1.3} />)}
      </Svg>
      {data.map((d, i) => {
        const top = d.yy === best;
        const p = pts[i];
        return (
          <React.Fragment key={d.yy}>
            {top ? (
              <View style={[s.bubble, { left: p.x - 20, top: p.y - 22 }]}>
                <View style={s.bubbleBody}><Text style={s.bubbleText}>{d.v}</Text></View>
                <View style={s.bubbleTail} />
              </View>
            ) : <Text style={[s.chartVal, { left: p.x - 20, top: p.y - 19 }]}>{d.v}</Text>}
            <View style={[s.yearPill, { left: p.x - 18, top: CH.year - 7.5 }, top && { backgroundColor: PINK }]}>
              <Text style={[s.yearText, top && { color: RED, ...sansW('700') }]}>{String(d.yy).slice(2)}년</Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

/** 결제 전 · 리포트에 담긴 것 (본문 섹션 제목과 같은 순서) */
const TOC: [string, string][] = [
  ['그 사람은 이런 사람', '성격 3가지 · 첫인상 · 왜 이런 사람인지'],
  ['사랑하는 방식과 경제관', '사랑 표현 · 돈 · 하는 일'],
  ['이런 신호가 보이면 그 사람이에요', '알아보는 신호 5개'],
  ['찰떡 조건', 'MBTI 3 · 띠 · 나이 차 · 노력할 상대'],
  ['나의 배우자 운', '배우자의 별 · 배우자 자리'],
  ['언제 만날까요?', '6년 인연 지수 · 좋은 달 · 인연 대운'],
  ['어디서, 어떻게 만날까요?', '만나는 길 · 장소 3곳'],
  ['결혼 생활 미리보기', '집 안 분위기 · 다투기 쉬운 지점'],
  ['내가 놓치기 쉬운 것', '작은 습관 3개'],
  ['인연을 끌어오는 법', '개운법 3개'],
];

/** 결제 전 · 왜 이런 사람일까(제목만, 풀이는 흐리게) + 리포트에 담긴 것 */
export function PreviewDetail({ why, item }: { why?: SpousePreview['why']; item?: Item }) {
  const rows: TeaserRow[] = why ? [
    { icon: <IconBox icon="star" />, label: '배우자의 별', title: why.chain },
    { icon: <IconBox icon="users" />, label: `배우자 자리 · ${why.seatWord}`, title: why.seat },
    { icon: <IconBox icon="heartBox" />, label: '나와의 균형', title: why.fit },
  ] : [];
  return <PreviewTeaser title="왜 이런 사람일까" caption="내 사주에서 이 사람이 그려진 이유" rows={rows} toc={TOC} item={item} />;
}

/** 01 아래 · 왜 이런 사람일까 — 배우자의 별 → 배우자 자리 → 나와의 균형 (spouse-v14부터 있는 서버 계산값) */
function WhyCard({ why }: { why: SpouseWhy }) {
  const rows: { icon: IconName; label: string; title: string; text: string }[] = [
    { icon: 'star', label: '배우자의 별', title: why.chain.title, text: why.chain.text },
    { icon: 'users', label: `배우자 자리 · ${why.seat.word}`, title: why.seat.title, text: why.seat.text },
    { icon: 'heartBox', label: '나와의 균형', title: why.fit.title, text: why.fit.text },
  ];
  return (
    <Card style={{ marginTop: 10, paddingBottom: 4 }}>
      <Heading icon="user">왜 이런 사람일까</Heading>
      {rows.map((r, i) => (
        <View key={r.label} style={[s.wrow, i ? s.line : null]}>
          <IconBox icon={r.icon} />
          <View style={{ flex: 1 }}>
            <Text style={txt.caption}>{r.label}</Text>
            <Text style={[txt.h3, { marginTop: 2 }]}>{r.title}</Text>
            <Text style={[txt.small, { marginTop: 4 }]}>{r.text}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

function Heading({ icon, mt = 0, children }: { icon: IconName; mt?: number; children: string }) {
  return (
    <View style={[s.heading, { marginTop: mt }]}>
      <Image source={ICONS[icon]} style={{ width: 20, height: 20 }} contentFit="contain" accessible={false} />
      <Text style={s.headingText} accessibilityRole="header">{children}</Text>
    </View>
  );
}

/** 흰 동그라미 안 반짝이 + 한 줄 — 알아보는 신호(하늘색 20), 놓치기 쉬운 것(빨강 22) */
export function SignRow({ care, children }: { care?: boolean; children: string }) {
  const size = care ? 22 : 20;
  return (
    <View style={s.sign}>
      <View style={[s.signMark, { width: size, height: size, borderRadius: size / 2, marginTop: (22 - size) / 2 }]}>
        <Image source={care ? require('../../../assets/figma/spouse/sparkle-red.svg') : require('../../../assets/figma/spouse/sparkle-blue.svg')} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
      </View>
      <Text style={s.signText}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  recommendations: { gap: 12 },
  freeContent: { marginTop: 28, marginHorizontal: -SCREEN_PX },
  frame: { flex: 1 },
  // Figma 327×409 portrait, with the headline anchored above the bottom chips.
  hero: { marginTop: 12, aspectRatio: 327 / 409, minHeight: 280, borderRadius: 12, backgroundColor: '#122041', overflow: 'hidden', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 20 },
  heroTop: { marginLeft: 16, alignSelf: 'flex-start' },
  heroCopy: { marginHorizontal: 20 },
  heroShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 173 },
  previewWash: { backgroundColor: 'rgba(255,255,255,0.1)' },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#DDDDDD', ...TIGHT },
  headline: { ...sansW('700'), fontSize: 20, lineHeight: 24, letterSpacing: -1, color: colors.white, marginTop: 8, ...TIGHT },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingLeft: 2 },
  chip: { borderWidth: 0.5, borderColor: colors.white, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2 },
  chipText: { ...sansW('600'), fontSize: 12, lineHeight: 14, color: colors.white, opacity: 0.8, ...TIGHT },
  // 회색 줄 327×45 · 좌우 20 · 이름표와 숫자 사이 8
  stats: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.card },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { ...sansW('500'), fontSize: 12, lineHeight: 18, letterSpacing: -0.6, color: INK, ...TIGHT },
  statNum: { ...sansW('700'), fontSize: 24, lineHeight: 29, letterSpacing: -1.2, color: colors.accent, ...TIGHT },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  // Figma Ticker3 — 흰 바탕 · 4/8 여백 · 12 SemiBold 80%
  job: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 30, backgroundColor: colors.surface },
  jobText: { ...sansW('600'), fontSize: 12, lineHeight: 14, letterSpacing: 0, color: INK, opacity: 0.8, ...TIGHT },
  iconBox: { borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headingText: { ...sansW('600'), fontSize: 16, lineHeight: 20, letterSpacing: -0.8, color: INK, flexShrink: 1, ...TIGHT },
  sign: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  signMark: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  signText: { flex: 1, fontSize: 14, lineHeight: 22, color: colors.ink },
  grid: { flexDirection: 'row', gap: 12 },
  cell: { flex: 1, alignItems: 'center', gap: 4 },
  big: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '600', color: colors.purple, textAlign: 'center' },
  avoid: { marginTop: 14, padding: 12, borderRadius: radius.md, backgroundColor: colors.cream },
  lrow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  wrow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  // 꺾은선 흰 칸 — 카드 안 위 13 · 높이 124 · 반경 12
  chart: { height: CH.h, borderRadius: 12, backgroundColor: colors.surface, overflow: 'hidden' },
  chartVal: { position: 'absolute', width: 40, textAlign: 'center', ...sansW('600'), fontSize: 11, lineHeight: 13, color: INK, opacity: 0.8, ...TIGHT },
  bubble: { position: 'absolute', width: 40, alignItems: 'center' },
  bubbleBody: { minWidth: 27, height: 14, paddingHorizontal: 5, borderRadius: 7, backgroundColor: RED, alignItems: 'center', justifyContent: 'center' },
  bubbleText: { ...sansW('700'), fontSize: 10, lineHeight: 12, color: colors.white, ...TIGHT },
  bubbleTail: { width: 0, height: 0, borderLeftWidth: 3, borderRightWidth: 3, borderTopWidth: 3, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: RED },
  yearPill: { position: 'absolute', width: 36, height: 15, borderRadius: 7.5, alignItems: 'center', justifyContent: 'center' },
  yearText: { ...sansW('500'), fontSize: 11, lineHeight: 13, color: colors.inkMute, ...TIGHT },
  month: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, backgroundColor: colors.loveBg },
  label: { fontSize: 12, fontWeight: '700', color: colors.inkSub },
  yrow: { paddingVertical: 10 },
});
