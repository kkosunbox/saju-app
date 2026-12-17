import React from 'react';
import { useNavigation } from '@/navigation/compat';
import { router } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Screen, { TalkEnd } from '../../components/Screen';
import Card from '../../components/Card';
import Disclaimer from '../../components/Disclaimer';
import FreeContentRow from '../../components/home/FreeContentRow';
import FriendCompare from '../../components/FriendCompare';
import LoadingScreen from '../../components/LoadingScreen';
import PrimaryButton from '../../components/PrimaryButton';
import PromoSlot from '../../components/PromoSlot';
import ShareCta, { ShareIconButton } from '../../components/ShareCta';
import SolidIcon from '../../components/SolidIcon';
import { Logo } from '../../components/Mascot';
import { BodyState, Bullet, HeadRow, LockGate, Para, SubHead, Tip } from '../../components/premium/Kit';
import { PartPending, ReadingBanner } from '../../components/premium/Reading';
import { PREVIEW_STEPS, PreviewMakingCard, PreviewReveal, usePreviewMaking } from '../../components/premium/PreviewMaking';
import { PreviewTeaser } from '../../components/premium/PreviewTeaser';
import { ReadingReveal, ReadingStepsScreen, useReadingGate } from '../../components/premium/ReadingGate';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { useSharedView } from '../../context/SharedViewContext';
import { ELEMENT_INFO } from '../../data/sajuData';
import { ITEMS } from '../../services/premium/catalog';
import { promosOf } from '../../services/promo/promos';
import { contentChatSource } from '../../services/server/consultApi';
import { usePremiumContent, usePremiumPreview, useReading } from '../../services/server/premiumApi';
import { manualSpec } from '../../services/share/shareSpecs';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW, SCREEN_PX, txt } from '../../theme/typography';
import { ManualReport } from '../../types/premium';
import { ManualChapter, ManualMoment, ManualReading, ManualRelation, ReadingView } from '../../types/reading';

const TITLE = '내 설명서';
const MASCOT = require('../../../assets/images/mascots/checklist.webp');

/**
 * 프리미엄: 내 설명서 — 한 사람을 곁의 사람이 알기 쉽게 소개한다 (물건의 설명서를 흉내 내지 않는다).
 * 표지(한 줄 소개와 한마디 · 상황 네 가지의 대하는 법 · 알아 둘 한 가지)는 무료로 보여 주고, 본문(먼저 알아 둘 것 ·
 * 상황 12가지 · 연인 사이 · 그 밖의 사이로 보는 대하는 법)은 잠근다.
 * 표지는 서버 계산값(결제 전 미리보기와 연 뒤의 결과가 같은 구조), 본문은 AI 풀이.
 */
