import React, { useEffect, useId, useState } from 'react';
import { PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import type { FiveElementRow } from '../../services/server/contentApi';
import { haptic } from '../../utils/haptic';
import { BAD, type DiagramProps, GLOW, GOOD, Hub, isDim, LINE, ORB, OrbFace, sizeOf, Stars, STEP, useOrbMotion } from './elementArt';

const W = 300;
const H = 296;
const CX = W / 2;
const CY = 138;
/** 비스듬히 내려다본 궤도 */
const RX = 112;
const RY = 84;
/** 궤도를 감싼 둥근 틀 */
const R = 124;
const HUB = 41;
/** 앞뒤 차례 — 가운데 판은 100, 구슬은 앞이면 그 위 · 뒤면 그 아래 */
const MID = 100;

/** 궤도 위 자리 — 각 0이 맨 앞(아래), +가 오른쪽 */
const at = (a: number, k = 1) => ({ x: CX + RX * k * Math.sin(a), y: CY + RY * k * Math.cos(a) });
const xy = (a: number, k = 1) => { const p = at(a, k); return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`; };
const TICKS = Array.from({ length: 60 }, (_, i) => `M${xy((2 * Math.PI * i) / 60, 1.05)} L${xy((2 * Math.PI * i) / 60, i % 12 ? 1.08 : 1.13)}`).join(' ');
const GOOD_ARC = `M${xy(0)} A${RX} ${RY} 0 0 0 ${xy(STEP)}`;
const BAD_RAY = `M${xy(0)} L${xy(2 * STEP)}`;
/** 틀을 세로로 감싼 고리들의 처음 각 */
const MERIDIANS = [0, 1, 2, 3].map(i => (Math.PI * i) / 4);

/** 궤도 돌리기 — 옆으로 민 만큼 돌고, 누른 기운이나 놓은 자리에서 가장 가까운 기운을 맨 앞(각 0)으로 맞춘다. rot은 돌아간 각(라디안) */
function createDial(rot: SharedValue<number>, onPick: (index: number | null) => void) {
  let now = 0;
  let reduced = false;
  /** 직전에 민 거리와 맨 앞 자리 — 끄는 동안만 */
  let drag: { dx: number; slot: number } | null = null;
  let dragEnd = 0;
  const slotOf = () => Math.round(-now / STEP);
  /** 저절로 흐르던 궤도는 지금 보이는 자리에서 이어 돈다 */
  const catchUp = () => { now = rot.get(); };
  const pick = (index: number | null) => {
    onPick(index);
    if (index === null) return;
    // 같은 자리로 가는 여러 바퀴 중 지금에서 가까운 쪽으로
    const base = -index * STEP;
    now = base + Math.round((now - base) / (2 * Math.PI)) * 2 * Math.PI;
    rot.set(reduced ? now : withSpring(now, { damping: 15, stiffness: 110, mass: 0.9 }));
  };
  // 옆으로 끌 때만 잡는다 — 그냥 누르면 구슬이 눌리고, 위아래로 끌면 화면이 스크롤된다
  const sideways = (_: unknown, g: { dx: number; dy: number }) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy);
  const release = () => {
    drag = null;
    dragEnd = Date.now();
    pick(((slotOf() % 5) + 5) % 5);
    haptic.tap();
  };
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: sideways,
    onMoveShouldSetPanResponder: sideways,
    onPanResponderGrant: (_, g) => {
      catchUp();
      cancelAnimation(rot);
      drag = { dx: g.dx, slot: slotOf() };
    },
    onPanResponderMove: (_, g) => {
      if (!drag) return;
      now += (g.dx - drag.dx) / RX;
      drag.dx = g.dx;
      rot.set(now);
      if (slotOf() !== drag.slot) { drag.slot = slotOf(); haptic.tick(); }
    },
    onPanResponderRelease: release,
    onPanResponderTerminate: release,
    onPanResponderTerminationRequest: () => false,
  });
  return {
    handlers: pan.panHandlers,
    setReduced: (value: boolean) => { reduced = value; },
    /** 아무것도 고르지 않았을 때 — 천천히 저절로 돈다 */
    drift: () => {
      catchUp();
      if (!reduced) rot.set(withRepeat(withTiming(now + 2 * Math.PI, { duration: 60000, easing: Easing.linear }), -1, false));
    },
    press: (index: number | null) => {
      // 웹은 끌고 놓을 때도 클릭이 와서, 방금 돌린 손은 누른 것으로 치지 않는다
      if (drag || Date.now() - dragEnd < 300) return;
      haptic.tap();
      catchUp();
      pick(index);
    },
  };
}

/**
 * 나를 가운데 두고 다섯 기운이 혼천의처럼 도는 입체. 앞으로 온 구슬일수록 크다.
 * 옆으로 밀면 궤도가 돌고, 누르거나 멈춘 기운이 맨 앞에 선다.
 */
export default function ElementOrbit({ elements, me, sel, onPick, reduced }: DiagramProps) {
  const gid = useId().replace(/:/g, '');
  const rot = useSharedValue(0);
  const idle = useSharedValue(0);
  const [dial] = useState(() => createDial(rot, onPick));
  useEffect(() => { dial.setReduced(reduced); }, [dial, reduced]);
  useEffect(() => { if (sel === null) dial.drift(); }, [dial, sel, reduced]);
  useEffect(() => {
    if (reduced) return;
    idle.value = withRepeat(withTiming(1, { duration: 40000, easing: Easing.linear }), -1, false);
    return () => { cancelAnimation(idle); cancelAnimation(rot); };
  }, [idle, reduced, rot]);
  const glow = ORB[elements[sel ?? elements.findIndex(e => e.key === me.key)].key].base;
  return (
    <View collapsable={false} style={[s.stage, WEB_DRAG]} {...dial.handlers}>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`ball${gid}`} cx="38%" cy="30%" r="75%">
            <Stop offset="0" stopColor="#7C93F5" stopOpacity={0.26} />
            <Stop offset="0.6" stopColor="#4557B8" stopOpacity={0.1} />
            <Stop offset="1" stopColor="#8FA4FF" stopOpacity={0.2} />
          </RadialGradient>
          <RadialGradient id={`sun${gid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0.3" stopColor={glow} stopOpacity={0.55} />
            <Stop offset="1" stopColor={glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Stars />
        <Circle cx={CX} cy={CY} r={R} fill={`url(#ball${gid})`} stroke={LINE} strokeOpacity={0.45} strokeWidth={1} />
        <Circle cx={CX} cy={CY} r={R + 7} fill="none" stroke={LINE} strokeOpacity={0.18} strokeWidth={0.8} strokeDasharray="1.5 5" />
        <Ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="#0C1130" fillOpacity={0.25} stroke={LINE} strokeOpacity={0.6} strokeWidth={1.3} />
        <Ellipse cx={CX} cy={CY} rx={RX * 1.05} ry={RY * 1.05} fill="none" stroke={LINE} strokeOpacity={0.3} strokeWidth={0.8} />
        <Ellipse cx={CX} cy={CY} rx={RX * 0.62} ry={RY * 0.62} fill="none" stroke={LINE} strokeOpacity={0.2} strokeWidth={0.8} strokeDasharray="3 4" />
        <Path d={TICKS} stroke={LINE} strokeOpacity={0.5} strokeWidth={0.9} />
        <Circle cx={CX} cy={CY} r={HUB * 1.9} fill={`url(#sun${gid})`} />
      </Svg>
      {MERIDIANS.map(a => <Meridian key={a} from={a} rot={rot} idle={idle} />)}
      {sel === null ? null : <Links key={sel} sel={sel} rot={rot} />}
      <View pointerEvents="box-none" style={s.hub}>
        <Hub picked={sel === null ? null : elements[sel]} me={me} radius={HUB} onPress={() => dial.press(null)} />
      </View>
      {elements.map((e, i) => (
        <Planet key={e.key} e={e} index={i} rot={rot} reduced={reduced} selected={sel === i} dim={isDim(sel, i)} onPress={() => dial.press(sel === i ? null : i)} />
      ))}
    </View>
  );
}

/** 기울어진 축을 도는 고리 — 옆에서 본 원은 폭만 줄어든다 */
function Meridian({ from, rot, idle }: { from: number; rot: SharedValue<number>; idle: SharedValue<number> }) {
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: '-18deg' }, { scaleX: Math.cos(from + rot.value * 0.5 + idle.value * Math.PI) }] }));
  return <Animated.View pointerEvents="none" style={[s.meridian, turn]} />;
}

