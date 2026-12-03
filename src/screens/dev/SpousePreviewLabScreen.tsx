/**
 * 미래 배우자 리포트 · 결제 전 미리보기 비교 (개발용).
 * 같은 예시 사람(갑목 여성, 배우자의 기운 금)으로 미리보기 방식만 바꿔 본다. 서버 호출도 결제도 없다.
 * 라우트(src/app/dev/spouse-preview.tsx)는 로컬 개발 서버(__DEV__)에서만 이 화면을 연다. 배포 번들에는 들어가지 않는다.
 */
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Icon from '../../components/Icon';
import PrimaryButton from '../../components/PrimaryButton';
import Segmented from '../../components/Segmented';
import { Coin, SubHead } from '../../components/premium/Kit';
import { ItemContents } from '../../components/premium/ItemContents';
import { scramble } from '../../components/premium/PreviewTeaser';
import { Logo } from '../../components/Mascot';
import { ITEMS, ro } from '../../services/premium/catalog';
import { IconBox, IconName, PreviewDetail, SignRow, YearChart } from '../content/SpouseScreen';
import { spousePortraitFor } from '../content/spousePortraits';
import type { User } from '../../types';
import { colors } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';

type Mode = 'applied' | 'current' | 'why' | 'timing' | 'toc' | 'taste';
type Who = 'member' | 'guest';

const MODES: { key: Mode; name: string; desc: string }[] = [
  { key: 'applied', name: '적용안 · 근거 + 목차', desc: '실제 화면 부품 그대로: 근거 세 줄은 제목만, 풀이는 흐리게 + 리포트 목차 + 결제 패널. 손님은 사진 아래 가입 버튼' },
  { key: 'current', name: '지금 방식', desc: '초상 + MBTI·띠·나이 칩 + 인연 지수 2개, 아래는 흐린 가짜 본문 위 결제 패널' },
  { key: 'why', name: 'A. 근거 먼저', desc: '"왜 이런 사람일까"의 첫 줄(배우자의 별)을 다 보여 주고, 배우자 자리·나와의 균형은 제목만' },
  { key: 'timing', name: 'B. 시기 먼저', desc: '6년 인연 지수 그래프를 통째로 공개. 해마다 무엇을 하면 좋을지는 잠금' },
  { key: 'toc', name: 'C. 목차 공개', desc: '10개 섹션과 각각 몇 개가 들어 있는지를 목록으로. 흐린 본문 없이 무엇을 사는지 보여 주기' },
  { key: 'taste', name: 'D. 한 조각 맛보기', desc: '알아보는 신호 5개 중 1개와 성격 제목 3개를 공개, 나머지는 흐리게' },
];

