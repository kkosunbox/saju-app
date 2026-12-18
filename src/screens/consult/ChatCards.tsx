/**
 * 운알톡 답 아래 카드 (서버 turns[].card) — 운알이가 짧게 답하고, 볼 것·할 것은 카드가 맡는다.
 * days 날짜 달력 · compat 바로 궁합 · fortune 다른 사람의 오늘 운세 · chart 내 사주 한눈에 · help 알·결제 안내.
 * 궁합과 다른 사람 운세는 대화에서 나온 이름·생일로 입력 칸을 채워 두고, 여기서 넣으면 궁합 상대 · 프로필에 그대로 저장된다.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { NativeStackNavigationProp, useNavigation } from '@/navigation/compat';
import PressableScale from '../../components/PressableScale';
import PrimaryButton from '../../components/PrimaryButton';
import TextField from '../../components/TextField';
import Icon from '../../components/Icon';
import { Amount } from '../../components/Amount';
import { BirthDateField, CalendarType, JasiSide, SIJIN, checkBirth, sijinOf, sijinTime } from '../../components/BirthFields';
import { StreamBlock } from '../../components/Stream';
import { useApp } from '../../context/AppContext';
import { usePremium } from '../../context/PremiumContext';
import { RootStackParamList } from '../../navigation/types';
import { ITEMS, SUBSCRIPTION } from '../../services/premium/catalog';
import { goLogin } from '../../services/loginIntent';
import { trackAction } from '../../services/screenViews';
import { compatApi, compatKeys } from '../../services/server/compatApi';
import type { ChatCard, ChatCardPerson, ChatCardRelation } from '../../services/server/consultApi';
import { ApiError } from '../../api/client';
import { queryClient } from '../../api/query';
import { BRANCHES, ELEMENT_INFO, Element, STEMS } from '../../data/sajuData';
import { CompatibilityResult, ProfileRelationship, Relationship, RELATIONSHIP_LABEL } from '../../types';
import { weekdayOf } from '../../utils/date';
import { josa } from '../../services/share/shareSpecs';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW } from '../../theme/typography';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// 엄마·누나처럼 부르는 말에는 '님'을 붙이지 않는다 (엄마님 X)
const KIN = /^(우리 ?)?(엄마|아빠|어머니|아버지|어머님|아버님|할머니|할아버지|누나|언니|오빠|형|동생|남동생|여동생|남편|아내|와이프|남친|여친|남자친구|여자친구|딸|아들)$/;
const honor = (name: string) => (KIN.test(name) ? name : `${name}님`);
/** 부른 말 + 조사 (민수님과 · 엄마와) */
const honorJ = (name: string, a: string, b: string) => { const h = honor(name); return h + josa(h, a, b); };

/** 카드 한 장 — 운알이 말풍선과 같은 줄에서 시작하는 흰 칸 */
function CardShell({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <StreamBlock>
      <View style={s.card}>
        {title ? <Text accessibilityRole="header" style={s.title}>{title}</Text> : null}
        {children}
      </View>
    </StreamBlock>
  );
}

/** 카드 아래 이어 가기 한 줄 — 제목 · 값(무료) · › */
function LinkRow({ title, desc, cost, free, onPress, track }: { title: string; desc?: string; cost?: number; free?: boolean; onPress(): void; track: string }) {
  return (
    <PressableScale onPress={() => { trackAction(`chat_card_${track}`); onPress(); }} style={s.linkRow} scaleTo={0.98} accessibilityLabel={`${title}${cost ? `, ${cost}알` : free ? ', 무료' : ''}`}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.linkTitle} numberOfLines={1}>{title}</Text>
        {desc ? <Text style={s.caption} numberOfLines={1}>{desc}</Text> : null}
      </View>
      {cost ? <Amount value={cost} size={13} style={s.price} /> : free ? <View style={s.freeChip}><Text style={s.freeChipText}>무료</Text></View> : null}
      <Icon name="chevronRight" size={14} color={colors.inkMute} strokeWidth={2.2} />
    </PressableScale>
  );
}

/* ---------- 1. 날짜 달력 ---------- */

const PURPOSE_LABEL: Record<string, string> = { move: '이사', contract: '계약', confess: '고백', interview: '면접', travel: '여행', start: '새 출발' };
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
// 달력 줄은 월요일부터 — "이번 주 · 다음 주"(월~일)가 한 줄에 들어간다
const ROW = ['월', '화', '수', '목', '금', '토', '일'];
const md = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
const mdw = (iso: string) => `${md(iso)}(${WEEK[weekdayOf(iso)]})`;