/** 맨 앞 기운에서 좋은 영향을 주는 기운(궤도 초록 실선)과 안 좋은 영향을 주는 기운(빨강 점선)으로 — 그 기운이 앞에 멈췄을 때만 보인다 */
function Links({ sel, rot }: { sel: number; rot: SharedValue<number> }) {
  const show = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, Math.cos(sel * STEP + rot.value) * 25 - 24)) }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, show]}>
      <Svg width={W} height={H}>
        <Path d={GOOD_ARC} fill="none" stroke={GOOD} strokeWidth={13} strokeOpacity={0.24} />
        <Path d={GOOD_ARC} fill="none" stroke={GOOD} strokeWidth={3.2} />
        <Path d={BAD_RAY} stroke={BAD} strokeWidth={9} strokeOpacity={0.2} />
        <Path d={BAD_RAY} stroke={BAD} strokeWidth={2.6} strokeLinecap="round" strokeDasharray="4 7" />
      </Svg>
    </Animated.View>
  );
}

function Planet({ e, index, rot, reduced, selected, dim, onPress }: {
  e: FiveElementRow; index: number; rot: SharedValue<number>; reduced: boolean; selected: boolean; dim: boolean; onPress(): void;
}) {
  const box = sizeOf(e.count) * GLOW;
  const { pop, float, focus, fade } = useOrbMotion(index, { reduced, selected, dim });
  const body = useAnimatedStyle(() => {
    const a = index * STEP + rot.value;
    const near = (1 + Math.cos(a)) / 2;
    return {
      zIndex: MID + Math.round(Math.cos(a) * 50),
      opacity: Math.min(1, pop.value) * fade.value * (0.7 + 0.3 * near),
      transform: [
        { translateX: RX * Math.sin(a) }, { translateY: RY * Math.cos(a) - 2 * float.value },
        { scale: (0.5 + 0.5 * pop.value) * (0.66 + 0.3 * near + 0.04 * focus.value) },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="box-none" style={[s.planet, { width: box, height: box, left: CX - box / 2, top: CY - box / 2 }, body]}>
      <OrbFace e={e} focus={focus} selected={selected} onPress={onPress} />
    </Animated.View>
  );
}

const WEB_DRAG = (Platform.OS === 'web' ? { cursor: 'grab', touchAction: 'pan-y', userSelect: 'none' } : {}) as ViewStyle;
const s = StyleSheet.create({
  stage: { width: W, height: H, alignSelf: 'center', zIndex: 0 },
  meridian: { position: 'absolute', left: CX - R, top: CY - R, width: R * 2, height: R * 2, borderRadius: R, borderWidth: 1, borderColor: 'rgba(175,192,255,0.3)' },
  hub: { position: 'absolute', left: CX - HUB, top: CY - HUB, zIndex: MID },
  planet: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
