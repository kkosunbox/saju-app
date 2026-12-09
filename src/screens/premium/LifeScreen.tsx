import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@/navigation/compat';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGrad, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import PressableScale from '../../components/PressableScale';
import Disclaimer from '../../components/Disclaimer';
import { BodyState, HeadRow, Hero, LockGate, Para, UnlockButton, heroTxt, scoreColor } from '../../components/premium/Kit';
import { Bullet, Closing, SubHead, Tip } from '../../components/premium/SajuParts';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PreviewTeaser, TeaserIcon } from '../../components/premium/PreviewTeaser';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { ReadingReveal, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { useApp } from '../../context/AppContext';
import { useSharedView } from '../../context/SharedViewContext';
import { ITEMS, Item } from '../../services/premium/catalog';
import { ageNow, currentDaeun, mainStem, pText, stage12, stageKeyOfAge, strength3, tenGod, tenName } from '../../services/premium/helpers';
import { Daeun, DaeunTable, LifePreview, LifeStage } from '../../types/premium';
import { Element, Pillar } from '../../types/content';
import { LifeFlow, LifeReading, ReadingView } from '../../types/reading';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { contentChatSource } from '../../services/server/consultApi';
import { User } from '../../types';
import { STAGE12, TG } from '../../services/premium/data';
import { BRANCHES, STEMS } from '../../data/sajuData';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import { lifeSpec } from '../../services/share/shareSpecs';

// SVG 글자는 Text 의 Pretendard 기본값이 닿지 않아 글꼴을 직접 준다 (안 주면 시스템 글꼴)
const SVG_BOLD = sansW('700').fontFamily;
const SVG_REGULAR = sansW('400').fontFamily;

function LifeChart({ pts, now }: { pts: { a: number; v: number }[]; now: number }) {
  const W = 320, H = 150;
  const X = (a: number) => 14 + ((a - 5) / 80) * (W - 28), Y = (v: number) => 12 + (1 - (v - 60) / 40) * (H - 40);
  let path = '';
  pts.forEach((p, i) => {
    if (!i) { path = `M${X(p.a)},${Y(p.v)}`; return; }
    const q = pts[i - 1]; const cx = (X(q.a) + X(p.a)) / 2;
    path += ` C${cx},${Y(q.v)} ${cx},${Y(p.v)} ${X(p.a)},${Y(p.v)}`;
  });
  // 노란 점은 70대까지에서 (80대는 황금기로 짚지 않는다 · 서버 lifePeriodsOf 와 같은 생각)
  const peak = pts.filter(p => p.a <= 75).reduce((a, b) => (b.v > a.v ? b : a), pts[0]);
  return (
    <View>
      <Svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ aspectRatio: W / H }} accessibilityLabel="인생 흐름 그래프">
        <Defs>
          <SvgGrad id="lifeg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.purpleSoft} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.purpleSoft} stopOpacity={0} />
          </SvgGrad>
        </Defs>
        <Rect x={X(5)} y={4} width={X(30) - X(5)} height={H - 28} rx={8} fill={colors.lavenderSoft} />
        <Rect x={X(55)} y={4} width={X(85) - X(55)} height={H - 28} rx={8} fill={colors.lavenderSoft} />
        {([['초년', 17], ['중년', 42], ['말년', 70]] as const).map(([l, a]) => (
          <SvgText key={l} x={X(a)} y={18} textAnchor="middle" fill={colors.purpleSoft} fontSize={10} fontFamily={SVG_BOLD} fontWeight="700">{l}</SvgText>
        ))}
        <Path d={`${path} L${X(85)},${H - 24} L${X(5)},${H - 24}Z`} fill="url(#lifeg)" />
        <Path d={path} fill="none" stroke={colors.purpleSoft} strokeWidth={2.5} strokeLinecap="round" />
        {now >= 5 && now <= 85 ? (
          <>
            <Line x1={X(now)} x2={X(now)} y1={8} y2={H - 24} stroke={colors.seal} strokeWidth={1.5} strokeDasharray="3 3" />
            <Rect x={X(now) - 15} y={H - 22} width={30} height={15} rx={4} fill={colors.seal} />
            <SvgText x={X(now)} y={H - 11} textAnchor="middle" fill="#fff" fontSize={9} fontFamily={SVG_BOLD} fontWeight="700">지금</SvgText>
          </>
        ) : null}
        <Circle cx={X(peak.a)} cy={Y(peak.v)} r={5} fill="#D9B872" stroke={colors.purpleSoft} strokeWidth={2} />
        {[10, 20, 30, 40, 50, 60, 70, 80].map(a => <SvgText key={a} x={X(a)} y={H - 2} textAnchor="middle" fill={colors.inkMute} fontSize={9} fontFamily={SVG_REGULAR}>{a}</SvgText>)}
      </Svg>
      <Text style={[txt.small, { marginTop: 8, textAlign: 'center' }]}>노란 점이 흐름이 가장 높게 오르는 구간({peak.a - 5}~{peak.a + 4}세)이에요</Text>
    </View>
  );
}