function DaysCard({ card }: { card: Extract<ChatCard, { kind: 'days' }> }) {
  const nav = useNavigation<Nav>();
  const good = new Set(card.good);
  const caution = new Set(card.caution);
  // 주 단위 줄(월요일부터): 첫날 요일만큼 빈칸을 두고, 마지막 주는 빈칸으로 채운다
  const cells: (typeof card.days[number] | null)[] = [...Array((weekdayOf(card.from) + 6) % 7).fill(null), ...card.days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const purpose = card.purpose ? PURPOSE_LABEL[card.purpose] : null;
  return (
    <CardShell title={`${purpose ? `${purpose}하기 좋은 날 · ` : ''}${md(card.from)}~${md(card.to)}`}>
      <View style={s.week}>
        {ROW.map(w => <Text key={w} style={[s.weekday, w === '일' && { color: colors.danger }]}>{w}</Text>)}
      </View>
      {weeks.map((row, r) => (
        <View key={r} style={s.week}>
          {row.map((d, i) => {
            if (!d) return <View key={i} style={s.cell} />;
            const day = Number(d.date.slice(8, 10));
            const on = good.has(d.date);
            const bad = caution.has(d.date);
            // 달이 바뀌는 날(1일)과 첫 칸에는 달을 붙인다
            const showMonth = day === 1 || d.date === card.from;
            return (
              <View key={i} style={s.cell} accessibilityLabel={`${mdw(d.date)}${on ? ', 좋은 날' : bad ? ', 조심할 날' : ''}`}>
                <Text style={s.cellMonth}>{showMonth ? `${Number(d.date.slice(5, 7))}월` : ' '}</Text>
                <View style={[s.dayDot, on && s.dayGood, bad && s.dayBad]}>
                  <Text style={[s.dayNum, on && { color: colors.white, ...sansW('700') }, bad && { color: colors.danger, ...sansW('700') }]}>{day}</Text>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <View style={s.dayList}>
        {card.good.map(d => (
          <View key={d} style={s.dayLine}>
            <View style={[s.legendDot, { backgroundColor: colors.purple }]} />
            <Text style={s.dayLineText}>{mdw(d)}</Text>
            <Text style={s.caption}>좋은 날</Text>
          </View>
        ))}
        {card.caution.map(d => (
          <View key={d} style={s.dayLine}>
            <View style={[s.legendDot, s.legendBad]} />
            <Text style={s.dayLineText}>{mdw(d)}</Text>
            <Text style={s.caption}>조심할 날</Text>
          </View>
        ))}
      </View>
      <LinkRow
        title={`${purpose ?? '이사 · 계약 · 고백'} 길일 TOP 5`}
        desc="이유 · 귀인일 · 피해야 할 날 · 당일 팁"
        cost={ITEMS.lucky('move', card.from).cost}
        onPress={() => nav.navigate('Lucky')}
        track="days_lucky"
      />
    </CardShell>
  );
}

/* ---------- 2·3. 사람 입력 (궁합 상대 · 프로필 공통) ---------- */

interface PersonDraft {
  name: string; relation: ChatCardRelation | null; gender: 'male' | 'female' | null;
  digits: string; calendar: CalendarType; leap: boolean;
  /** null + timeUnknown: 시간 모름 */
  sijin: number | null; jasi: JasiSide | null; timeUnknown: boolean;
  /** 대화에서 말한 정확한 시각(14:20) — 칩을 다시 고르기 전까지 그대로 보낸다 */
  exact: string | null;
}

/** "HH:mm" → 그 시각이 든 시진 (자시 23:30~01:30은 자정 전·후까지) */
const sijinAt = (t: string): { sijin: number; jasi: JasiSide | null } => {
  const [h, m] = t.split(':').map(Number);
  const min = h * 60 + m;
  const sijin = Math.floor(((min + 30) % 1440) / 120);
  return { sijin, jasi: sijin === 0 ? (min >= 1410 ? 'before' : 'after') : null };
};

const draftOf = (p: ChatCardPerson): PersonDraft => {
  const sj = p.birthTime ? sijinOf(p.birthTime) ?? sijinAt(p.birthTime) : null;
  return {
    name: p.name ?? '', relation: p.relation, gender: p.gender,
    digits: (p.birthDate ?? '').replace(/-/g, ''), calendar: p.lunar ? 'lunar' : 'solar', leap: false,
    sijin: sj?.sijin ?? null, jasi: sj?.jasi ?? null, timeUnknown: !sj,
    exact: p.birthTime && !sijinOf(p.birthTime) ? p.birthTime : null,
  };
};

/** 고르는 버튼 — 칸을 나눠 같은 너비로 (관계 · 성별 · 시간 모름) */
// 고른 칸은 하늘색 테두리 + 옅은 바탕으로만 — 진한 채움은 맨 아래 제출 버튼 하나에만 쓴다
function Choice({ label, sub, on, onPress, style }: { label: string; sub?: string; on: boolean; onPress(): void; style?: object }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.97} style={[s.choice, sub ? s.choiceTall : null, on && s.choiceOn, style]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={sub ? `${label} ${sub}` : label}>
      <Text style={[s.choiceText, on && s.choiceTextOn]} numberOfLines={1}>{label}</Text>
      {sub ? <Text style={[s.choiceSub, on && s.choiceSubOn]} numberOfLines={1}>{sub}</Text> : null}
    </PressableScale>
  );
}

function Field({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={s.fieldHead}>
        <Text style={s.fieldLabel}>{title}</Text>
        {hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** 12시진 — 4칸씩, 이름과 시간대 두 줄. 자시는 자정 전·후를 한 번 더 고른다 */
function TimeGrid({ draft, set }: { draft: PersonDraft; set(d: PersonDraft): void }) {
  const picked = draft.timeUnknown ? null : draft.sijin;
  return (
    <>
      <View style={s.choiceGrid}>
        {SIJIN.map((x, b) => (
          <Choice key={x.label} label={x.label} sub={x.range} on={picked === b} style={s.choiceQuarter}
            onPress={() => set({ ...draft, sijin: b, jasi: b === 0 ? draft.jasi : null, timeUnknown: false, exact: null })} />
        ))}
      </View>
      {picked === 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={s.caption}>자시는 자정을 사이에 두고 날짜가 바뀌어요. 언제였나요?</Text>
          <View style={s.choiceRow}>
            <Choice label="자정 전" sub="23:30~24:00" on={draft.jasi === 'before'} onPress={() => set({ ...draft, jasi: 'before', exact: null })} style={{ flex: 1 }} />
            <Choice label="자정 후" sub="00:00~01:30" on={draft.jasi === 'after'} onPress={() => set({ ...draft, jasi: 'after', exact: null })} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
      <PressableScale onPress={() => set({ ...draft, timeUnknown: !draft.timeUnknown, sijin: null, jasi: null, exact: null })} scaleTo={0.98}
        style={s.unknownRow} accessibilityRole="checkbox" accessibilityState={{ checked: draft.timeUnknown }} accessibilityLabel="태어난 시간 모름">
        <View style={[s.checkBox, draft.timeUnknown && s.checkBoxOn]}>
          {draft.timeUnknown ? <Icon name="check" size={12} color={colors.white} strokeWidth={3} /> : null}
        </View>
        <Text style={s.unknownText}>태어난 시간을 몰라요</Text>
      </PressableScale>
    </>
  );
}

function PersonForm({ draft, set, relations, submitLabel, busy, onSubmit }: {
  draft: PersonDraft; set(d: PersonDraft): void;
  relations: { key: ChatCardRelation; label: string }[];
  submitLabel: string; busy: boolean; onSubmit(): void;
}) {
  const birth = checkBirth(draft.digits, draft.calendar);
  const timeOk = draft.timeUnknown || (draft.sijin !== null && (draft.sijin !== 0 || !!draft.jasi));
  const ok = !!draft.name.trim() && !!draft.relation && !!draft.gender && birth.ok && timeOk;
  return (
    <View style={{ gap: 18 }}>
      <Field title="이름">
        <TextField value={draft.name} onChangeText={t => set({ ...draft, name: t.slice(0, 12) })} placeholder="이름이나 애칭을 입력해주세요" compact containerStyle={s.input} accessibilityLabel="이름" />
      </Field>
      <Field title="관계">
        <View style={s.choiceGrid}>
          {relations.map(r => <Choice key={r.key} label={r.label} on={draft.relation === r.key} onPress={() => set({ ...draft, relation: r.key })} style={s.choiceQuarter} />)}
        </View>
      </Field>
      <Field title="성별">
        <View style={s.choiceRow}>
          {(['female', 'male'] as const).map(g => <Choice key={g} label={g === 'female' ? '여성' : '남성'} on={draft.gender === g} onPress={() => set({ ...draft, gender: g })} style={{ flex: 1 }} />)}
        </View>
      </Field>
      <View style={s.divider} />
      <BirthDateField label={<Text style={s.fieldLabel}>생년월일</Text>} digits={draft.digits} onChange={v => set({ ...draft, digits: v })} placeholder="생년월일을 입력해주세요"
        calendar={draft.calendar} onCalendar={c => set({ ...draft, calendar: c })} leap={draft.leap} onLeap={v => set({ ...draft, leap: v })} compact fieldStyle={s.input} />
      <Field title="태어난 시간" hint="알면 더 정확해요">
        <TimeGrid draft={draft} set={set} />
        {draft.exact && !draft.timeUnknown ? <Text style={s.caption}>말씀하신 {draft.exact}로 볼게요</Text> : null}
      </Field>
      <PrimaryButton label={busy ? '잠시만요…' : submitLabel} onPress={onSubmit} disabled={!ok || busy} style={{ marginTop: 4 }} />
    </View>
  );
}

const timeOfDraft = (d: PersonDraft) => (d.timeUnknown || d.sijin === null ? null : d.exact ?? sijinTime(d.sijin, d.jasi));
const isoOfDraft = (d: PersonDraft) => checkBirth(d.digits, d.calendar).iso;

/** 궁합 관계 칩 (궁합 화면과 같은 넷) — 대화의 관계를 그 넷으로 */
const COMPAT_RELATIONS: { key: ChatCardRelation; label: string }[] = [
  { key: 'lover', label: '연인' }, { key: 'friend', label: '친구' }, { key: 'parent', label: '가족' }, { key: 'work', label: '동료' },
];
const compatRelationOf = (r: ChatCardRelation | null): Relationship =>
  r === 'friend' || r === 'other' ? 'friend' : r === 'work' ? 'work' : r === 'parent' || r === 'child' || r === 'sibling' ? 'family' : 'lover';
const compatChipOf = (r: ChatCardRelation | null): ChatCardRelation | null =>
  r === null ? null : ({ lover: 'lover', spouse: 'lover', friend: 'friend', other: 'friend', work: 'work', parent: 'parent', child: 'parent', sibling: 'parent' } as const)[r];

/* ---------- 2. 바로 궁합 ---------- */

function CompatCard({ card, at }: { card: Extract<ChatCard, { kind: 'compat' }>; at: string }) {
  const nav = useNavigation<Nav>();
  const { user, account } = useApp();
  const { toast } = usePremium();
  const [draft, setDraft] = useState<PersonDraft>(() => ({ ...draftOf(card.person), relation: compatChipOf(card.person.relation) }));
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<CompatibilityResult | null>(null);
  // 이 대화 뒤에 같은 이름으로 저장한 궁합이 있으면 그 결과를 보여 준다 (화면을 다시 열어도)
  const list = useQuery({ queryKey: compatKeys.list, queryFn: () => compatApi.list(user!.id), enabled: !!account && !!user });
  const name = card.person.name?.trim();
  const saved = made ?? (name ? list.data?.find(r => r.target.nickname === name && r.createdAt >= at) ?? null : null);

  const submit = async () => {
    if (!user || busy) return;
    if (!account) { goLogin({ kind: 'unlock', title: '궁합' }); return; }
    setBusy(true);
    trackAction('chat_card_compat_submit');
    try {
      const r = await compatApi.create(user.id, {
        nickname: draft.name.trim(), relationship: compatRelationOf(draft.relation),
        calendarType: draft.calendar, birthDate: isoOfDraft(draft), isLeapMonth: draft.calendar === 'lunar' && draft.leap,
        birthTime: timeOfDraft(draft), birthPlace: null, gender: draft.gender!, mbti: null, bloodType: null,
      }, { profileId: user.profileId });
      setMade(r);
      queryClient.invalidateQueries({ queryKey: compatKeys.list });
    } catch (e) {
      toast(e instanceof ApiError && e.code === 'INVALID_BIRTH_DATE' ? '생년월일을 확인해 주세요' : '궁합을 보지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      setBusy(false);
    }
  };

  if (saved) {
    return (
      <CardShell title={`${honorJ(saved.target.nickname, '과', '와')} 나의 궁합`}>
        <View style={s.scoreRow}>
          <Text style={s.score}>{saved.total}</Text>
          <Text style={s.scoreUnit}>점</Text>
        </View>
        <Text style={s.body}>{saved.summary}</Text>
        <Text style={s.caption}>궁합 상대에 저장했어요</Text>
        <LinkRow title="궁합 자세히 보기" desc="연애 · 성격 · 대화 · 돈 궁합" free onPress={() => nav.navigate('Compatibility', { result: saved })} track="compat_result" />
        <LinkRow title={`${honorJ(saved.target.nickname, '과', '와')} 심층 궁합`} desc="케미 타입 · 서로에게 어떤 사람인지 · 좋은 날" cost={ITEMS.compat(0, '').cost} onPress={() => nav.navigate('Compatibility', { result: saved })} track="compat_deep" />
      </CardShell>
    );
  }
  return (
    <CardShell title={name ? `${honorJ(name, '과', '와')} 궁합 바로 보기` : '궁합 바로 보기'}>
      <Text style={s.caption}>생년월일을 넣으면 바로 보여 드리고, 궁합 상대에도 저장해 둘게요</Text>
      <PersonForm draft={draft} set={setDraft} relations={COMPAT_RELATIONS} submitLabel="궁합 보기" busy={busy} onSubmit={() => { void submit(); }} />
    </CardShell>
  );
}

/* ---------- 3. 다른 사람의 오늘 운세 ---------- */

const PROFILE_RELATIONS: { key: ChatCardRelation; label: string }[] =
  (['parent', 'lover', 'spouse', 'child', 'sibling', 'friend', 'work', 'other'] as const).map(key => ({ key, label: RELATIONSHIP_LABEL[key] }));

function FortuneCard({ card }: { card: Extract<ChatCard, { kind: 'fortune' }> }) {
  const nav = useNavigation<Nav>();
  const { user, account, profiles, saveProfile, selectFortuneProfile } = useApp();
  const { toast } = usePremium();
  const [draft, setDraft] = useState<PersonDraft>(() => draftOf(card.person));
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  if (!user) return null;
  const others = profiles.filter(p => !p.isPrimary);
  const name = card.person.name?.trim();
  // 대화에서 부른 이름의 프로필, 없으면 그 관계의 프로필이 하나뿐일 때 그것 — 대화에서 생일을 말했으면 그 생일과 같은 프로필만
  const said = card.person.birthDate;
  const sameBirth = (p: (typeof others)[number]) =>
    !said || (card.person.lunar ? p.calendarType === 'lunar' && (p.birthDateInput ?? p.birthDate) === said : p.birthDate === said);
  const byRelation = card.person.relation ? others.filter(p => p.relationship === card.person.relation && sameBirth(p)) : [];
  const match = (name ? others.find(p => p.nickname === name) : undefined) ?? (byRelation.length === 1 ? byRelation[0] : undefined);
  const open = (profileId: number | null | undefined, isPrimary?: boolean) => {
    trackAction('chat_card_fortune_open');
    selectFortuneProfile(isPrimary || profileId == null ? null : profileId);
    nav.navigate('Today');
  };
  const add = async () => {
    if (busy) return;
    if (!account) { goLogin({ kind: 'unlock', title: '오늘의 운세' }); return; }
    setBusy(true);
    trackAction('chat_card_fortune_add');
    try {
      const saved = await saveProfile({
        nickname: draft.name.trim(), calendarType: draft.calendar, birthDate: isoOfDraft(draft),
        isLeapMonth: draft.calendar === 'lunar' && draft.leap, birthTime: timeOfDraft(draft), birthPlaceId: null,
        gender: draft.gender!, mbti: null, relationship: (draft.relation ?? 'other') as ProfileRelationship,
      });
      toast(`${honorJ(saved.nickname, '을', '를')} 프로필에 추가했어요`);
      open(saved.profileId);
    } catch (e) {
      toast(e instanceof ApiError && e.code === 'INVALID_BIRTH_DATE' ? '생년월일을 확인해 주세요' : '프로필을 추가하지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      setBusy(false);
    }
  };
  const showForm = !match && (adding || !others.length || !!card.person.birthDate || !!name);
  return (
    <CardShell title={match ? `${honor(match.nickname)}의 오늘` : name ? `${honor(name)}의 오늘 운세` : '누구의 오늘을 볼까요?'}>
      {match ? (
        <PrimaryButton label={`${honor(match.nickname)} 오늘의 운세 보기`} onPress={() => open(match.profileId)} small />
      ) : showForm ? (
        <>
          <Text style={s.caption}>정보를 넣으면 프로필에 추가하고 바로 오늘의 운세를 열어요</Text>
          <PersonForm draft={draft} set={setDraft} relations={PROFILE_RELATIONS} submitLabel="추가하고 운세 보기" busy={busy} onSubmit={() => { void add(); }} />
        </>
      ) : null}
      {others.filter(p => p.profileId !== match?.profileId).length ? (
        <View style={[{ gap: 8 }, (match || showForm) && s.otherPeople]}>
          <Text style={s.caption}>{match || showForm ? '이미 등록한 사람 보기' : '등록한 사람'}</Text>
          <View style={s.chips}>
            {others.filter(p => p.profileId !== match?.profileId).map(p => (
              <PersonPill key={p.profileId} name={p.nickname} sub={RELATIONSHIP_LABEL[p.relationship ?? 'other']} onPress={() => open(p.profileId)} />
            ))}
            {!showForm ? <PersonPill name="+ 새로 추가" onPress={() => setAdding(true)} /> : null}
          </View>
        </View>
      ) : null}
      <Text style={s.caption}>하루 한 명은 무료, 그다음 사람은 30알이에요</Text>
    </CardShell>
  );
}

/** 등록한 사람 — 이름과 관계, 눌러서 바로 그 사람 오늘 운세 (폼보다 한 단계 낮은 보조 동작) */
function PersonPill({ name, sub, onPress }: { name: string; sub?: string; onPress(): void }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.97} style={s.pill} accessibilityRole="button" accessibilityLabel={sub ? `${name} ${sub} 오늘 운세 보기` : name}>
      <Text style={s.pillName} numberOfLines={1}>{name}</Text>
      {sub ? <Text style={s.pillSub}>{sub}</Text> : null}
    </PressableScale>
  );
}

/* ---------- 4. 내 사주 한눈에 ---------- */

// 원국표의 오행 색 (상세 사주 해석 · 분석 화면과 같은 값)
const EL_HEX: Partial<Record<Element, string>> = isDark ? {} : { wood: '#5FB8A8', earth: '#FCBD51', water: '#3D79D4' };
const elHex = (e: Element) => EL_HEX[e] ?? ELEMENT_INFO[e].hex;
const EL_ORDER: Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];

function ChartCard() {
  const nav = useNavigation<Nav>();
  const { user } = useApp();
  const natal = user?.natal;
  if (!natal) return null;
  const ch = natal.chart;
  const cols = [['시', ch.hour], ['일', ch.day], ['월', ch.month], ['년', ch.year]] as const;
  const cnt = natal.elementCounts;
  const total = EL_ORDER.reduce((n, e) => n + cnt[e], 0) || 1;
  const me = STEMS[ch.day.stem];
  return (
    <CardShell title={`${user!.nickname}님의 사주 원국`}>
      <View style={s.pillars}>
        {cols.map(([l, p]) => (
          <View key={l} style={[s.pillar, l === '일' && s.pillarMe]}>
            <Text style={[s.pillarLabel, l === '일' && { color: colors.purple }]}>{l}주{l === '일' ? ' · 나' : ''}</Text>
            {p ? (
              <>
                <Text style={[s.han, { color: elHex(STEMS[p.stem].element) }]}>{STEMS[p.stem].hanja}</Text>
                <Text style={s.hanKo}>{STEMS[p.stem].ko}{ELEMENT_INFO[STEMS[p.stem].element].ko}</Text>
                <Text style={[s.han, { color: elHex(BRANCHES[p.branch].element) }]}>{BRANCHES[p.branch].hanja}</Text>
                <Text style={s.hanKo}>{BRANCHES[p.branch].ko}{ELEMENT_INFO[BRANCHES[p.branch].element].ko}</Text>
              </>
            ) : <Text style={s.caption}>시간 모름</Text>}
          </View>
        ))}
      </View>
      <Text style={s.body}>나를 나타내는 글자(일간)는 <Text style={{ color: elHex(me.element), ...sansW('700') }}>{me.ko}{ELEMENT_INFO[me.element].ko}({me.hanja})</Text>예요.</Text>
      <View style={s.elBar}>
        {EL_ORDER.filter(e => cnt[e] > 0).map(e => <View key={e} style={{ flex: cnt[e] / total, backgroundColor: elHex(e) }} />)}
      </View>
      <View style={s.elLegend}>
        {EL_ORDER.map(e => (
          <View key={e} style={s.elItem}>
            <Text style={[s.elName, { color: elHex(e) }]}>{ELEMENT_INFO[e].ko}</Text>
            <Text style={[s.elCnt, cnt[e] === 0 && { color: colors.danger }]}>{cnt[e]}</Text>
          </View>
        ))}
      </View>
      <LinkRow title="내 오행 보기" desc="많은 기운 · 없는 기운이 내게 어떻게 드러나는지" free onPress={() => nav.navigate('Elements')} track="chart_elements" />
      <LinkRow title="상세 사주 해석" desc="본성 · 십성과 신살 · 연애 · 재물 · 직업 · 대운" cost={ITEMS.sajuDeep().cost} onPress={() => nav.navigate('SajuDeep')} track="chart_saju" />
    </CardShell>
  );
}

/* ---------- 5. 알 · 결제 안내 ---------- */

function HelpCard({ card }: { card: Extract<ChatCard, { kind: 'help' }> }) {
  const nav = useNavigation<Nav>();
  const { account } = useApp();
  const { points, expiringSoon, ownedCount, firstCharge, subscription } = usePremium();
  const subscribed = !!subscription && subscription.status !== 'expired';
  const has = (t: string) => card.topics.includes(t as never);
  return (
    <CardShell>
      {account && ['expiry', 'refund', 'charge', 'owned'].some(has) ? (
        <View style={s.helpTop}>
          <Text style={s.linkTitle}>지금 내 알</Text>
          <Amount value={points} size={15} style={s.helpPoints} />
        </View>
      ) : null}
      {has('expiry') ? (
        <View style={s.helpBlock}>
          <Text style={s.helpHead}>알 유효기간</Text>
          {account ? <Text style={s.body}>{expiringSoon > 0 ? `30일 안에 사라지는 알이 ${expiringSoon.toLocaleString('ko-KR')}알 있어요.` : '30일 안에 사라지는 알은 없어요.'}</Text> : null}
          <Text style={s.caption}>충전한 알 5년 · 받은 알 1년 · 받은 알부터 먼저 써요</Text>
        </View>
      ) : null}
      {has('refund') ? (
        <View style={s.helpBlock}>
          <Text style={s.helpHead}>환불</Text>
          <Text style={s.caption}>충전 후 7일 안 · 하나도 안 썼으면 1:1 문의로 요청</Text>
        </View>
      ) : null}
      {has('owned') ? (
        <LinkRow title="열어 둔 프리미엄 콘텐츠" desc={account ? `보유 ${ownedCount}개 · 한 번 열면 계속 볼 수 있어요` : '한 번 열면 계속 볼 수 있어요'} onPress={() => nav.navigate('OwnedContent' as never)} track="help_owned" />
      ) : null}
      {has('charge') || has('expiry') ? (
        <LinkRow title={has('charge') ? '알 충전하기' : '내 알 · 이용 내역'} desc={has('charge') && firstCharge ? '첫 충전 1+1 상품이 있어요' : '충전 · 사용 · 적립 내역'} onPress={() => nav.navigate('Wallet')} track="help_wallet" />
      ) : null}
      {has('subscription') ? (
        subscribed ? (
          <LinkRow title="정기 구독 관리" desc="다음 결제 · 혜택 사용 · 해지" onPress={() => router.push('/subscription')} track="help_subscription" />
        ) : (
          <LinkRow title={SUBSCRIPTION.name} desc={`월 ${SUBSCRIPTION.won.toLocaleString('ko-KR')}원 · ${SUBSCRIPTION.benefits.slice(0, 3).join(' · ')}`} onPress={() => router.push('/subscribe')} track="help_subscribe" />
        )
      ) : null}
      {has('profile') ? (
        <LinkRow title="프로필 추가하기" desc="가족 · 친구의 오늘 운세와 궁합을 바로" onPress={() => router.push('/profiles/new')} track="help_profile" />
      ) : null}
      {has('notification') || has('account') || has('profile') ? (
        <LinkRow
          title={has('notification') ? '알림 설정' : has('account') ? '계정 · 로그아웃 · 탈퇴' : '프로필 관리'}
          desc={has('notification') ? '마이 > 알림에서 시간을 골라요' : has('account') ? '마이 맨 아래에 있어요' : '마이 > 프로필에서 고쳐요'}
          onPress={() => nav.navigate('MyPage' as never)} track="help_my"
        />
      ) : null}
      <LinkRow title="1:1 문의하기" desc="여기 없는 건 직접 물어봐 주세요" onPress={() => nav.navigate('Inquiry')} track="help_inquiry" />
    </CardShell>
  );
}

/**
 * 그릴 카드 — 같은 사람의 궁합·운세 폼을 뒤에서 다시 띄웠으면(생일을 이어서 알려 준 경우) 앞의 것은 숨긴다.
 * 이름을 몰랐던 앞 카드는 뒤 카드가 같은 사람으로 본다.
 */
export function shownCardOf(turns: readonly { card?: ChatCard | null }[], i: number): ChatCard | null {
  const card = turns[i].card;
  if (!card || (card.kind !== 'compat' && card.kind !== 'fortune')) return card ?? null;
  const name = card.person.name;
  const later = turns.slice(i + 1).some(t => t.card?.kind === card.kind && (!name || t.card.person.name === name));
  return later ? null : card;
}

/** 답 아래 카드 — 종류에 맞는 카드를 그린다 (모르는 종류는 그리지 않는다) */
export function ChatCardView({ card, at }: { card: ChatCard; at: string }) {
  switch (card.kind) {
    case 'days': return <DaysCard card={card} />;
    case 'compat': return <CompatCard card={card} at={at} />;
    case 'fortune': return <FortuneCard card={card} />;
    case 'chart': return <ChartCard />;
    case 'help': return <HelpCard card={card} />;
    default: return null;
  }
}

const s = StyleSheet.create({
  card: { marginTop: 10, marginLeft: 42, padding: 14, gap: 12, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, shadowColor: '#000', shadowOpacity: isDark ? 0 : 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  title: { ...sansW('700'), fontSize: 15, lineHeight: 21, letterSpacing: -0.6, color: colors.ink },
  body: { ...sansW('400'), fontSize: 13.5, lineHeight: 21, letterSpacing: -0.5, color: colors.ink },
  caption: { ...sansW('400'), fontSize: 12, lineHeight: 17, letterSpacing: -0.4, color: colors.inkMute },
  fieldLabel: { ...sansW('700'), fontSize: 14, letterSpacing: -0.4, color: colors.ink },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.lavenderSoft },
  linkTitle: { ...sansW('700'), fontSize: 14, lineHeight: 19, letterSpacing: -0.5, color: colors.ink },
  price: { ...sansW('700'), fontSize: 13.5, letterSpacing: -0.3, color: colors.purple, fontVariant: ['tabular-nums'] },
  freeChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.accentSoft },
  freeChipText: { ...sansW('700'), fontSize: 12, letterSpacing: -0.3, color: colors.accent },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  // 입력 폼의 고르는 버튼
  choice: { height: 42, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  choiceTall: { height: 50, gap: 1 },
  choiceOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  choiceText: { ...sansW('500'), fontSize: 14, letterSpacing: -0.4, color: colors.inkSub },
  choiceTextOn: { color: colors.ink, ...sansW('700') },
  choiceSub: { ...sansW('400'), fontSize: 10.5, letterSpacing: -0.3, color: colors.inkMute, fontVariant: ['tabular-nums'] },
  choiceSubOn: { color: colors.inkSub },
  otherPeople: { paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  pillName: { ...sansW('600'), fontSize: 13, letterSpacing: -0.4, color: colors.ink, maxWidth: 120 },
  pillSub: { ...sansW('400'), fontSize: 12, letterSpacing: -0.3, color: colors.inkMute },
  input: { backgroundColor: colors.card, borderColor: colors.card, borderRadius: radius.md, height: 46 },
  fieldHead: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  fieldHint: { ...sansW('400'), fontSize: 12, color: colors.inkMute },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong },
  unknownRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  checkBox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  checkBoxOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  unknownText: { ...sansW('500'), fontSize: 13.5, letterSpacing: -0.4, color: colors.inkSub },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceQuarter: { flexBasis: '22%', flexGrow: 1 },
  choiceRow: { flexDirection: 'row', gap: 8 },
  // 날짜 달력
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', ...sansW('500'), fontSize: 11.5, color: colors.inkMute },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  cellMonth: { ...sansW('500'), fontSize: 9.5, lineHeight: 12, color: colors.inkMute },
  dayDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dayGood: { backgroundColor: colors.purple },
  dayBad: { borderWidth: 1.5, borderColor: colors.danger },
  dayNum: { ...sansW('500'), fontSize: 13, color: colors.ink, fontVariant: ['tabular-nums'] },
  dayList: { gap: 6, paddingTop: 2 },
  dayLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dayLineText: { ...sansW('600'), fontSize: 13.5, color: colors.ink, flex: 1 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendBad: { borderWidth: 1.5, borderColor: colors.danger },
  // 궁합 결과
  scoreRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  score: { ...sansW('800'), fontSize: 34, lineHeight: 38, color: colors.purple, fontVariant: ['tabular-nums'] },
  scoreUnit: { ...sansW('600'), fontSize: 15, lineHeight: 26, color: colors.inkSub },
  // 원국
  pillars: { flexDirection: 'row', gap: 6 },
  pillar: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, gap: 1 },
  pillarMe: { borderColor: colors.purple, backgroundColor: colors.purple + '10' },
  pillarLabel: { ...sansW('600'), fontSize: 11, color: colors.inkMute, marginBottom: 4 },
  han: { ...sansW('700'), fontSize: 24, lineHeight: 30 },
  hanKo: { ...sansW('500'), fontSize: 10.5, lineHeight: 13, color: colors.inkMute, marginBottom: 4 },
  elBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.line },
  elLegend: { flexDirection: 'row', justifyContent: 'space-between' },
  elItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  elName: { ...sansW('700'), fontSize: 13 },
  elCnt: { ...sansW('600'), fontSize: 13, color: colors.ink, fontVariant: ['tabular-nums'] },
  // 알 안내
  helpTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.lineStrong },
  helpPoints: { ...sansW('700'), fontSize: 16, color: colors.ink, fontVariant: ['tabular-nums'] },
  helpBlock: { gap: 4 },
  helpHead: { ...sansW('700'), fontSize: 13.5, color: colors.ink },
});
