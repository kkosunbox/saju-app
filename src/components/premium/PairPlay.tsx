/**
 * 심층 궁합 · 그 사람의 속마음의 재미 요소.
 * 속마음: 열 때 남기는 지금 상황·고민 · 그 사람 머릿속 비율 · 호감 신호 체크리스트 (관계 단계 · 상상 일기는 crush-v15에만)
 * 심층 궁합: 케미 타입 · 두 사람의 오행 · 누가 더? · 이럴 때 두 사람은
 * 비율·신호·케미·오행·대결은 서버 계산값이고, 상황극만 AI 풀이다.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import Card from '../Card';
import Icon from '../Icon';
import PressableScale from '../PressableScale';
import { deviceKey } from '../../services/storage/storageService';
import type { UnlockInput } from '../../services/server/pointsApi';
import { CRUSH_CONCERNS, CRUSH_MEMO_MAX, CRUSH_SITUATIONS, CrushAsked, CrushReport, PairPlay } from '../../types/premium';
import { ELEMENT_INFO, Element } from '../../data/sajuData';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';

type MindSlice = NonNullable<CrushReport['mind']>[number];
type Stage = NonNullable<CrushReport['stage']>;
type Check = NonNullable<CrushReport['checks']>[number];

/* ---------- 그 사람 머릿속 ---------- */

const MIND_COLOR: Record<MindSlice['key'], string> = {
  flutter: colors.love,
  curious: colors.accent,
  comfort: colors.success,
  hesitate: isDark ? '#6B7080' : '#B9BEC8',
};
const DONUT = { size: 120, stroke: 18 };