/** periods: 서버가 고른 황금기 2개 · 숨 고르기 대운의 시작 나이 (이 필드가 생기기 전에 연 평생운에는 없다) */
interface LifeData { stages: LifeStage[]; daeun: DaeunTable; chart: { a: number; v: number }[]; seun: SeunYear[]; periods?: { golden: number[]; rest: number } }

export default function LifeScreen() {
  const { user: u, today } = useApp();
  const content = usePremiumContent<LifeData>({ kind: 'life' });
  const { reading, retry } = useReading<LifeReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<LifePreview>({ kind: 'life' }, !content.open);
  const making = usePreviewMaking('life', !!preview.data, !content.open && !preview.isError, PREVIEW_STEPS.life.length);
  // 미리보기를 받기 전(만드는 중 포함)에는 잠금 · 가격을 띄우지 않는다
  const previewShown = !making.making && (!!preview.data || preview.isError);
  if (!u?.natal) return null;
  const item = ITEMS.life();
  if (content.open && gate.show) return <ReadingStepsScreen title="평생운" kind="life" reading={reading} />;
  const L = content.data?.data; const F = content.data?.F;
  const now = ageNow(u, today);
  const chart = L?.chart ?? preview.data?.chart;
  const strength = F ? F.strength : preview.data ? strength3(preview.data.strength) : null;
  const spec = L ? lifeSpec(u, L.stages, L.daeun, now) : null;

  return (
    <Screen talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined} title="평생운" back right={<ShareIconButton item={item} spec={spec} />}>
      <HeadRow item={item} caption={`만 ${now}세 · ${pText(u.natal.chart.day)}일주${strength ? ' · ' + strength : ''}`} />
      <Text style={[txt.title, { marginTop: 10 }]}>{u.nickname}님의{'\n'}인생 지도</Text>
      {making.making ? <PreviewMakingCard gate={making} steps={PREVIEW_STEPS.life} title="인생 지도를 그리고 있어요" style={{ marginTop: 20 }} /> : (
        <PreviewReveal gate={making}>
          <Card style={{ marginTop: 20, paddingVertical: 16, paddingHorizontal: 14 }}>
            {chart ? <LifeChart pts={chart} now={now} /> : <BodyState error={preview.isError} />}
          </Card>
          {content.open || !chart ? null : <UnlockButton item={item} style={{ marginTop: 12 }} />}
        </PreviewReveal>
      )}
      {!content.open ? (previewShown ? <><PreviewReveal gate={making}><LifeTeaser hints={preview.data?.hints} item={item} /></PreviewReveal><LockGate item={item} plain /></> : null)
        : L && F ? <ReadingReveal on={gate.appeared}><LifeBody u={u} L={L} yong={F.yong} reading={reading} onRetry={retry} /></ReadingReveal>
        : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
      {/* 운알이 알림은 풀이를 다 읽은 여기서 (아래 공유·배너까지 내려가지 않아도) */}
      <TalkEnd />
      <ShareCta item={item} spec={spec} />
      <Disclaimer compact mt={24} />
    </Screen>
  );
}