export default function ManualScreen() {
  const { user: u, today } = useApp();
  const nav = useNavigation();
  const profileId = useContentScope()?.profileId ?? undefined;
  const shared = useSharedView();
  const content = usePremiumContent<ManualReport>({ kind: 'manual' });
  const { reading, retry } = useReading<ManualReading>(content);
  const gate = useReadingGate(content.open ? reading : null, content);
  const preview = usePremiumPreview<ManualReport>({ kind: 'manual' }, !content.open);
  const making = usePreviewMaking('manual', !!preview.data, !content.open && !preview.isError, PREVIEW_STEPS.manual.length);
  if (!u) return null;
  const item = ITEMS.manual();
  if (content.open && gate.show) return <ReadingStepsScreen title={TITLE} kind="manual" reading={reading} />;
  // 표지: 열람했으면 처음 열 때 굳힌 결과에서, 아니면 미리보기에서
  const R = content.open ? content.data?.data : preview.data;
  if (making.making || (!R && !content.open)) {
    return (
      <Screen title={TITLE} back>
        <HeadRow item={item} caption="사주를 읽는 중" />
        {preview.isError ? <BodyState error onRetry={() => preview.refetch()} />
          : <PreviewMakingCard gate={making} steps={PREVIEW_STEPS.manual} title="내 설명서 표지를 만들고 있어요" />}
      </Screen>
    );
  }
  if (!R) {
    if (!content.isError) return <LoadingScreen />;
    return <Screen title={TITLE} back><BodyState error onRetry={() => content.refetch()} /></Screen>;
  }
  const spec = manualSpec(u, R);
  const recommendations = content.open && !shared ? promosOf(nav, today) : null;

  return (
    <Screen
      title={TITLE} back
      right={<ShareIconButton item={item} spec={spec} />}
      talk={content.open ? contentChatSource(content.key, item.title, content.data?.entitlementId) : undefined}
      talkAction={recommendations ? { label: '다음 사주 풀이 둘러보기', onPress: () => router.navigate('/content') } : undefined}
    >
      <FriendCompare route="Manual" spec={spec} />
      <HeadRow item={item} caption={`${R.model.pillar}일주 · ${R.model.mbti}`} />
      <PreviewReveal gate={making}>
        <Cover R={R} nickname={u.nickname} />
      </PreviewReveal>

      {!content.open ? (
        <>
          <LockGate item={item} plain />
          <PreviewTeaser title="" caption="" rows={[]} toc={TOC} tocTitle="설명서에 담긴 것" tocCaption="상황 12가지 · 연인 사이 6가지 · 친구 · 동료 · 가족" item={item} />
        </>
      ) : (
        <ReadingReveal on={gate.appeared}><ManualBody nickname={u.nickname} reading={reading} onRetry={retry} /></ReadingReveal>
      )}
      {/* 운알이 알림은 설명서를 다 읽은 여기서 (아래 공유·추천까지 내려가지 않아도) */}
      <TalkEnd />
      {recommendations ? (
        <>
          <SubHead title="이어서 보기" />
          <View style={s.recommendations}>
            <PromoSlot
              screen="manual_report" profileId={profileId}
              cta={`${recommendations.sajuDeep.verb} →`}
              promo={{ ...recommendations.sajuDeep, desc: '이 설명서의 바탕이 된 내 사주 전체 풀이' }}
            />
            <PromoSlot
              screen="manual_report" profileId={profileId}
              cta={`${recommendations.spouse.verb} →`}
              promo={{ ...recommendations.spouse, desc: '이 설명서를 건넬 사람은 누구일까?' }}
            />
          </View>
          <View style={s.freeContent}><FreeContentRow inset={SCREEN_PX} /></View>
        </>
      ) : null}
      {/* 공유 링크로 받아 본 사람에게: 자기 설명서를 만들러 가는 길 */}
      {shared ? (
        <View style={s.mine}>
          <Image source={MASCOT} style={s.mineArt} contentFit="contain" accessible={false} />
          <Text style={[txt.h3, { textAlign: 'center' }]}>내 설명서에는 뭐라고 적혀 있을까요?</Text>
          <Text style={[txt.small, { textAlign: 'center', marginTop: 4 }]}>생일과 MBTI만 넣으면 표지는 바로 볼 수 있어요</Text>
          <PrimaryButton label="내 설명서도 만들기 →" onPress={() => router.push('/manual')} style={{ marginTop: 14, alignSelf: 'stretch' }} />
        </View>
      ) : null}
      <ShareCta item={item} spec={spec} />
      <Disclaimer compact />
    </Screen>
  );
}

/** 결제 전 · 설명서에 담긴 것 (본문 순서대로) */
const TOC: [string, string][] = [
  ['먼저 알아 둘 것', '이 말의 속뜻 4가지 · 자주 받는 오해 3가지 · 이것만은 피해 주세요 2가지'],
  ['평소에', '연락할 때 · 약속을 잡을 때 · 같이 시간을 보낼 때 · 같이 정할 때'],
  ['말을 건넬 때', '칭찬할 때 · 부탁할 때 · 싫은 소리를 해야 할 때'],
  ['마음이 움직일 때', '지쳐 보일 때 · 서운해할 때 · 고민을 털어놓을 때 · 사과할 때 · 마음을 전할 때'],
  ['연인 사이', '마음을 드러낼 때 · 사랑받는다고 느낄 때 · 데이트 · 각자의 시간 · 다투고 나서 · 앞날 이야기'],
  ['그 밖의 사이', '친구 · 같이 일하는 사람 · 가족에게'],
];