/** 마음 비율 도넛 + 범례. 가장 큰 마음이 가운데 적힌다 */
export function MindChart({ mind, line }: { mind: MindSlice[]; line?: string }) {
  const r = (DONUT.size - DONUT.stroke) / 2;
  const c = 2 * Math.PI * r;
  // 조각마다 시작 위치 = 앞 조각들의 길이 합
  const arcs = mind.map((m, i) => ({
    ...m,
    len: (m.pct / 100) * c,
    start: mind.slice(0, i).reduce((sum, x) => sum + (x.pct / 100) * c, 0),
  }));
  const top = mind[0];
  return (
    <Card style={{ padding: 16 }}>
      <View style={s.mindRow} accessible accessibilityLabel={mind.map(m => `${m.label} ${m.pct}%`).join(', ')}>
        <View style={{ width: DONUT.size, height: DONUT.size }}>
          <Svg width={DONUT.size} height={DONUT.size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={DONUT.size / 2} cy={DONUT.size / 2} r={r} stroke={colors.lineStrong} strokeWidth={DONUT.stroke} fill="none" />
            {arcs.map(m => (
              <Circle key={m.key} cx={DONUT.size / 2} cy={DONUT.size / 2} r={r} stroke={MIND_COLOR[m.key]} strokeWidth={DONUT.stroke} fill="none"
                strokeDasharray={`${Math.max(0, m.len - 2)} ${c}`} strokeDashoffset={-m.start} />
            ))}
          </Svg>
          <View style={s.donutCenter}>
            <Text style={[s.donutPct, { color: MIND_COLOR[top.key] }]}>{top.pct}%</Text>
            <Text style={s.donutLabel}>{top.label}</Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          {mind.map(m => (
            <View key={m.key} style={s.legendRow}>
              <View style={[s.legendDot, { backgroundColor: MIND_COLOR[m.key] }]} />
              <Text style={s.legendLabel}>{m.label}</Text>
              <Text style={s.legendPct}>{m.pct}%</Text>
            </View>
          ))}
        </View>
      </View>
      {line ? <Text style={[s.body, { marginTop: 14 }]}>{line}</Text> : null}
    </Card>
  );
}

/* ---------- 관계 단계 ---------- */

export function StageBar({ stage }: { stage: Stage }) {
  return (
    <View style={s.stageWrap} accessible accessibilityLabel={`관계 단계 ${stage.steps[stage.step]}`}>
      <Text style={s.stageTitle}>지금 두 사람은 <Text style={{ color: colors.love }}>{stage.steps[stage.step]}</Text> 단계</Text>
      <View style={s.stageTrack}>
        {stage.steps.map((name, i) => {
          const passed = i <= stage.step, now = i === stage.step;
          return (
            <React.Fragment key={name}>
              {i ? <View style={[s.stageLine, { backgroundColor: passed ? colors.love : colors.lineStrong }]} /> : null}
              <View style={[s.stageDot, passed && { backgroundColor: colors.love, borderColor: colors.love }, now && s.stageNow]} />
            </React.Fragment>
          );
        })}
      </View>
      <View style={s.stageNames}>
        {stage.steps.map((name, i) => (
          <Text key={name} style={[s.stageName, i === stage.step && { ...sansW('700'), color: colors.love }]}>{name}</Text>
        ))}
      </View>
      <Text style={[s.body, { marginTop: 12 }]}>{stage.line}</Text>
    </View>
  );
}

/* ---------- 호감 신호 체크리스트 ---------- */

const CHECK_TIERS: [number, string][] = [
  [6, '신호가 이만큼이면 마음이 꽤 기울어 있을 가능성이 커요.'],
  [4, '꽤 분명한 관심이 보여요. 조금 더 다가가도 좋아요.'],
  [2, '호감의 싹이 보이기 시작했어요.'],
  [0, '실제로 본 신호를 눌러 보세요. 체감 온도가 바뀌어요.'],
];

/** 본 적 있는 신호를 누르면 체감 온도가 오른다. 누른 신호는 이 기기에 남는다 */
export function SignalChecklist({ storeKey, temp, checks }: { storeKey: string; temp: number; checks: Check[] }) {
  const key = deviceKey(`crush-checks:${storeKey}`);
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key).then(v => {
      if (!alive || !v) return;
      try {
        const saved = JSON.parse(v) as unknown;
        if (Array.isArray(saved)) setPicked(saved.filter((x): x is number => typeof x === 'number' && x >= 0 && x < checks.length));
      } catch { /* 깨진 기록은 무시 */ }
    }).catch(() => {});
    return () => { alive = false; };
  }, [key, checks.length]);
  const toggle = (i: number) => {
    const next = picked.includes(i) ? picked.filter(x => x !== i) : [...picked, i];
    setPicked(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
  };
  const felt = Math.min(99, temp + picked.reduce((sum, i) => sum + (checks[i]?.weight ?? 0), 0));
  const tier = CHECK_TIERS.find(([n]) => picked.length >= n)![1];
  return (
    <Card style={{ padding: 16 }}>
      <View style={s.feltRow}>
        <View style={{ flex: 1 }}>
          <Text style={s.feltLabel}>체크한 신호 {picked.length}/{checks.length}</Text>
          <Text style={[s.body, { marginTop: 4, color: colors.inkSub }]}>{tier}</Text>
        </View>
        <View style={s.feltBox}>
          <Text style={s.feltCap}>체감 온도</Text>
          <Text style={s.feltValue}>{felt}℃</Text>
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 14 }}>
        {checks.map((c, i) => {
          const on = picked.includes(i);
          return (
            <PressableScale key={c.text} onPress={() => toggle(i)} haptic scaleTo={0.98}
              accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[s.checkRow, on && s.checkRowOn]}>
              <View style={[s.box, on && s.boxOn]}>{on ? <Icon name="check" size={13} color={colors.white} strokeWidth={3} /> : null}</View>
              <Text style={[s.checkText, on && { color: colors.ink }]}>{c.text}</Text>
            </PressableScale>
          );
        })}
      </View>
    </Card>
  );
}

/* ---------- 상상 일기 ---------- */

/** 상상으로 써 본 그 사람의 일기 — 줄 노트 모양 */
export function DiaryCard({ name, diary }: { name: string; diary: string }) {
  const paras = diary.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  return (
    <View style={s.diary}>
      <View style={s.diaryMargin} />
      <Text style={s.diaryHead}>{name}님의 일기 <Text style={s.diaryHint}>· 상상으로 써 봤어요</Text></Text>
      {paras.map((p, i) => <Text key={i} style={[s.diaryText, i > 0 && { marginTop: 14 }]}>{p}</Text>)}
    </View>
  );
}

/* ---------- 케미 타입 ---------- */