/** 결제 전 · 리포트에 담긴 것 (본문 섹션 제목과 같은 순서) */
const LIFE_TOC: [string, string][] = [
  ['인생의 곡선', '내 인생을 한 줄로 · 전체 흐름'],
  ['인생 시간표', '대운이 바뀌는 나이마다 달라지는 것'],
  ['초년 · 중년 · 말년', '시기마다 맡는 기둥 · 잘 보내는 법'],
  ['앞으로의 황금기', '황금기 2구간 · 숨 고르기 · 인생의 전환점'],
  ['재물의 흐름', '돈이 들어오는 10년 · 평생 돈을 다루는 기준'],
  ['일과 자리의 흐름', '자리 잡는 때 · 내 일을 하는 때 · 움직이는 때'],
  ['사람과 인연의 흐름', '인연이 들어오는 때 · 돕는 사람이 오는 때'],
  ['10년 대운 전체', '대운 8개를 10년씩'],
  ['지금의 대운', '지금 집중할 것 · 다음 대운으로 넘어갈 때'],
  ['앞으로 10년', '해마다 들어오는 기운과 할 일'],
  ['평생 조언', '평생 지니면 좋은 조언 · 마지막 한마디'],
];

/** 결제 전 · 내 대운에서 계산한 시기(제목만) + 목차. 제목 줄은 미리보기가 오면 채운다 (예전 서버면 목차만) */
function LifeTeaser({ hints, item }: { hints?: LifePreview['hints']; item: Item }) {
  return (
    <PreviewTeaser
      title="내 인생의 큰 흐름"
      caption="내 대운으로 계산한 시기"
      rows={hints ? [
        { icon: <TeaserIcon name="puzzle" />, label: '지금의 10년', title: hints.now ?? '' },
        { icon: <TeaserIcon name="luck-color-gold" />, label: '앞으로의 황금기', title: hints.golden },
        { icon: <TeaserIcon name="health" />, label: '숨 고르기 구간', title: hints.rest },
      ] : []}
      toc={LIFE_TOC}
      item={item}
    />
  );
}