/** 표지 (무료): 한 줄 소개 · 스스로 채우는 힘 · 상황 네 가지(지쳤을 때 · 고민 · 칭찬 · 부탁)의 대하는 법 · 알아 둘 한 가지 */
function Cover({ R, nickname }: { R: ManualReport; nickname: string }) {
  const el = ELEMENT_INFO[R.element];
  const pct = Math.max(0, Math.min(100, R.selfCharge));
  return (
    <>
      <View style={s.cover} testID="manual-cover">
        <View style={[s.coverStripe, { backgroundColor: el.hex }]} />
        <View style={s.coverTop}><Logo height={28} /></View>
        <Image source={MASCOT} style={s.coverArt} contentFit="contain" accessible={false} />
        <View style={s.coverCopy}>
          <Text style={s.eyebrow}>{nickname}님 설명서</Text>
          <Text style={s.name} accessibilityRole="header">{R.name}</Text>
          {R.line ? <Text style={s.tagline}>{R.line}</Text> : null}
          <View style={s.chips}>
            <View style={[s.chip, { borderColor: GOLD }]}><Text style={[s.chipText, { color: GOLD, opacity: 1 }]}>{R.model.mbti}</Text></View>
            <View style={s.chip}><Text style={s.chipText}>{R.model.pillar}일주</Text></View>
            <View style={s.chip}><Text style={s.chipText}>{el.ko}({el.hanja})의 기운</Text></View>
          </View>
        </View>
      </View>

      <View style={s.gauge} accessibilityLabel={`스스로 채우는 힘 ${pct}퍼센트`}>
        <View style={s.gaugeHead}>
          <Text style={s.gaugeLabel}>스스로 채우는 힘</Text>
          <Text style={s.gaugeNum}>{pct}<Text style={s.gaugeUnit}>%</Text></Text>
        </View>
        <View style={s.track}><View style={[s.fill, { width: `${Math.max(pct, 4)}%` }]} /></View>
        <View style={s.gaugeEnds}><Text style={txt.caption}>기대어 채워요</Text><Text style={txt.caption}>혼자서도 채워요</Text></View>
      </View>

      <SubHead title="한눈에 보기" caption="이럴 땐 이렇게" />
      <View style={s.specs}>
        {R.specs.map(x => (
          <View key={x.key} style={s.spec}>
            <Text style={s.scene}>{x.label}</Text>
            <Text style={s.specValue}>{x.value}</Text>
            <Text style={[txt.small, { marginTop: 4 }]}>{x.note}</Text>
          </View>
        ))}
      </View>

      <View style={s.caution}>
        <View style={s.cautionHead}>
          <SolidIcon name="alert" size={16} color={CARE} />
          <Text style={s.cautionLabel}>이것만은 알아 주세요</Text>
        </View>
        <Text style={[txt.h3, { marginTop: 8 }]}>{R.caution.title}</Text>
        <Text style={[txt.body, { marginTop: 4 }]}>{R.caution.text}</Text>
      </View>
    </>
  );
}

/** 상황 열두 가지 — [파트, 칸, 상황 이름]. 화면의 묶음 순서대로 */
const DAILY = [['contact', '연락할 때'], ['plan', '약속을 잡을 때'], ['together', '같이 시간을 보낼 때'], ['decide', '같이 무언가를 정해야 할 때']] as const;
const WORDS = [['praise', '칭찬할 때'], ['ask', '부탁할 때'], ['feedback', '싫은 소리를 해야 할 때']] as const;
const HEART = [['tired', '지쳐 보일 때'], ['upset', '서운해하거나 화났을 때'], ['worry', '고민을 털어놓을 때'], ['sorry', '내가 잘못해서 사과할 때'], ['love', '마음을 전할 때']] as const;
const LOVE = [['express', '마음을 드러낼 때'], ['loved', '사랑받는다고 느낄 때'], ['date', '데이트할 때'], ['space', '각자의 시간과 연락'], ['fight', '다투고 나서'], ['future', '앞날을 이야기할 때']] as const;
const PEOPLE = [['friend', '친구에게'], ['coworker', '같이 일하는 사람에게'], ['family', '가족에게']] as const;

