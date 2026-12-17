import React, { useEffect, useId } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { ELEMENT_LEVEL_LABEL } from '../../content/fiveElements';
import { ELEMENT_INFO, type Element } from '../../data/sajuData';
import type { FiveElementRow } from '../../services/server/contentApi';
import { sansW } from '../../theme/typography';

/** 오행 그림의 색 · 크기 · 구슬 · 가운데 판 */
export interface DiagramProps {
  /** 상생 순서: 나무 → 불 → 흙 → 쇠 → 물 */
  elements: FiveElementRow[];
  me: { key: Element; name: string; image: string };
  /** 고른 기운의 자리 (없으면 null) */
  sel: number | null;
  onPick(index: number | null): void;
  reduced: boolean;
}

/** 빛 받는 쪽 · 본색 · 그늘 */
export const ORB: Record<Element, { hi: string; base: string; lo: string }> = {
  wood: { hi: '#A6F5D6', base: '#2FB488', lo: '#0B5540' },
  fire: { hi: '#FFC9AE', base: '#F4623F', lo: '#971E10' },
  earth: { hi: '#FFE9AE', base: '#EFA62B', lo: '#8A520A' },
  metal: { hi: '#FFFFFF', base: '#9FABC4', lo: '#4A5573' },
  water: { hi: '#BBD9FF', base: '#3F86F0', lo: '#12348C' },
};

/** 개수가 많을수록 큰 구슬 (0개는 빈 자리) */
const SIZE = [46, 52, 62, 73, 82, 88];
export const sizeOf = (count: number) => SIZE[Math.min(count, SIZE.length - 1)];
/** 구슬 둘레로 번지는 빛까지 담는 칸 (구슬 지름의 배수) */
export const GLOW = 1.9;
/** 기운 사이 각 */
export const STEP = (2 * Math.PI) / 5;
export const LINE = '#AFC0FF';
/** 다른 기운에 주는 영향 — 좋음 · 안 좋음 */
export const GOOD = '#5FE3A1';
export const BAD = '#FF8A85';
export const labelOf = (e: FiveElementRow) => `${e.name} ${e.count}개, ${ELEMENT_LEVEL_LABEL[e.level]}`;
/** 고른 기운과 그 기운이 영향을 주는 둘만 남기고 흐리게 */
export const isDim = (sel: number | null, i: number) => sel !== null && i !== sel && i !== (sel + 1) % 5 && i !== (sel + 2) % 5;

/** 상생 순서로 하나씩 켜지고(pop), 저마다 다른 박자로 떠 있고(float), 고르면 커지고(focus), 상관없으면 흐려진다(fade) */
export function useOrbMotion(index: number, { reduced, selected, dim }: { reduced: boolean; selected: boolean; dim: boolean }) {
  const pop = useSharedValue(reduced ? 1 : 0);
  const float = useSharedValue(0);
  const focus = useSharedValue(0);
  const fade = useSharedValue(1);
  useEffect(() => {
    if (reduced) { pop.value = 1; return; }
    pop.value = withDelay(120 + index * 130, withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.6)) }));
    float.value = withDelay(index * 260, withRepeat(withTiming(1, { duration: 1900 + index * 130, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => { cancelAnimation(pop); cancelAnimation(float); };
  }, [float, index, pop, reduced]);
  useEffect(() => {
    focus.value = reduced ? Number(selected) : withSpring(Number(selected), { damping: 13, stiffness: 150 });
    fade.value = withTiming(dim ? 0.38 : 1, { duration: reduced ? 0 : 260 });
  }, [dim, fade, focus, reduced, selected]);
  return { pop, float, focus, fade };
}

/** 구슬 하나 — 빛 번짐까지 담는 sizeOf(count) × GLOW 칸을 채운다. 없는 기운은 점선 빈 자리 */
export function OrbFace({ e, focus, selected, onPress }: { e: FiveElementRow; focus: SharedValue<number>; selected: boolean; onPress(): void }) {
  const gid = useId().replace(/:/g, '');
  const tone = ORB[e.key];
  const size = sizeOf(e.count);
  const box = size * GLOW;
  const c = box / 2;
  const r = size / 2;
  const reticle = useAnimatedStyle(() => ({ opacity: focus.value, transform: [{ scale: 1.25 - 0.25 * focus.value }, { rotate: `${(1 - focus.value) * 0.8}rad` }] }));
  return (
    <>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={box} height={box}>
          <Defs>
            <RadialGradient id={`g${gid}`} cx="50%" cy="50%" r="50%">
              <Stop offset={String(0.9 / GLOW)} stopColor={tone.base} stopOpacity={0.6} />
              <Stop offset={String(1.35 / GLOW)} stopColor={tone.base} stopOpacity={0.18} />
              <Stop offset="1" stopColor={tone.base} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`b${gid}`} cx="36%" cy="28%" r="78%">
              <Stop offset="0" stopColor={tone.hi} />
              <Stop offset="0.42" stopColor={tone.base} />
              <Stop offset="1" stopColor={tone.lo} />
            </RadialGradient>
            <RadialGradient id={`h${gid}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} />
              <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {e.count ? (
            <>
              <Circle cx={c} cy={c} r={c} fill={`url(#g${gid})`} />
              <Circle cx={c} cy={c} r={r} fill={`url(#b${gid})`} />
              <Circle cx={c} cy={c} r={r - 0.75} fill="none" stroke={tone.hi} strokeOpacity={0.45} strokeWidth={1.2} />
              <Ellipse cx={c - r * 0.22} cy={c - r * 0.6} rx={r * 0.5} ry={r * 0.27} fill={`url(#h${gid})`} />
            </>
          ) : (
            <>
              <Circle cx={c} cy={c} r={r} fill="#10173A" />
              <Circle cx={c} cy={c} r={r} fill={tone.base} fillOpacity={0.1} stroke={tone.base} strokeOpacity={0.9} strokeWidth={1.4} strokeDasharray="4 4" />
            </>
          )}
        </Svg>
      </View>
      {/* 고른 구슬의 조준선 */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, reticle]}>
        <Svg width={box} height={box}>
          <Circle cx={c} cy={c} r={r + 6} fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={1.2} strokeDasharray={`${((r + 6) * Math.PI) / 4} ${((r + 6) * Math.PI) / 4}`} strokeDashoffset={((r + 6) * Math.PI) / 8} />
        </Svg>
      </Animated.View>
      <Pressable onPress={onPress} hitSlop={6} style={[s.touch, { width: size, height: size, borderRadius: r }]} accessibilityRole="button" accessibilityState={{ selected }}
        accessibilityLabel={`${e.name} ${e.count}개, ${ELEMENT_LEVEL_LABEL[e.level]}`}>
        <Text style={[s.hanja, { fontSize: size * 0.44, lineHeight: size * 0.56 }, e.count ? s.lit : { color: tone.base, opacity: 0.75 }]}>{ELEMENT_INFO[e.key].hanja}</Text>
      </Pressable>
      <View pointerEvents="none" style={[s.pill, { top: c + r - 11 }, !e.count && s.pillEmpty]}>
        <Text style={[s.pillText, !e.count && s.pillTextEmpty]}>{e.name} <Text style={s.pillCount}>{e.count}</Text></Text>
      </View>
    </>
  );
}