/* ---------- 예시 사람: 1995-03-14 07:30 여성 (엔진 테스트와 같은 사주) ---------- */
const SAMPLE = {
  nickname: '민지',
  headline: '약속을 꼭 지키는 사람, 단정하고 반듯한 상대',
  mbti: 'ISTJ',
  animal: '토끼',
  ageGap: '듬직한 연상',
  stem: '辛',
  years: [
    { yy: 2026, v: 72 }, { yy: 2027, v: 65 }, { yy: 2028, v: 91 },
    { yy: 2029, v: 78 }, { yy: 2030, v: 60 }, { yy: 2031, v: 84 },
  ],
  best: 2028,
  why: [
    { icon: 'star' as IconName, label: '배우자의 별', title: '갑목(甲木)인 나를 다스리는 금(金)', text: '일간이 갑목(甲木)인 여성에게 배우자의 별은 나를 다스리는 기운(관성)이에요. 목(木)을 다스리는 건 금(金)이라, 금(金)의 기운을 지닌 사람으로 그려져요. 그중에서도 정식 배우자를 뜻하는 정관은 신금(辛金)이라, 보석 같은 결을 지닌 사람이에요.' },
    { icon: 'users' as IconName, label: '배우자 자리 · 생활을 함께 꾸리는 사람', title: '진(辰) · 편재', text: '' },
    { icon: 'heartBox' as IconName, label: '나와의 균형', title: '금(金) · 내게 구신', text: '' },
  ],
  traits: ['한 말은 꼭 지키는 사람', '살림을 계획으로 꾸리는 사람', '천천히 마음을 여는 사람'],
  sign: '작은 약속이라도 한 말은 꼭 지켜요. 다음 날 "어제 말한 거 찾아봤어요" 하고 먼저 연락이 와요.',
};
/** 흐리게 깔 가짜 문장 (실제 글은 보내지 않는다는 가정) */
const DUMMY = [
  '처음 만난 자리에서도 이야기가 자연스럽게 이어지고 다음 약속이 쉽게 잡혀요.',
  '내가 지나가듯 한 말을 기억해 두었다가 며칠 뒤에 챙겨 와요.',
  '모임이 끝나고 돌아가는 길에 잘 들어갔는지 꼭 확인해요.',
  '애매한 말 대신 원하는 것을 분명하게 말해 줘서 마음이 편해요.',
];
const TOC: { title: string; what: string }[] = [
  { title: '그 사람은 이런 사람', what: '성격 3가지 · 첫인상' },
  { title: '사랑하는 방식과 경제관', what: '사랑 표현 · 돈 · 하는 일' },
  { title: '이런 신호가 보이면 그 사람', what: '알아보는 신호 5개' },
  { title: '찰떡 조건', what: 'MBTI 3 · 띠 · 나이 차 · 노력할 상대' },
  { title: '나의 배우자 운', what: '배우자의 별 · 배우자 자리' },
  { title: '언제 만날까요?', what: '6년 인연 지수 · 좋은 달 · 인연 대운' },
  { title: '어디서, 어떻게 만날까요?', what: '만나는 길 · 장소 3곳' },
  { title: '결혼 생활 미리보기', what: '집 안 분위기 · 다투기 쉬운 지점' },
  { title: '내가 놓치기 쉬운 것', what: '작은 습관 3개' },
  { title: '인연을 끌어오는 법', what: '개운법 3개' },
];