/** 점수·나이·간지는 서버 계산값, 글은 AI 풀이 */
function LifeBody({ u, L, yong, reading, onRetry }: { u: User; L: LifeData; yong: Element; reading: ReadingView<LifeReading> | null; onRetry(): void }) {
  const nav = useNavigation();
  // 공유 링크로 연 사람은 그해 신년운세가 없으니 이동하지 않는다
  const shared = !!useSharedView();
  const { today } = useApp();
  const now = ageNow(u, today);
  const dae = L.daeun;
  const curD = currentDaeun(dae.list, now); const cy = Number(today.slice(0, 4));
  // 황금기·숨 고르기는 서버가 고른 대운 (풀이 글과 같은 것). 예전에 연 평생운은 그때 기준(남은 대운 전체)으로
  const ahead = dae.list.filter(d => d.age + 9 >= now);
  const sorted = [...(ahead.length >= 2 ? ahead : dae.list)].sort((a, b) => b.score - a.score);
  const at = (ages: number[]) => dae.list.filter(d => ages.includes(d.age));
  const gold = L.periods ? at(L.periods.golden) : sorted.slice(0, 2).sort((a, b) => a.age - b.age);
  const rest = (L.periods && at([L.periods.rest])[0]) || sorted[sorted.length - 1];
  const curKey = stageKeyOfAge(now);
  const nextD = curD ? dae.list[dae.list.indexOf(curD) + 1] : undefined;
  const writing = reading?.status === 'writing';
  const { overview, daeun, years, flows } = reading?.parts ?? {};
  // 인생 시간표·영역별 흐름은 life-v23부터 · 그 전에 산 평생운은 예전 화면 그대로 (다시 쓰지 않는다)
  const hasFlows = !!flows || writing;
  // 섹션 번호는 보이는 섹션 순서대로 (예전 풀이는 영역별 흐름이 빠진다)
  let no = 0;
  const num = () => String(++no).padStart(2, '0');
  const yearOf = (age: number) => cy - now + age;

  return (
    <>
      <ReadingBanner reading={reading} onRetry={onRetry} />
      <Hero>
        <Text style={heroTxt.eyebrow}>인생의 곡선</Text>
        {overview ? (
          <>
            <Text style={[heroTxt.summ, { fontSize: 20 }]}>{overview.headline}</Text>
            <Text style={[heroTxt.body, s.heroBody]}>{overview.summary}</Text>
          </>
        ) : <View style={{ marginTop: 6, opacity: 0.6 }}><PartPending writing={writing} lines={4} /></View>}
      </Hero>

      {hasFlows ? (
        <>
          <SubHead title={`${num()} · 인생 시간표`} caption="대운이 바뀌는 나이마다 달라지는 것" />
          <LifeTimeline list={dae.list} now={now} yearOf={yearOf} lines={flows?.timeline} writing={writing}
            tagsOf={d => [
              ...(curD && d.age === curD.age ? [TAG.now] : []),
              ...(gold.includes(d) ? [TAG.gold] : []),
              ...(d === rest ? [TAG.rest] : []),
              ...(STEMS[d.p.stem].element === yong || BRANCHES[d.p.branch].element === yong ? [TAG.turn] : []),
            ]} />
        </>
      ) : null}

      <SubHead title={`${num()} · 초년 · 중년 · 말년`} caption="시기마다 맡는 기둥과 그 흐름" />
      <View style={{ gap: 14 }}>
        {L.stages.map((x, i) => {
          const cur = x.key === curKey;
          const t = overview?.stages[i];
          const color = cur ? colors.white : INK;
          return (
            <Card key={x.key} style={{ padding: 0, overflow: 'hidden' }}>
              <View style={[s.stageHead, { backgroundColor: cur ? colors.heroBg : STAGE_BG }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.stageLabel, { color: cur ? 'rgba(255,255,255,0.8)' : LABEL }]}>{x.label} · {x.range}{cur ? ' · 지금' : ''}</Text>
                  <Text style={[s.stageTitle, { color }]}>{t?.title ?? x.headline}</Text>
                </View>
                <Text style={[s.bigScore, { color, marginTop: 6 }]}>{x.score}</Text>
              </View>
              <View style={{ paddingTop: 16, paddingBottom: 12, paddingHorizontal: 14 }}>
                {t ? (
                  <>
                    <Para mt={0} style={{ paddingHorizontal: 4 }}>{t.text}</Para>
                    <Tip title="이 시기를 잘 보내는 법" style={{ marginTop: 12 }}>{t.advice}</Tip>
                  </>
                ) : writing ? <PartPending writing lines={3} /> : <Para mt={0}>{x.desc}</Para>}
              </View>
            </Card>
          );
        })}
      </View>

      <SubHead title={`${num()} · 앞으로의 황금기`} caption="남은 대운 중 흐름이 가장 높은 구간과 인생의 전환점" />
      <View style={s.grid2}>
        {gold.map(d => (
          <View key={d.age} style={s.goldCard}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.money }}>吉 황금기</Text>
            <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 4, color: colors.ink }}>{d.age}~{d.age + 9}세</Text>
            <Text style={[txt.small, { marginTop: 2 }]}>{pText(d.p)} · {tenName(d.rel)} · {d.score}점</Text>
          </View>
        ))}
      </View>
      {overview ? (
        <Card style={{ marginTop: 10 }}>
          <Text style={txt.h3}>{overview.golden.title}</Text>
          <Para>{overview.golden.text}</Para>
        </Card>
      ) : writing ? <Card style={{ marginTop: 10 }}><PartPending writing lines={3} /></Card> : null}
      <Card style={{ marginTop: 10 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.thai }}>愼 숨 고르기 구간 · {rest.age}~{rest.age + 9}세 · {pText(rest.p)}</Text>
        {overview ? (
          <>
            <Text style={[txt.h3, { marginTop: 6 }]}>{overview.rest.title}</Text>
            <Para>{overview.rest.text}</Para>
          </>
        ) : <PartPending writing={writing} lines={2} />}
      </Card>
      {overview?.turning ? (
        <Card style={{ marginTop: 10 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.purpleSoft }}>轉 인생의 전환점</Text>
          <Text style={[txt.h3, { marginTop: 6 }]}>{overview.turning.title}</Text>
          <Para>{overview.turning.text}</Para>
        </Card>
      ) : null}

      {hasFlows ? (
        <>
          <LifeFlowSection no={num()} title="재물의 흐름" caption="재성이 들어오는 대운으로 본 평생의 돈" mark="財 재물이 들어오는 10년" color={colors.money}
            flow={flows?.money} writing={writing} list={dae.list} now={now} yearOf={yearOf} />
          <LifeFlowSection no={num()} title="일과 자리의 흐름" caption="관성 · 식상 · 역마로 본 평생의 일" mark="官 일과 자리가 움직이는 10년" color={colors.purpleSoft}
            flow={flows?.work} writing={writing} list={dae.list} now={now} yearOf={yearOf} />
          <LifeFlowSection no={num()} title="사람과 인연의 흐름" caption="배우자 별 · 도화 · 귀인으로 본 평생의 인연" mark="緣 인연이 들어오는 10년" color={colors.seal}
            flow={flows?.people} writing={writing} list={dae.list} now={now} yearOf={yearOf} />
        </>
      ) : null}

      <SubHead title={`${num()} · 10년 대운 전체`} caption={`${dae.fwd ? '순행' : '역행'} · ${dae.start}세 시작 · ${dae.list.length}개 대운`} />
      <View style={{ gap: 10 }}>
        {dae.list.map((d, i) => {
          const cur = !!curD && d.age === curD.age;
          const t = daeun?.periods[i];
          return (
            <Card key={d.age} style={cur ? { borderWidth: 1.5, borderColor: colors.purpleSoft } : null}>
              <View style={s.between}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={s.dp}><Text style={s.dpText}>{STEMS[d.p.stem].ko}{BRANCHES[d.p.branch].ko}</Text></View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={s.rowTitle}>{d.age}~{d.age + 9}세</Text>
                      {cur ? <View style={s.nowTag}><Text style={s.nowText}>지금</Text></View> : null}
                    </View>
                    <Text style={txt.caption}>{cy - now + d.age}~{cy - now + d.age + 9}년 · {TG[tenGod(u.natal!.chart.day.stem, d.p.stem)]} / {TG[tenGod(u.natal!.chart.day.stem, mainStem(d.p.branch))]} · {STAGE12[stage12(u.natal!.chart.day.stem, d.p.branch)]}</Text>
                  </View>
                </View>
                <Text style={[s.bigScore, { color: INK }]}>{d.score}</Text>
              </View>
              {t ? (
                <>
                  <Text style={[s.rowTitle, { marginTop: 16 }]}>{t.title}</Text>
                  <Para>{t.text}</Para>
                </>
              ) : <PartPending writing={writing} lines={2} />}
            </Card>
          );
        })}
      </View>

      {curD ? (
        <>
          <SubHead title={`${num()} · 지금의 대운`} caption={`${curD.age}~${curD.age + 9}세 · ${pText(curD.p)} · ${now - curD.age + 1}년째 / 10년`} />
          <Hero style={{ marginTop: 0 }}>
            {daeun?.now ? (
              <>
                <Text style={[heroTxt.body, { fontSize: 14, lineHeight: 23 }]}>{daeun.now.text}</Text>
                <View style={{ marginTop: 12, gap: 6 }}>
                  {daeun.now.focus.map((t, i) => <Text key={i} style={s.focus}>{i + 1}. {t}</Text>)}
                </View>
              </>
            ) : <View style={{ opacity: 0.6 }}><PartPending writing={writing} lines={4} /></View>}
            {nextD ? <Text style={{ fontSize: 13, color: colors.moon, marginTop: 12 }}>다음 대운 {nextD.age}세부터 · {pText(nextD.p)} · {nextD.score}점</Text> : null}
          </Hero>
          {daeun?.shift && nextD ? (
            <Card style={{ marginTop: 10 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.purpleSoft }}>다음 대운으로 넘어갈 때 · {nextD.age}세 · {pText(nextD.p)}</Text>
              <Text style={[txt.h3, { marginTop: 6 }]}>{daeun.shift.title}</Text>
              <Para>{daeun.shift.text}</Para>
            </Card>
          ) : null}
        </>
      ) : null}

      <SubHead title={`${num()} · 앞으로 10년`} caption="해마다 들어오는 기운 (세운)" />
      <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
        {L.seun.map((x, i) => {
          const t = years?.years[i];
          return (
            <PressableScale key={x.year} disabled={i >= 2 || shared} onPress={() => nav.navigate('NewYear', { year: x.year })} style={[s.drow, i ? s.topLine : null]} scaleTo={0.98}>
              <View style={s.dd}><Text style={s.year}>{x.year}</Text><Text style={{ fontSize: 11, color: colors.inkMute }}>{x.age}세</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.ink }}>{t?.title ?? `${pText(x.pillar)} · ${x.group}`}</Text>
                <Text style={txt.caption}>{pText(x.pillar)} · {x.group} · {x.animal}의 해</Text>
                {t ? <Text style={[txt.small, { marginTop: 4 }]}>{t.text}</Text> : null}
              </View>
              <Text style={[s.year, { color: scoreColor(x.score) }]}>{x.score}</Text>
            </PressableScale>
          );
        })}
      </Card>
      {!years && writing ? <PartPending writing lines={2} /> : null}

      <SubHead title={`${num()} · 평생 조언`} />
      {overview ? (
        <>
          <Card style={{ paddingTop: 6 }}>{overview.lifeAdvice.map((t, i) => <Bullet key={i}>{t}</Bullet>)}</Card>
          <Closing title="마지막 한마디">{overview.closing}</Closing>
        </>
      ) : <Card><PartPending writing={writing} lines={3} /></Card>}
      <Text style={[txt.caption, { textAlign: 'center', marginTop: 16 }]}>인생의 흐름을 참고하는 콘텐츠이며 미래를 단정하지 않아요.</Text>
    </>
  );
}