export function ChemiCard({ chemi }: { chemi: PairPlay['chemi'] }) {
  return (
    <View style={s.chemi}>
      <Text style={s.chemiCap}>우리 케미 타입</Text>
      {chemi.elements ? (
        <View style={s.chemiDots}>
          {chemi.elements.map((e, i) => <View key={i} style={[s.chemiDot, { backgroundColor: ELEMENT_INFO[e].hex }]} />)}
        </View>
      ) : null}
      <Text style={s.chemiName}>{chemi.name}</Text>
      <Text style={[s.body, { marginTop: 8, textAlign: 'center', color: colors.inkSub }]}>{chemi.line}</Text>
    </View>
  );
}

/* ---------- 누가 더? ---------- */

const ME_COLOR = colors.accent;
const PARTNER_COLOR = colors.love;

export function VersusList({ versus, me, partner }: { versus: PairPlay['versus']; me: string; partner: string }) {
  return (
    <Card style={{ padding: 16, gap: 20 }}>
      <View style={s.vsLegend}>
        <View style={s.legendRow}><View style={[s.legendDot, { backgroundColor: ME_COLOR }]} /><Text style={s.legendLabel}>{me}</Text></View>
        <View style={s.legendRow}><View style={[s.legendDot, { backgroundColor: PARTNER_COLOR }]} /><Text style={s.legendLabel}>{partner}</Text></View>
      </View>
      {versus.map(v => {
        const who = v.winner === 'me' ? me : v.winner === 'partner' ? partner : null;
        return (
          <View key={v.key} accessible accessibilityLabel={`${v.question}: ${who ? `${who}님` : '막상막하'} ${me} ${v.me}%, ${partner} ${100 - v.me}%`}>
            <Text style={s.vsQ}>{v.question}?</Text>
            <View style={s.vsBar}>
              <View style={{ flex: v.me, backgroundColor: ME_COLOR, opacity: v.winner === 'partner' ? 0.35 : 1 }} />
              <View style={{ width: 2, backgroundColor: colors.surface }} />
              <View style={{ flex: 100 - v.me, backgroundColor: PARTNER_COLOR, opacity: v.winner === 'me' ? 0.35 : 1 }} />
            </View>
            <View style={s.vsNums}>
              <Text style={[s.vsNum, v.winner === 'me' && s.vsWin]}>{v.me}%</Text>
              <Text style={[s.vsNum, v.winner === 'partner' && s.vsWin]}>{100 - v.me}%</Text>
            </View>
            <Text style={[s.body, { marginTop: 2, color: colors.inkSub }]}>
              {who
                ? <><Text style={{ ...sansW('700'), color: v.winner === 'me' ? ME_COLOR : PARTNER_COLOR }}>{who}님</Text>{v.why ? ` · ${v.why}` : ' 쪽이 조금 더 앞서요'}</>
                : '막상막하! 그때그때 번갈아 맡기 쉬워요'}
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

/* ---------- 이럴 때 두 사람은 ---------- */

export function SceneCards({ scenes }: { scenes: { title: string; text: string }[] }) {
  return (
    <View style={{ gap: 12 }}>
      {scenes.map((x, i) => (
        <Card key={i} style={{ padding: 16 }}>
          <View style={s.sceneHead}>
            <Text style={s.sceneNo}>{String(i + 1).padStart(2, '0')}</Text>
            <Text style={s.sceneTitle}>{x.title}</Text>
          </View>
          <Text style={[s.body, { marginTop: 8 }]}>{x.text}</Text>
        </Card>
      ))}
    </View>
  );
}

/* ---------- 속마음: 지금 상황·고민 ---------- */

type SituationKey = keyof typeof CRUSH_SITUATIONS;
type ConcernKey = keyof typeof CRUSH_CONCERNS;
/** 상황마다 고를 만한 고민 (헤어진 뒤에 "마음을 전할지"처럼 어색한 건 빼 둔다) */
const CONCERNS_FOR: Record<SituationKey, ConcernKey[]> = {
  crush: ['heart', 'confess', 'closer', 'contact'],
  some: ['heart', 'contact', 'confess', 'closer'],
  dating: ['heart', 'contact', 'closer', 'fight'],
  apart: ['heart', 'again', 'contact', 'fight'],
};
const ALL_CONCERNS = Object.keys(CRUSH_CONCERNS) as ConcernKey[];

/** 속마음을 열기 전에 고르는 지금 상황 · 고민 · 한 줄 메모 (모두 선택). 고른 값은 onChange로 */
/** 속마음 질문에서 고른 값 → 열 때 서버로 보낼 값 (아무것도 안 고르면 없음) */
export const crushUnlockInput = (v: CrushAsked | null): UnlockInput | undefined =>
  v && (v.situation || v.concern || v.memo) ? { situation: v.situation ?? undefined, concern: v.concern ?? undefined, memo: v.memo ?? undefined } : undefined;

export function CrushAskForm({ onChange }: { onChange(v: CrushAsked): void }) {
  const [situation, setSituation] = useState<SituationKey | null>(null);
  const [concern, setConcern] = useState<ConcernKey | null>(null);
  const [memo, setMemo] = useState('');
  const concerns = situation ? CONCERNS_FOR[situation] : ALL_CONCERNS;
  const emit = (next: Partial<{ situation: SituationKey | null; concern: ConcernKey | null; memo: string }>) => {
    const v = { situation, concern, memo, ...next };
    onChange({ situation: v.situation, concern: v.concern, memo: v.memo.trim() || null });
  };
  const pickSituation = (k: SituationKey) => {
    const next = situation === k ? null : k;
    // 새 상황에 없는 고민은 풀어 준다
    const keep = concern && (next ? CONCERNS_FOR[next] : ALL_CONCERNS).includes(concern) ? concern : null;
    setSituation(next); setConcern(keep);
    emit({ situation: next, concern: keep });
  };
  const pickConcern = (k: ConcernKey) => {
    const next = concern === k ? null : k;
    setConcern(next);
    emit({ concern: next });
  };
  return (
    <View style={s.ask}>
      <Text style={s.askTitle}>지금 두 사람은 어떤 사이인가요?</Text>
      <Text style={s.askNote}>고르면 풀이가 지금 상황에 맞춰져요 · 선택</Text>
      <View style={s.askChips}>
        {(Object.keys(CRUSH_SITUATIONS) as SituationKey[]).map(k => (
          <AskChip key={k} label={CRUSH_SITUATIONS[k]} on={situation === k} onPress={() => pickSituation(k)} />
        ))}
      </View>
      <Text style={[s.askTitle, { marginTop: 14 }]}>요즘 어떤 고민이 있나요?</Text>
      <View style={s.askChips}>
        {concerns.map(k => <AskChip key={k} label={CRUSH_CONCERNS[k]} on={concern === k} onPress={() => pickConcern(k)} />)}
      </View>
      <TextInput
        value={memo}
        onChangeText={t => { setMemo(t); emit({ memo: t }); }}
        maxLength={CRUSH_MEMO_MAX}
        placeholder="한 줄로 더 남기기 (예: 요즘 답장이 하루씩 늦어요)"
        placeholderTextColor={colors.inkMute}
        style={s.askMemo}
        accessibilityLabel="지금 상황 한 줄 메모"
      />
    </View>
  );
}

function AskChip({ label, on, onPress }: { label: string; on: boolean; onPress(): void }) {
  return (
    <PressableScale onPress={onPress} haptic scaleTo={0.96} accessibilityState={{ selected: on }} style={[s.askChip, on && s.askChipOn]}>
      <Text style={[s.askChipText, on && { color: colors.white }]}>{label}</Text>
    </PressableScale>
  );
}

/** 열 때 남긴 상황·고민 — 리포트 위에 한 줄로 */
export function CrushAskedLine({ asked }: { asked: CrushAsked }) {
  const picks = [asked.situation && CRUSH_SITUATIONS[asked.situation], asked.concern && CRUSH_CONCERNS[asked.concern]].filter(Boolean);
  return (
    <View style={s.asked}>
      <Text style={s.askedLabel}>남겨 주신 이야기</Text>
      {picks.length ? <Text style={s.askedPicks}>{picks.join(' · ')}</Text> : null}
      {asked.memo ? <Text style={s.askedMemo}>“{asked.memo}”</Text> : null}
    </View>
  );
}

/* ---------- 심층 궁합: 두 사람의 오행 ---------- */

const ELEMENTS: Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];
type EnergyPerson = { name: string; counts: Record<Element, number>; yong: Element; gi: Element };

/** 다섯 기운을 두 사람 나란히 — 막대 길이 = 글자 수, 용신(필요한 기운)·기신(과하면 지치는 기운) 표시 */
export function EnergyBars({ people }: { people: EnergyPerson[] }) {
  const max = Math.max(1, ...people.flatMap(p => ELEMENTS.map(e => p.counts[e])));
  return (
    <Card style={{ padding: 16 }}>
      <View style={s.enRow}>
        <View style={s.enEl} />
        {people.map(p => <Text key={p.name} style={[s.enName, { flex: 1 }]} numberOfLines={1}>{p.name}</Text>)}
      </View>
      {ELEMENTS.map(e => (
        <View key={e} style={[s.enRow, { marginTop: 10 }]}>
          <Text style={s.enEl}>{ELEMENT_INFO[e].ko}({ELEMENT_INFO[e].hanja})</Text>
          {people.map(p => {
            const n = p.counts[e];
            const tag = p.yong === e ? '용신' : p.gi === e ? '기신' : null;
            return (
              <View key={p.name} style={s.enCell}>
                <View style={s.enTrack}>
                  {n ? <View style={[s.enBar, { width: `${(n / max) * 100}%`, backgroundColor: ELEMENT_INFO[e].hex }]} /> : null}
                </View>
                <Text style={s.enCount}>{n}</Text>
                <View style={s.enTagBox}>
                  {tag ? <Text style={[s.enTag, tag === '용신' ? s.enYong : s.enGi]}>{tag}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <Text style={[txt.caption, { marginTop: 14 }]}>용신 · 나에게 가장 필요한 기운   기신 · 많으면 지치기 쉬운 기운</Text>
    </Card>
  );
}

const s = StyleSheet.create({
  ask: { marginTop: 14, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surface },
  askTitle: { ...sansW('700'), fontSize: 14, lineHeight: 18, fontWeight: '700', letterSpacing: -0.56, color: colors.ink },
  askNote: { ...sansW('400'), marginTop: 2, fontSize: 12, lineHeight: 16, letterSpacing: -0.4, color: colors.inkMute },
  askChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  askChip: { minHeight: 34, paddingHorizontal: 12, borderRadius: 17, justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineStrong },
  askChipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  askChipText: { ...sansW('500'), fontSize: 13, lineHeight: 17, fontWeight: '500', letterSpacing: -0.52, color: colors.ink },
  askMemo: { ...sansW('400'), marginTop: 14, minHeight: 42, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineStrong, fontSize: 13, letterSpacing: -0.52, color: colors.ink },
  asked: { marginTop: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surface, gap: 4 },
  askedLabel: { ...sansW('700'), fontSize: 12, fontWeight: '700', color: colors.inkSub },
  askedPicks: { ...sansW('600'), fontSize: 14, lineHeight: 19, fontWeight: '600', letterSpacing: -0.56, color: colors.ink },
  askedMemo: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.52, color: colors.inkSub },
  enRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  enEl: { width: 44, ...sansW('600'), fontSize: 13, fontWeight: '600', letterSpacing: -0.52, color: colors.ink },
  enName: { ...sansW('700'), fontSize: 13, fontWeight: '700', letterSpacing: -0.52, color: colors.ink },
  enCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  enTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.lavender },
  enBar: { height: 8, borderRadius: 4 },
  enCount: { width: 12, ...sansW('600'), fontSize: 12, fontWeight: '600', textAlign: 'right', color: colors.ink, fontVariant: ['tabular-nums'] },
  enTagBox: { width: 30 },
  enTag: { ...sansW('700'), fontSize: 10, lineHeight: 16, fontWeight: '700', textAlign: 'center', borderRadius: 8, overflow: 'hidden' },
  enYong: { color: colors.white, backgroundColor: colors.accent },
  enGi: { color: colors.inkSub, backgroundColor: isDark ? colors.careBg : '#FFF2DB' },

  body: { ...sansW('400'), fontSize: 13, lineHeight: 19, letterSpacing: -0.65, color: colors.ink },
  mindRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  donutCenter: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  donutPct: { ...sansW('700'), fontSize: 22, lineHeight: 26, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  donutLabel: { ...sansW('500'), fontSize: 12, lineHeight: 16, color: colors.inkMute },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { ...sansW('500'), flex: 1, fontSize: 14, lineHeight: 18, letterSpacing: -0.5, color: colors.ink },
  legendPct: { ...sansW('700'), fontSize: 14, lineHeight: 18, color: colors.ink, fontVariant: ['tabular-nums'] },
  stageWrap: { marginTop: 12, padding: 16, borderRadius: radius.lg, backgroundColor: colors.card },
  stageTitle: { ...sansW('700'), fontSize: 15, lineHeight: 20, letterSpacing: -0.6, color: colors.ink },
  stageTrack: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingHorizontal: 20 },
  stageLine: { flex: 1, height: 3, borderRadius: 2 },
  stageDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  stageNow: { width: 20, height: 20, borderRadius: 10, borderWidth: 4, borderColor: colors.loveBg },
  stageNames: { flexDirection: 'row', marginTop: 8 },
  stageName: { ...sansW('500'), flex: 1, textAlign: 'center', fontSize: 12, lineHeight: 16, letterSpacing: -0.4, color: colors.inkMute },
  feltRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  feltLabel: { ...sansW('700'), fontSize: 14, lineHeight: 18, letterSpacing: -0.5, color: colors.ink },
  feltBox: { minWidth: 84, paddingVertical: 8, paddingHorizontal: 10, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.loveBg },
  feltCap: { ...sansW('500'), fontSize: 11, lineHeight: 14, color: colors.love },
  feltValue: { ...sansW('700'), fontSize: 20, lineHeight: 24, color: colors.love, fontVariant: ['tabular-nums'] },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  checkRowOn: { borderColor: colors.love, backgroundColor: colors.loveBg },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  boxOn: { borderColor: colors.love, backgroundColor: colors.love },
  checkText: { ...sansW('400'), flex: 1, fontSize: 14, lineHeight: 20, letterSpacing: -0.5, color: colors.inkSub },
  diary: {
    paddingVertical: 18, paddingRight: 18, paddingLeft: 34, borderRadius: radius.lg, overflow: 'hidden',
    backgroundColor: isDark ? '#2A2622' : '#FFFBF2', borderWidth: 1, borderColor: isDark ? '#3A342C' : '#F1E6CF',
  },
  diaryMargin: { position: 'absolute', left: 22, top: 0, bottom: 0, width: 1, backgroundColor: isDark ? '#5A3A3A' : '#F2B8B8' },
  diaryHead: { ...sansW('700'), fontSize: 14, lineHeight: 20, letterSpacing: -0.5, color: colors.ink, marginBottom: 10 },
  diaryHint: { ...sansW('400'), fontSize: 12, color: colors.inkMute },
  diaryText: { ...sansW('400'), fontSize: 14, lineHeight: 26, letterSpacing: -0.4, color: colors.ink },
  chemi: { marginTop: 12, paddingVertical: 20, paddingHorizontal: 18, borderRadius: radius.lg, alignItems: 'center', backgroundColor: isDark ? colors.surface : '#F3F8FF' },
  chemiCap: { ...txt.caption, color: colors.purpleSoft },
  chemiDots: { flexDirection: 'row', gap: 6, marginTop: 10 },
  chemiDot: { width: 14, height: 14, borderRadius: 7 },
  chemiName: { ...sansW('700'), marginTop: 8, fontSize: 20, lineHeight: 27, letterSpacing: -0.8, textAlign: 'center', color: colors.ink },
  vsLegend: { flexDirection: 'row', gap: 16 },
  vsQ: { ...sansW('700'), fontSize: 14, lineHeight: 18, letterSpacing: -0.56, color: colors.ink },
  vsBar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 8 },
  vsNums: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  vsNum: { ...sansW('500'), fontSize: 12, lineHeight: 16, color: colors.inkMute, fontVariant: ['tabular-nums'] },
  vsWin: { ...sansW('700'), color: colors.ink },
  sceneHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sceneNo: { ...sansW('700'), fontSize: 13, color: colors.purpleSoft, fontVariant: ['tabular-nums'] },
  sceneTitle: { ...sansW('700'), flex: 1, fontSize: 15, lineHeight: 20, letterSpacing: -0.6, color: colors.ink },
});