export default function SpousePreviewLabScreen() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [who, setWho] = useState<Who>('member');
  if (mode) return <Demo mode={mode} guest={who === 'guest'} onBack={() => setMode(null)} />;
  return (
    <Screen title="배우자 미리보기 비교" back>
      <Text style={s.lead}>미래 배우자 리포트를 사기 전에 보이는 화면만 바꿔 볼 수 있어요. 모두 같은 예시 사람으로 그렸고, 결제 버튼은 눌러도 아무 일도 없어요.</Text>
      <View style={{ marginTop: 20 }}>
        <Text style={s.label}>보는 사람</Text>
        <View style={{ marginTop: 8 }}>
          <Segmented<Who> options={[{ key: 'member', label: '가입한 회원' }, { key: 'guest', label: '가입 전 손님' }]} value={who} onChange={setWho} />
        </View>
        <Text style={s.desc}>손님은 초상이 흐리게 나오고, 버튼이 ‘가입하고 …’로 바뀌어요.</Text>
      </View>
      <View style={{ gap: 12, marginTop: 24 }}>
        {MODES.map(m => (
          <Card key={m.key} onPress={() => setMode(m.key)} accessibilityLabel={`${m.name} 보기`}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{m.name}</Text>
                <Text style={s.desc}>{m.desc}</Text>
              </View>
              <Text style={s.go}>보기 →</Text>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function Demo({ mode, guest, onBack }: { mode: Mode; guest: boolean; onBack(): void }) {
  const meta = MODES.find(m => m.key === mode)!;
  return (
    <Screen title="미래 배우자 리포트" onBack={onBack}>
      <View style={s.banner}><Text style={s.bannerText}>{meta.name} · {meta.desc}</Text></View>
      <SpouseHero guest={guest} compact={mode === 'timing'} />
      {mode === 'applied' && guest ? <PrimaryButton label="가입하고 배우자 이미지 보기" onPress={() => undefined} style={{ marginTop: 12 }} /> : null}
      {mode !== 'timing' ? <Stats /> : null}
      {mode === 'applied' ? <><PreviewDetail why={{ chain: SAMPLE.why[0].title, seat: SAMPLE.why[1].title, seatWord: '생활을 함께 꾸리는 사람', fit: SAMPLE.why[2].title }} /><FakeGate guest={guest} ghost={false} contents={false} /></> : null}
      {mode === 'current' ? <FakeGate guest={guest} /> : null}
      {mode === 'why' ? <><WhyTeaser /><FakeGate guest={guest} /></> : null}
      {mode === 'timing' ? <><TimingTeaser /><FakeGate guest={guest} ghost={false} /></> : null}
      {mode === 'toc' ? <><TocTeaser /><FakeGate guest={guest} ghost={false} contents={false} /></> : null}
      {mode === 'taste' ? <><TasteTeaser /><FakeGate guest={guest} /></> : null}
    </Screen>
  );
}

/* ---------- 공통: 지금 화면의 초상 · 지수 ---------- */
function SpouseHero({ guest, compact }: { guest: boolean; compact?: boolean }) {
  const portrait = spousePortraitFor({ gender: 'female', natal: null } as unknown as Pick<User, 'gender' | 'natal'>, 'metal', SAMPLE.stem);
  const source = guest ? portrait?.preview : portrait?.full;
  return (
    <View style={[s.hero, compact && s.heroCompact]}>
      {source ? <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessible={false} /> : null}
      {guest ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.1)' }]} /> : null}
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']} locations={[0.176, 0.746]} style={s.heroShade} />
      <View style={{ marginLeft: 16, alignSelf: 'flex-start' }}><Logo height={30} /></View>
      <View style={{ marginHorizontal: 20 }}>
        <Text style={s.eyebrow}>{SAMPLE.nickname}님의 미래 배우자는</Text>
        <Text style={s.headline}>{SAMPLE.headline.replace(', ', ',\n')}</Text>
        <View style={s.chips}>
          <View style={[s.chip, { borderColor: GOLD }]}><Text style={[s.chipText, { color: GOLD, opacity: 1 }]}>{SAMPLE.mbti}</Text></View>
          <View style={s.chip}><Text style={s.chipText}>{SAMPLE.animal}띠</Text></View>
          <View style={s.chip}><Text style={s.chipText}>{SAMPLE.ageGap}</Text></View>
        </View>
      </View>
    </View>
  );
}

function Stats() {
  return (
    <View style={s.stats}>
      <View style={s.stat}><Text style={s.statLabel}>올해 인연 지수</Text><Text style={s.statNum}>{SAMPLE.years[0].v}</Text></View>
      <View style={s.stat}><Text style={s.statLabel}>인연이 가장 강한 해</Text><Text style={s.statNum}>{SAMPLE.best}</Text></View>
    </View>
  );
}

/** LockGate와 같은 모양. 결제 대신 아무 일도 하지 않는다. ghost: 흐린 가짜 본문을 깔지 */
function FakeGate({ guest, ghost = true, contents = true }: { guest: boolean; ghost?: boolean; contents?: boolean }) {
  const item = ITEMS.spouse();
  const [tapped, setTapped] = useState(false);
  const panel = (
    <View style={[s.panel, ghost ? s.panelFloat : { marginTop: 16 }]}>
      <View style={s.lockIco}><Icon name="lock" size={26} color={colors.accent} strokeWidth={1.8} /></View>
      <Text style={[txt.h3, { marginTop: 10, textAlign: 'center' }]}>{item.title}</Text>
      {contents ? <ItemContents desc={item.desc} center style={{ marginTop: 10 }} /> : null}
      <PrimaryButton
        label={guest ? '가입하고 배우자 이미지 보기' : `${item.cost}${ro(item.cost)} 전체 보기`}
        icon={guest ? undefined : <Coin size={18} />}
        onPress={() => setTapped(true)}
        style={{ marginTop: 16, alignSelf: 'stretch' }}
      />
      <Text style={[txt.caption, { marginTop: 10, textAlign: 'center' }]}>{tapped ? '비교 화면이라 결제하지 않아요' : item.scope}</Text>
    </View>
  );
  if (!ghost) return panel;
  return (
    <View style={{ marginTop: 12, minHeight: 470 }}>
      <View style={[s.ghostWrap, BLUR]} pointerEvents="none">
        {[0, 1, 2].map(k => (
          <View key={k}>
            <View style={s.ghostHead} />
            <View style={s.ghostCard}>{(['92%', '100%', '84%', '96%', '60%'] as const).map((w, i) => <View key={i} style={[s.ghostLine, { width: w }]} />)}</View>
          </View>
        ))}
        <LinearGradient colors={[colors.cream + '00', colors.cream]} locations={[0.25, 0.95]} style={StyleSheet.absoluteFill} />
      </View>
      {panel}
    </View>
  );
}

/** 흐린 글 — 실제 글은 보내지 않는다는 가정으로 가짜 문장을 흐리게 */
function Blurred({ text, lines = 2 }: { text?: string; lines?: number }) {
  if (Platform.OS !== 'web') {
    return <View style={{ gap: 6, marginTop: 4 }}>{Array.from({ length: lines }, (_, i) => <View key={i} style={[s.ghostLine, { width: i === lines - 1 ? '70%' : '100%' }]} />)}</View>;
  }
  return <Text style={[txt.small, { marginTop: 4 }, BLUR_TEXT]} aria-hidden>{scramble(text ?? DUMMY[0])}</Text>;
}

/* ---------- A. 근거 먼저 ---------- */
function WhyTeaser() {
  return (
    <>
      <SubHead title="왜 이런 사람일까" caption="내 사주에서 이 사람이 그려진 이유" />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {SAMPLE.why.map((r, i) => (
          <View key={r.label} style={[s.wrow, i ? s.line : null]}>
            <IconBox icon={r.icon} />
            <View style={{ flex: 1 }}>
              <Text style={txt.caption}>{r.label}</Text>
              <Text style={[txt.h3, { marginTop: 2 }]}>{r.title}</Text>
              {r.text ? <Text style={[txt.small, { marginTop: 4 }]}>{r.text}</Text> : <><Blurred text={DUMMY[i]} /><LockNote>리포트에서 풀어 드려요</LockNote></>}
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

/* ---------- B. 시기 먼저 ---------- */
function TimingTeaser() {
  return (
    <>
      <SubHead title="언제 만날까요?" caption="앞으로 6년 인연 지수 · 미리 공개" />
      <Card style={{ paddingTop: 13 }}>
        <YearChart data={SAMPLE.years} best={SAMPLE.best} />
        <View style={{ marginTop: 4 }}>
          {SAMPLE.years.map((x, i) => (
            <View key={x.yy} style={[{ paddingVertical: 10 }, i ? s.line : null]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: x.yy === SAMPLE.best ? colors.love : colors.ink }}>{x.yy}년 · {x.v}</Text>
              {x.yy === SAMPLE.best
                ? <Text style={[txt.small, { marginTop: 2 }]}>6년 중 인연이 가장 강한 해예요. 이 해에 무엇을 하면 좋을지는 리포트에서 알려 드려요.</Text>
                : <Blurred text={DUMMY[i % DUMMY.length]} lines={1} />}
            </View>
          ))}
        </View>
      </Card>
      <View style={[s.stats, { marginTop: 10 }]}>
        <View style={s.stat}><Text style={s.statLabel}>인연 대운</Text><Text style={[s.statNum, { fontSize: 18 }]}>2개</Text></View>
        <View style={s.stat}><Text style={s.statLabel}>연애운 강한 달</Text><Text style={[s.statNum, { fontSize: 18 }]}>3개</Text></View>
      </View>
    </>
  );
}

/* ---------- C. 목차 공개 ---------- */
function TocTeaser() {
  return (
    <>
      <SubHead title="리포트에 담긴 것" caption="10개 섹션 · 한 번 열면 계속 볼 수 있어요" />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {TOC.map((t, i) => (
          <View key={t.title} style={[s.tocRow, i ? s.line : null]}>
            <Text style={s.tocNum}>{String(i + 1).padStart(2, '0')}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.tocTitle}>{t.title}</Text>
              <Text style={[txt.caption, { marginTop: 2 }]}>{t.what}</Text>
            </View>
            <Icon name="lock" size={14} color={colors.inkMute} />
          </View>
        ))}
      </Card>
    </>
  );
}

/* ---------- D. 한 조각 맛보기 ---------- */
function TasteTeaser() {
  return (
    <>
      <SubHead title="그 사람은 이런 사람" caption="성격 3가지 · 미리 공개" />
      <View style={s.traits}>
        {SAMPLE.traits.map(t => <View key={t} style={s.trait}><Text style={s.traitText}>{t}</Text></View>)}
      </View>
      <SubHead title="이런 신호가 보이면 그 사람이에요" caption="5개 중 1개 미리 공개" />
      <Card style={{ gap: 10 }}>
        <SignRow>{SAMPLE.sign}</SignRow>
        {DUMMY.map((d, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={s.dot} />
            <View style={{ flex: 1 }}><Blurred text={d} lines={1} /></View>
          </View>
        ))}
        <LockNote>나머지 4개는 리포트에서</LockNote>
      </Card>
    </>
  );
}

function LockNote({ children }: { children: string }) {
  return (
    <View style={s.lockNote}>
      <Icon name="lock" size={12} color={colors.inkMute} />
      <Text style={txt.caption}>{children}</Text>
    </View>
  );
}

const GOLD = '#FFE54A';
const BLUR = Platform.OS === 'web' ? ({ filter: 'blur(3px)' } as object) : null;
const BLUR_TEXT = Platform.OS === 'web' ? ({ filter: 'blur(4px)', userSelect: 'none' } as object) : null;

const s = StyleSheet.create({
  lead: { fontSize: 14, lineHeight: 21, color: colors.inkSub },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 15, fontWeight: '700', color: colors.ink },
  desc: { marginTop: 4, fontSize: 13, lineHeight: 19, color: colors.inkSub },
  go: { fontSize: 13, fontWeight: '700', color: colors.accent },
  banner: { marginTop: 4, padding: 10, borderRadius: radius.md, backgroundColor: colors.accentSoft },
  bannerText: { fontSize: 12, lineHeight: 17, color: colors.accent, fontWeight: '600' },
  // 아래는 SpouseScreen의 초상·지수와 같은 값
  hero: { marginTop: 12, aspectRatio: 327 / 409, minHeight: 280, borderRadius: 12, backgroundColor: '#122041', overflow: 'hidden', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 20 },
  heroCompact: { aspectRatio: 327 / 260 },
  heroShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 173 },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#DDDDDD' },
  headline: { ...sansW('700'), fontSize: 20, lineHeight: 24, letterSpacing: -1, color: colors.white, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingLeft: 2 },
  chip: { borderWidth: 0.5, borderColor: colors.white, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 2 },
  chipText: { ...sansW('600'), fontSize: 12, lineHeight: 14, color: colors.white, opacity: 0.8 },
  stats: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.card },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { ...sansW('500'), fontSize: 12, lineHeight: 18, letterSpacing: -0.6, color: colors.ink },
  statNum: { ...sansW('700'), fontSize: 24, lineHeight: 29, letterSpacing: -1.2, color: colors.accent },
  // LockGate와 같은 값
  ghostWrap: { maxHeight: 470, overflow: 'hidden', opacity: 0.5 },
  ghostHead: { width: '40%', height: 16, borderRadius: 8, backgroundColor: colors.lineStrong, marginTop: 20, marginBottom: 12 },
  ghostCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, gap: 10 },
  ghostLine: { height: 11, borderRadius: 6, backgroundColor: colors.line },
  panel: { backgroundColor: colors.cream, borderRadius: radius.lg, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, shadowColor: '#28200A', shadowOpacity: 0.22, shadowRadius: 25, shadowOffset: { width: 0, height: 20 }, elevation: 12 },
  panelFloat: { position: 'absolute', left: 4, right: 4, top: 40 },
  lockIco: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  wrow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  lockNote: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  tocRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  tocNum: { ...sansW('700'), fontSize: 13, color: colors.accent, width: 20 },
  tocTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  traits: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  trait: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.card },
  traitText: { ...sansW('600'), fontSize: 13, color: colors.ink },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surface },
});
