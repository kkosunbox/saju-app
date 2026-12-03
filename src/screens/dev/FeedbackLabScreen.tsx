/**
 * 유료 콘텐츠 별점 창 미리보기 (개발용, /dev/feedback).
 * 콘텐츠를 골라 실제 앱과 같은 창을 바로 띄운다. 서버는 부르지 않고, 보냈다면 무엇이 갔을지만 아래에 보여 준다.
 * 실제 앱에서는 풀이가 다 나온 화면을 20초 넘게 보고 나갈 때 뜬다 (services/contentFeedback.ts).
 * 라우트(src/app/dev/feedback.tsx)는 로컬 개발 서버(__DEV__)에서만 이 화면을 연다. 배포 번들에는 들어가지 않는다.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import PressableScale from '../../components/PressableScale';
import PrimaryButton from '../../components/PrimaryButton';
import { ContentFeedbackDialog, FeedbackPreviewAnswer } from '../../components/ContentFeedbackDialog';
import { FEEDBACK_COOLDOWN_MS, FEEDBACK_MIN_VIEW_MS } from '../../services/contentFeedback';
import { titleOfKey } from '../../services/premium/catalog';
import { storage } from '../../services/storage/storageService';
import { colors } from '../../theme/colors';
import { sansW } from '../../theme/typography';

const KEYS = ['saju', 'life', 'newyear:2027', 'monthly:2026-12', 'theme:love', 'theme:money', 'theme:career', 'lucky:move', 'spouse', 'compat:1', 'crush:1', 'pet:1', 'child:1'];

export default function FeedbackLabScreen() {
  const [key, setKey] = useState(KEYS[0]);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<string | null>(null);

  const onAnswer = (answer: FeedbackPreviewAnswer) =>
    setResult(answer === 'skipped'
      ? `${titleOfKey(key)} → 넘어감으로 기록돼요`
      : `${titleOfKey(key)} → 별 ${answer.rating}개${answer.comment ? ` · "${answer.comment}"` : ' (한 줄 없음)'}`);

  const resetCooldown = async () => {
    await storage.clearFeedbackPrompted();
    setCooldown('지웠어요. 이 기기에서 다음에 유료 풀이를 다 보고 나가면 다시 물어요 (이미 답한 콘텐츠는 빼고)');
  };

  return (
    <Screen title="별점 창 미리보기" back>
      <Text style={s.lead}>
        유료 풀이를 다 보고 나갈 때 뜨는 별점 창이에요. 서버는 부르지 않아요.{'\n'}
        실제로는 다 나온 풀이를 {FEEDBACK_MIN_VIEW_MS / 1000}초 넘게 보고 나가야 뜨고, 콘텐츠(구매 건)마다 한 번,
        한 번 물으면 {FEEDBACK_COOLDOWN_MS / 3_600_000}시간 동안은 다시 묻지 않아요.
      </Text>

      <Text style={[s.label, { marginTop: 24 }]}>콘텐츠</Text>
      <View style={s.chips}>
        {KEYS.map(k => (
          <PressableScale key={k} onPress={() => setKey(k)} style={[s.chip, k === key && s.chipOn]} scaleTo={0.95} accessibilityRole="radio" accessibilityState={{ selected: k === key }}>
            <Text style={[s.chipText, k === key && s.chipTextOn]}>{titleOfKey(k)}</Text>
          </PressableScale>
        ))}
      </View>
      <PrimaryButton label="별점 창 띄우기" onPress={() => { setResult(null); setOpen(true); }} style={{ marginTop: 16 }} />
      {result ? <Text style={s.result}>{result}</Text> : null}

      <Text style={[s.label, { marginTop: 28 }]}>하루 한 번 제한 지우기</Text>
      <Text style={s.hint}>실제 흐름을 다시 보려면 이 기기에 남은 마지막으로 물은 시각을 지워요.</Text>
      <PrimaryButton label="제한 지우기" variant="soft" onPress={resetCooldown} style={{ marginTop: 12 }} />
      {cooldown ? <Text style={s.result}>{cooldown}</Text> : null}

      {open ? (
        <ContentFeedbackDialog key={key} request={{ entitlementId: 0, contentKey: key }} onClose={() => setOpen(false)} preview={onAnswer} />
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  lead: { ...sansW('400'), fontSize: 14, lineHeight: 21, letterSpacing: -0.6, color: colors.inkSub, marginTop: 8 },
  label: { ...sansW('600'), fontSize: 15, lineHeight: 22, letterSpacing: -0.75, color: colors.ink },
  hint: { ...sansW('400'), fontSize: 13, lineHeight: 19, letterSpacing: -0.6, color: colors.inkMute, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  chip: { paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.navy },
  chipText: { ...sansW('500'), fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.white },
  result: { ...sansW('500'), fontSize: 13, lineHeight: 19, letterSpacing: -0.6, color: colors.accent, marginTop: 10 },
});