interface Tag { label: string; fg: string; bg: string }
const TAG: Record<'now' | 'gold' | 'rest' | 'turn', Tag> = {
  now: { label: '지금', fg: colors.white, bg: colors.seal },
  gold: { label: '황금기', fg: colors.money, bg: colors.moneyBg },
  rest: { label: '숨 고르기', fg: colors.thai, bg: colors.thaiBg },
  turn: { label: '전환점', fg: colors.purpleSoft, bg: colors.lavenderSoft },
};

/** 인생 시간표 · 대운이 시작되는 나이·해와 그때 옮겨 가는 것 (한 줄은 AI 풀이, 나머지는 계산값) */
function LifeTimeline({ list, now, yearOf, lines, writing, tagsOf }: {
  list: Daeun[]; now: number; yearOf(age: number): number; lines?: string[]; writing: boolean; tagsOf(d: Daeun): Tag[];
}) {
  return (
    <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
      {list.map((d, i) => {
        const past = d.age + 9 < now;
        const tags = tagsOf(d);
        return (
          <View key={d.age} style={s.tlRow}>
            <View style={[s.tlAge, past ? { opacity: 0.55 } : null]}>
              <Text style={s.year}>{d.age}세</Text>
              <Text style={{ fontSize: 11, color: colors.inkMute }}>{yearOf(d.age)}년</Text>
            </View>
            <View style={[s.tlRail, i === list.length - 1 ? { bottom: '50%' } : null, i === 0 ? { top: '50%' } : null]} />
            <View style={[s.tlDot, tags.length ? { backgroundColor: tags[0].fg === colors.white ? tags[0].bg : tags[0].fg } : null]} />
            <View style={[{ flex: 1 }, past ? { opacity: 0.55 } : null]}>
              <View style={s.tagRow}>
                <Text style={s.tlPillar}>{pText(d.p)} 대운</Text>
                {tags.map(t => <View key={t.label} style={[s.tag, { backgroundColor: t.bg }]}><Text style={[s.tagText, { color: t.fg }]}>{t.label}</Text></View>)}
              </View>
              {lines?.[i] ? <Text style={[txt.small, { marginTop: 4 }]}>{lines[i]}</Text>
                : writing ? <View style={{ marginTop: 4 }}><PartPending writing lines={1} /></View> : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

/** 재물·일과 자리·사람과 인연 · 평생 흐름 한 편과 그 영역이 뚜렷한 대운 (최대 3개) */
function LifeFlowSection({ no, title, caption, mark, color, flow, writing, list, now, yearOf }: {
  no: string; title: string; caption: string; mark: string; color: string; flow?: LifeFlow; writing: boolean;
  list: Daeun[]; now: number; yearOf(age: number): number;
}) {
  return (
    <>
      <SubHead title={`${no} · ${title}`} caption={caption} />
      {flow ? (
        <>
          <Card>
            <Text style={txt.h3}>{flow.title}</Text>
            <Para>{flow.text}</Para>
          </Card>
          {flow.peaks.map(p => {
            const d = list.find(x => p.ages.startsWith(`${x.age}~`));
            const when = d ? (d.age + 9 < now ? ' · 지난 시기' : d.age <= now ? ' · 지금' : '') : '';
            return (
              <Card key={p.ages} style={{ marginTop: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color }}>{mark} · {p.ages}{d ? ` · ${yearOf(d.age)}~${yearOf(d.age + 9)}년` : ''}{when}</Text>
                <Para mt={6}>{p.text}</Para>
              </Card>
            );
          })}
        </>
      ) : <Card><PartPending writing={writing} lines={3} /></Card>}
    </>
  );
}

// 초년·중년·말년 카드 머리 (지금 시기는 어두운 머리) · 점수와 제목은 디자인의 검정, 라벨은 #555
const STAGE_BG = isDark ? colors.accentSoft : '#E7F6FF';
const INK = isDark ? colors.ink : '#000000';
const LABEL = isDark ? colors.inkSub : '#555555';

interface SeunYear { year: number; age: number; pillar: Pillar; group: string; animal: string; score: number }

const s = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  stageHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 10, paddingBottom: 14, paddingHorizontal: 18 },
  stageLabel: { ...sansW('700'), fontSize: 10, lineHeight: 12, letterSpacing: -0.5 },
  stageTitle: { ...sansW('800'), fontSize: 16, lineHeight: 19, letterSpacing: -0.8, marginTop: 3 },
  bigScore: { ...sansW('800'), fontSize: 24, lineHeight: 29, letterSpacing: -1.2 },
  rowTitle: { ...sansW('700'), fontSize: 15, lineHeight: 20, letterSpacing: -0.6, color: colors.ink },
  year: { ...sansW('700'), fontSize: 16, lineHeight: 20, letterSpacing: -0.6, color: colors.ink },
  fgrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  fcell: { width: '48%', flexGrow: 1, backgroundColor: colors.cream, borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12, gap: 3 },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  grid2: { flexDirection: 'row', gap: 12 },
  goldCard: { flex: 1, padding: 16, backgroundColor: colors.moneyBg, borderRadius: radius.lg },
  dp: { width: 38, height: 38, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dpText: { ...sansW('700'), fontSize: 14, letterSpacing: -0.7, color: colors.accent },
  nowTag: { backgroundColor: colors.seal, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4 },
  nowText: { color: colors.white, fontSize: 10.5, fontWeight: '700' },
  drow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  tlRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  tlAge: { width: 52 },
  tlRail: { position: 'absolute', left: 64 + 3.5, top: 0, bottom: 0, width: 1, backgroundColor: colors.lineStrong },
  tlDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.lineStrong },
  tlPillar: { ...sansW('700'), fontSize: 14, lineHeight: 18, letterSpacing: -0.5, color: colors.ink },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  tagText: { fontSize: 10.5, fontWeight: '700' },
  dd: { width: 40, alignItems: 'center' },
  heroBody: { fontSize: 14, lineHeight: 23, marginTop: 10 },
  focus: { fontSize: 14, lineHeight: 21, color: 'rgba(255,255,255,0.92)' },
});