/** 가운데 글자 판 — 평소엔 나, 고르면 그 기운. 누르면 처음으로 */
export function Hub({ picked, me, radius, onPress }: { picked: FiveElementRow | null; me: DiagramProps['me']; radius: number; onPress(): void }) {
  const gid = useId().replace(/:/g, '');
  const color = ORB[picked?.key ?? me.key].base;
  return (
    <Pressable onPress={onPress} disabled={!picked} style={[s.hub, { width: radius * 2, height: radius * 2 }]} accessibilityRole={picked ? 'button' : undefined}
      accessibilityLabel={picked ? `${labelOf(picked)}. 누르면 처음으로` : `나는 ${me.image}, ${me.name}`}>
      <Svg pointerEvents="none" width={radius * 2} height={radius * 2} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`hub${gid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.5} />
            <Stop offset="1" stopColor={color} stopOpacity={0.14} />
          </RadialGradient>
        </Defs>
        <Circle cx={radius} cy={radius} r={radius - 1} fill="#111838" />
        <Circle cx={radius} cy={radius} r={radius - 1} fill={`url(#hub${gid})`} stroke={color} strokeOpacity={0.75} strokeWidth={1.2} />
      </Svg>
      <Text style={s.hubLabel}>{picked ? picked.label : '나는'}</Text>
      <Text style={s.hubName}>{picked ? picked.name : me.image}</Text>
      <Text style={s.hubLabel}>{picked ? `${picked.count}개 · ${ELEMENT_LEVEL_LABEL[picked.level]}` : me.name}</Text>
    </Pressable>
  );
}

const SKY = [[10, 28, 1.1], [44, 10, 0.8], [246, 14, 1.2], [282, 48, 0.8], [6, 250, 0.9], [284, 262, 1.2], [30, 290, 1], [262, 294, 0.8]] as const;
export function Stars() {
  return <>{SKY.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={i % 2 ? 0.35 : 0.6} />)}</>;
}

export const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const s = StyleSheet.create({
  touch: { alignItems: 'center', justifyContent: 'center' },
  hanja: { ...sansW('700'), marginTop: -5, textAlign: 'center', ...TIGHT },
  lit: { color: '#FFFFFF', textShadowColor: 'rgba(8,12,40,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 },
  pill: { position: 'absolute', height: 21, paddingHorizontal: 8, borderRadius: 11, backgroundColor: '#FFFFFF', justifyContent: 'center' },
  pillEmpty: { backgroundColor: '#232C55', borderWidth: 1, borderColor: '#4A5688' },
  pillText: { ...sansW('600'), fontSize: 11.5, lineHeight: 15, letterSpacing: -0.4, color: '#2A3152', ...TIGHT },
  pillTextEmpty: { color: '#B9C3E0' },
  pillCount: { ...sansW('800'), fontSize: 13 },
  hub: { alignItems: 'center', justifyContent: 'center' },
  hubLabel: { ...sansW('500'), fontSize: 11, lineHeight: 14, letterSpacing: -0.4, color: '#C9D1EA', ...TIGHT },
  hubName: { ...sansW('700'), fontSize: 17, lineHeight: 24, letterSpacing: -0.9, color: '#FFFFFF', textAlign: 'center', ...TIGHT },
});