/** 본문 — 먼저 알아 둘 것 · 상황 12가지 · 연인 사이 · 그 밖의 사이. 글은 모두 AI 풀이 (파트: know · daily · heart · love · people) */
function ManualBody({ nickname, reading, onRetry }: { nickname: string; reading: ReadingView<ManualReading> | null; onRetry(): void }) {
  const writing = reading?.status === 'writing';
  const { know, daily, heart, love, people } = reading?.parts ?? {};
  const pending = (lines = 3) => <PartPending writing={writing} lines={lines} />;
  const moments = <K extends string>(list: readonly (readonly [K, string])[], part: Record<K, ManualMoment> | undefined) => (
    <View style={{ gap: 10 }}>
      {list.map(([key, scene]) => <MomentCard key={key} scene={scene} moment={part?.[key]} pending={pending(5)} />)}
    </View>
  );
  return (
    <>
      <ReadingBanner reading={reading} onRetry={onRetry} />

      <PartHead n={1} title="먼저 알아 둘 것" sub={`${nickname}님을 대하기 전에`} />
      <Card style={{ marginTop: 16 }}>
        {know ? <><Text style={txt.bodyStrong}>{know.headline}</Text><Para>{know.intro}</Para></> : pending(5)}
      </Card>

      {/* 예전에 쓴 풀이에는 없는 칸: 쓰는 중이거나 글이 있을 때만 */}
      {!know || know.phrases?.length ? (
        <>
          <SubHead title="이 말의 속뜻" caption={`${nickname}님이 이렇게 말하면`} />
          <Card style={{ paddingVertical: 4 }}>
            {know ? know.phrases?.map((x, i) => (
              <View key={i} style={[s.row, i ? s.line : null]}>
                <View style={s.bubble}><Text style={txt.body}>“{bare(x.says)}”</Text></View>
                <View style={s.means}>
                  <Text style={s.meansLabel}>속뜻</Text>
                  <Text style={[txt.h3, { flex: 1 }]}>{bare(x.means)}</Text>
                </View>
                <Text style={[txt.small, { marginTop: 4 }]}>{x.tip}</Text>
              </View>
            )) : <View style={s.row}>{pending(5)}</View>}
          </Card>
        </>
      ) : null}

      <SubHead title="자주 받는 오해" caption="이렇게 보여도 실제로는" />
      <Card style={{ paddingVertical: 4 }}>
        {know ? know.misreads.map((x, i) => (
          <View key={i} style={[s.row, i ? s.line : null]}>
            <Text style={txt.h3}>{x.seen}</Text>
            <Text style={[txt.body, { marginTop: 4 }]}>{x.truth}</Text>
          </View>
        )) : <View style={s.row}>{pending(5)}</View>}
      </Card>

      <SubHead title="이것만은 피해 주세요" />
      {know ? (
        <View style={{ gap: 10 }}>
          {know.triggers.map((x, i) => (
            <View key={i} style={s.avoid}>
              <View style={s.cautionHead}>
                <SolidIcon name="alert" size={16} color={CARE} />
                <Text style={[txt.h3, { flex: 1 }]}>{x.title}</Text>
              </View>
              <Text style={[txt.body, { marginTop: 6 }]}>{x.text}</Text>
              <View style={s.instead}>
                <Text style={s.insteadLabel}>대신</Text>
                <Text style={[txt.body, { flex: 1 }]}>{x.instead}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : <Card>{pending(5)}</Card>}

      <PartHead n={2} title="이럴 땐 이렇게" sub="상황 열두 가지 · 해 줄 일과 피할 일, 말하는 법" />
      <SubHead title="평소에" />
      {moments(DAILY, daily)}
      <SubHead title="말을 건넬 때" />
      {moments(WORDS, daily)}
      <SubHead title="마음이 움직일 때" />
      {moments(HEART, heart)}

      {people && 'partner' in people ? <RelationsV1 nickname={nickname} people={people} /> : (
        <>
          <PartHead n={3} title="연인 사이" sub={`${nickname}님의 연인이 된 분께`} />
          <Card style={{ marginTop: 16 }}>
            {love ? <><Text style={txt.bodyStrong}>{love.headline}</Text><Para>{love.intro}</Para></> : pending(3)}
          </Card>
          <View style={{ marginTop: 24 }}>
            {LOVE.map(([key, scene], i) => (
              <ChapterRow key={key} n={i + 1} last={i === LOVE.length - 1} scene={scene} chapter={love?.[key]} pending={pending(3)} />
            ))}
          </View>
          {love ? <Tip title="하나만 기억한다면" style={{ marginTop: 24 }}>{love.remember}</Tip> : null}

          <PartHead n={4} title="그 밖의 사이" sub="친구 · 같이 일하는 사람 · 가족에게" />
          <View style={{ gap: 10, marginTop: 16 }}>
            {PEOPLE.map(([key, title]) => (
              <Card key={key} style={{ paddingTop: 14, paddingBottom: 4 }}>
                <Text style={s.scene}>{title}</Text>
                {people ? people[key].map((x, i) => (
                  <View key={i} style={[s.row, i ? s.line : { paddingTop: 6 }]}>
                    <Text style={txt.h3}>{bare(x.trait)}</Text>
                    <Text style={[txt.body, { marginTop: 4 }]}>{x.ask}</Text>
                  </View>
                )) : <View style={s.row}>{pending(4)}</View>}
              </Card>
            ))}
          </View>
        </>
      )}
      {people ? <Tip title="오래 곁에 두면">{people.closing}</Tip> : null}
    </>
  );
}

/**
 * 연인 사이의 한 대목 — 세로줄을 따라 위에서 아래로 읽는 글: 번호 · 큰 제목(특성) · 부탁 한 줄 · 짧은 글.
 * 2부의 ○× 카드가 열두 장 이어진 뒤라, 여기서는 카드 없이 펼쳐 놓는다.
 */
function ChapterRow({ n, last, scene, chapter, pending }: { n: number; last: boolean; scene: string; chapter: ManualChapter | undefined; pending: React.ReactNode }) {
  return (
    <View style={s.chapter}>
      <View style={s.rail}>
        <View style={s.dot}><Text style={s.dotText}>{n}</Text></View>
        {last ? null : <View style={s.railLine} />}
      </View>
      <View style={[s.chapterBody, last ? { paddingBottom: 0 } : null]}>
        <Text style={s.chapterScene}>{scene}</Text>
        {chapter ? (
          <>
            <Text style={s.chapterTitle}>{bare(chapter.trait)}</Text>
            <Text style={s.ask}>{bare(chapter.ask)}</Text>
            <Text style={[txt.body, { marginTop: 8 }]}>{chapter.story}</Text>
          </>
        ) : <View style={{ marginTop: 8 }}>{pending}</View>}
      </View>
    </View>
  );
}

const PEOPLE_V1 = [['partner', '연인에게'], ...PEOPLE] as const;

/** 예전(manual-v1)에 쓴 풀이의 3부 — 산 설명서는 다시 쓰지 않으니 그때 구성 그대로 그린다 */
function RelationsV1({ nickname, people }: { nickname: string; people: Record<'partner' | 'friend' | 'coworker' | 'family', ManualRelation> }) {
  return (
    <>
      <PartHead n={3} title="사이마다" sub={`${nickname}님과 가까운 분께 건네는 이야기`} />
      {PEOPLE_V1.map(([key, title]) => {
        const x = people[key];
        return (
          <React.Fragment key={key}>
            <SubHead title={title} />
            <Card>
              <Text style={txt.bodyStrong}>{x.line}</Text>
              <View style={{ marginTop: 8 }}>{x.dos.map((t, k) => <Bullet key={k} color={colors.accent}>{t}</Bullet>)}</View>
              <View style={s.instead}>
                <Text style={s.insteadLabel}>주의</Text>
                <Text style={[txt.body, { flex: 1 }]}>{x.dont}</Text>
              </View>
            </Card>
          </React.Fragment>
        );
      })}
    </>
  );
}

/** 상황 한 칸 — 상황 · 어느 쪽인지 한 줄 · 그때의 속 · 해 줄 일 / 피할 일 · 말하는 법 (예전 풀이는 건넬 말 한마디) */
function MomentCard({ scene, moment, pending }: { scene: string; moment: ManualMoment | undefined; pending: React.ReactNode }) {
  return (
    <Card>
      <Text style={s.scene}>{scene}</Text>
      {moment ? (
        <>
          <Text style={[txt.h3, { marginTop: 4 }]}>{moment.verdict}</Text>
          <Text style={[txt.body, { marginTop: 6 }]}>{moment.inside}</Text>
          <View style={s.todo}>
            <Do tone="ok">{moment.do}</Do>
            <Do tone="care">{moment.dont}</Do>
          </View>
          <View style={s.say}>
            <Text style={txt.caption}>{moment.how ? '말할 때는' : '이렇게 말해 보세요'}</Text>
            <Text style={[moment.how ? txt.body : txt.bodyStrong, { marginTop: 2 }]}>{moment.how ?? `“${bare(moment.say ?? '')}”`}</Text>
          </View>
        </>
      ) : <View style={{ marginTop: 8 }}>{pending}</View>}
    </Card>
  );
}

/** 따옴표 안에 넣을 말: 끝의 마침표와 풀이가 스스로 붙인 따옴표를 뗀다 */
const bare = (text: string) => text.trim().replace(/^["“”]+|["“”]+$/g, '').replace(/[.。]$/, '');

/** 해 줄 일(○) · 피할 일(×) 한 줄 */
function Do({ tone, children }: { tone: 'ok' | 'care'; children: string }) {
  return (
    <View style={s.do}>
      <View style={[s.mark, { backgroundColor: tone === 'ok' ? colors.okBg : colors.careBg }]}>
        <Text style={[s.markText, { color: tone === 'ok' ? colors.success : CARE }]}>{tone === 'ok' ? '○' : '×'}</Text>
      </View>
      <Text style={[txt.body, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

/** 부 머리 — '1부' 알약 · 제목 · 한 줄 설명. 장 제목(SubHead)보다 한 단 위 */
function PartHead({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <View style={s.part}>
      <View style={s.partPill}><Text style={s.partPillText}>{n}부</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={s.partTitle} accessibilityRole="header">{title}</Text>
        <Text style={[txt.caption, { marginTop: 2 }]}>{sub}</Text>
      </View>
    </View>
  );
}

const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const GOLD = '#FFE54A';
const CARE = isDark ? '#F0B04A' : '#B57506';

const s = StyleSheet.create({
  recommendations: { gap: 12 },
  freeContent: { marginTop: 28, marginHorizontal: -SCREEN_PX },
  // 표지 — 남색 책 표지: 왼쪽 띠는 일간의 오행 색
  cover: { marginTop: 12, minHeight: 236, borderRadius: 12, backgroundColor: '#122041', overflow: 'hidden', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 20 },
  coverStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  coverTop: { flexDirection: 'row', alignItems: 'center', marginLeft: 20, marginRight: 16 },
  coverArt: { position: 'absolute', right: 8, top: 44, width: 132, height: 132 },
  coverCopy: { marginLeft: 24, marginRight: 20, marginTop: 96 },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#DDDDDD', ...TIGHT },
  name: { ...sansW('700'), fontSize: 22, lineHeight: 28, letterSpacing: -1, color: '#FFFFFF', marginTop: 6, ...TIGHT },
  tagline: { ...sansW('400'), fontSize: 14, lineHeight: 20, letterSpacing: -0.5, color: '#DDDDDD', marginTop: 4, ...TIGHT },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { borderWidth: 0.5, borderColor: '#FFFFFF', borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2 },
  chipText: { ...sansW('600'), fontSize: 12, lineHeight: 14, color: '#FFFFFF', opacity: 0.8, ...TIGHT },
  gauge: { marginTop: 16, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderRadius: 8, backgroundColor: colors.card },
  gaugeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gaugeLabel: { ...sansW('500'), fontSize: 12, lineHeight: 18, letterSpacing: -0.6, color: colors.ink, ...TIGHT },
  gaugeNum: { ...sansW('700'), fontSize: 24, lineHeight: 29, letterSpacing: -1.2, color: colors.accent, ...TIGHT },
  gaugeUnit: { fontSize: 14 },
  track: { marginTop: 8, height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  gaugeEnds: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  specs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // 두 칸씩: 사이 10을 반씩 나눠 갖는다
  spec: { flexGrow: 1, flexBasis: '46%', padding: 14, borderRadius: radius.lg, backgroundColor: colors.card },
  specValue: { ...sansW('700'), fontSize: 15, lineHeight: 21, letterSpacing: -0.6, color: colors.ink, marginTop: 4 },
  caution: { marginTop: 10, padding: 16, borderRadius: radius.lg, backgroundColor: colors.careBg },
  cautionHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cautionLabel: { ...sansW('700'), fontSize: 12, lineHeight: 16, letterSpacing: -0.3, color: CARE, ...TIGHT },
  part: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 40, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.lineStrong },
  partPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.navy },
  partPillText: { ...sansW('700'), fontSize: 12, lineHeight: 15, color: '#FFFFFF', ...TIGHT },
  partTitle: { ...sansW('700'), fontSize: 18, lineHeight: 24, letterSpacing: -0.7, color: colors.ink },
  row: { paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  // 연인 사이 — 세로줄과 번호, 그 옆에 펼친 글
  chapter: { flexDirection: 'row', gap: 14 },
  rail: { width: 24, alignItems: 'center' },
  railLine: { flex: 1, width: 1, backgroundColor: colors.lineStrong },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft },
  dotText: { ...sansW('700'), fontSize: 12, lineHeight: 15, color: colors.accent, ...TIGHT },
  chapterBody: { flex: 1, paddingBottom: 32 },
  chapterScene: { ...sansW('500'), fontSize: 13, lineHeight: 24, letterSpacing: -0.4, color: colors.inkMute, ...TIGHT },
  chapterTitle: { ...sansW('700'), fontSize: 18, lineHeight: 25, letterSpacing: -0.7, color: colors.ink, marginTop: 2 },
  ask: { ...sansW('600'), fontSize: 15, lineHeight: 22, letterSpacing: -0.5, color: colors.accent, marginTop: 6 },
  // 이 말의 속뜻 — 말풍선 하나와 그 아래 속마음
  bubble: { alignSelf: 'flex-start', maxWidth: '90%', paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md, borderTopLeftRadius: 2, backgroundColor: colors.surface },
  means: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 10 },
  meansLabel: { ...sansW('700'), fontSize: 12, lineHeight: 22, letterSpacing: -0.3, color: colors.accent },
  mark: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  markText: { ...sansW('800'), fontSize: 15, lineHeight: 18, ...TIGHT },
  avoid: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.careBg },
  instead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  insteadLabel: { ...sansW('700'), fontSize: 12, lineHeight: 22, letterSpacing: -0.3, color: colors.inkMute },
  scene: { ...sansW('700'), fontSize: 12, lineHeight: 16, letterSpacing: -0.3, color: colors.accent },
  todo: { marginTop: 12, gap: 8 },
  do: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  say: { marginTop: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.surface },
  mine: { marginTop: 32, padding: 20, borderRadius: radius.lg, backgroundColor: colors.accentSoft, alignItems: 'center' },
  mineArt: { width: 72, height: 72, marginBottom: 8 },
});
