import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Card from '../Card';
import Icon from '../Icon';
import { SubHead } from './Kit';
import { SajuIcon, SajuIconName } from './SajuParts';
import PressableScale from '../PressableScale';
import { useScopedPremium } from '../../context/ContentScopeContext';
import { Item } from '../../services/premium/catalog';
import { colors } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';

/** 결제 전 · 내 사주로 계산한 제목 한 줄 (풀이 문장은 흐리게, 열면 보인다) */
export interface TeaserRow { icon: React.ReactNode; label: string; title: string }

const BLUR_TEXT = Platform.OS === 'web' ? ({ filter: 'blur(4px)', userSelect: 'none' } as object) : null;

/** 흐린 글이 문장처럼 보이게 깔 음절 (자주 쓰는 글자라 흐려도 글 같은 모양이 난다) */
const SYLLABLES = '가고는을를이에서도로와과요해있게한다지기리시니수것으면나아어내마사우주그대라정할보일상들만했던며인적성운';

/**
 * 가짜 문장을 같은 길이의 뜻 없는 음절로 바꾼다. 띄어쓰기와 문장 부호는 그대로 둬서 흐렸을 때 글처럼 보이고,
 * 개발자도구로 HTML을 봐도 읽히는 문장이 없다. 같은 입력이면 늘 같은 결과 (다시 그려도 깜빡이지 않게).
 */
export function scramble(text: string): string {
  let h = 7;
  return Array.from(text, c => {
    if (!/[가-힣A-Za-z0-9]/.test(c)) return c;
    h = (h * 31 + c.charCodeAt(0)) % 9973;
    return SYLLABLES[h % SYLLABLES.length];
  }).join('');
}

/**
 * 흐리게 깔 뜻 없는 글: 원문 없이 음절을 골라 이어 붙인다. 코드에도 화면에도 읽히는 문장이 없어서
 * 개발자도구로 봐도 아무 뜻이 없다. 낱말 2~4음절 · 문장 6~10낱말 · 4~5줄 길이.
 * 같은 seed 면 늘 같은 결과 (다시 그려도 깜빡이지 않게).
 */
export function filler(seed: number, length = 150): string {
  // mulberry32: 작은 수로 나눠도 고르게 나오는 난수
  let h = (seed + 1) * 0x9e3779b9;
  const next = (n: number) => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
  const out: string[] = [];
  let words = 0, size = 0;
  let stop = 6 + next(5);
  while (size < length) {
    let w = '';
    for (let k = 0, n = 2 + next(3); k < n; k++) w += SYLLABLES[next(SYLLABLES.length)];
    if (++words === stop) { w += '요.'; stop = words + 6 + next(5); }
    out.push(w); size += w.length + 1;
  }
  return out.join(' ').replace(/[^.]$/, c => c + '요.');
}
/** 흐린 글 길이 (글자 수, 띄어쓰기 포함) */
const FILLER_LEN = 150;

/** 흰 바탕 둥근 네모 + 상세사주 아이콘 (회색 카드 위) */
export function TeaserIcon({ name }: { name: SajuIconName }) {
  return <View style={s.iconBox}><SajuIcon name={name} /></View>;
}

/**
 * 결제 전 미리보기: 내 사주에서 계산한 제목들(풀이는 흐리게) + 리포트에 담긴 것(목차).
 * 아래에 LockGate plain 을 붙여 쓴다.
 */
export function PreviewTeaser({ title, caption, rows, toc, tocTitle = '리포트에 담긴 것', tocCaption, item }: {
  title: string; caption: string; rows: TeaserRow[];
  toc: [string, string][]; tocTitle?: string; tocCaption?: string;
  /** 있으면 "자세한 풀이를 확인해보세요"를 눌러 아래 결제 버튼과 같은 열람 시트를 연다 (손님은 가입) */
  item?: Item;
}) {
  const { openUnlock } = useScopedPremium();
  const shown = rows.filter(r => r.title);
  return (
    <>
      {shown.length ? (
        <>
          <SubHead title={title} caption={caption} />
          <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
            {shown.map((r, i) => (
              <View key={r.label} style={[s.row, i ? s.line : null]}>
                {r.icon}
                <View style={{ flex: 1 }}>
                  <Text style={txt.caption}>{r.label}</Text>
                  <Text style={[txt.h3, { marginTop: 2 }]}>{r.title}</Text>
                  {Platform.OS === 'web'
                    ? <Text style={[txt.small, { marginTop: 4 }, BLUR_TEXT]} aria-hidden>{filler(i, FILLER_LEN)}</Text>
                    : <GhostLines length={FILLER_LEN} />}
                  {item ? (
                    <PressableScale onPress={() => openUnlock(item)} style={s.lockNote} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={`${r.label} 자세한 풀이 확인하기`}>
                      <Icon name="lock" size={12} color={colors.purple} /><Text style={[txt.caption, s.lockLink]}>자세한 풀이를 확인해보세요 →</Text>
                    </PressableScale>
                  ) : <View style={s.lockNote}><Icon name="lock" size={12} color={colors.inkMute} /><Text style={txt.caption}>자세한 풀이를 확인해보세요</Text></View>}
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}
      <SubHead title={tocTitle} caption={tocCaption ?? `${toc.length}개 섹션 · ${item?.scope ?? '한 번 열면 계속 볼 수 있어요'}`} />
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {toc.map(([name, what], i) => (
          <View key={name} style={[s.tocRow, i ? s.line : null]}>
            <Text style={s.tocNum}>{String(i + 1).padStart(2, '0')}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.tocTitle}>{name}</Text>
              <Text style={[txt.caption, { marginTop: 2 }]}>{what}</Text>
            </View>
            <Icon name="lock" size={14} color={colors.inkMute} />
          </View>
        ))}
      </Card>
    </>
  );
}

/** 앱(웹 아닌 곳)에서 흐린 글 대신 까는 회색 줄: 흐린 글 길이만큼 (한 줄에 대략 28자) */
function GhostLines({ length }: { length: number }) {
  const n = Math.max(2, Math.ceil(length / 28));
  return (
    <View style={{ gap: 6, marginTop: 6 }}>
      {Array.from({ length: n }, (_, k) => <View key={k} style={[s.ghostLine, k === n - 1 ? { width: '70%' } : null]} />)}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 13 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  iconBox: { width: 31, height: 31, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  ghostLine: { height: 11, borderRadius: 6, backgroundColor: colors.line },
  lockNote: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, marginTop: 6, paddingVertical: 4 },
  lockLink: { color: colors.purple, fontWeight: '600' },
  tocRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  tocNum: { ...sansW('700'), fontSize: 13, color: colors.accent, width: 20 },
  tocTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
});
