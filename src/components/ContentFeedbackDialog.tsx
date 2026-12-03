/**
 * 유료 풀이를 다 보고 나가면 뜨는 별점 창 (앱 맨 위에 하나만 둔다).
 * 별점만 골라도 보낼 수 있고, 한 줄은 선택. 띄울 때 띄웠다고 먼저 남기고, "다음에 할게요"로 넘어가면 넘어갔다고 남긴다.
 * 열람권마다 한 번만 묻고(서버가 기억), 한 번 물으면 하루 동안은 다른 콘텐츠를 봐도 묻지 않는다.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Mascot from './Mascot';
import PrimaryButton from './PrimaryButton';
import TextField from './TextField';
import { useApp } from '../context/AppContext';
import { usePremium } from '../context/PremiumContext';
import { FEEDBACK_COOLDOWN_MS, FeedbackRequest, onFeedbackRequest } from '../services/contentFeedback';
import { titleOfKey } from '../services/premium/catalog';
import { FEEDBACK_COMMENT_MAX, feedbackApi } from '../services/server/feedbackApi';
import { storage } from '../services/storage/storageService';
import { colors } from '../theme/colors';
import { txt } from '../theme/typography';
import { motion, useReducedMotion } from '../utils/motion';

/** 화면이 뒤로 넘어가는 동안은 기다렸다가 띄운다 */
const SHOW_DELAY_MS = 450;
const STAR_COLOR = '#FFC233';
const RATING_LABEL = ['', '별로예요', '아쉬워요', '보통이에요', '좋아요', '최고예요'];

export default function ContentFeedbackHost() {
  const { account } = useApp();
  const accountId = account?.id;
  const [request, setRequest] = useState<FeedbackRequest | null>(null);
  const busy = useRef(false);
  useEffect(() => onFeedbackRequest(async next => {
    if (!accountId || busy.current) return;
    busy.current = true;
    try {
      if (Date.now() - (await storage.getFeedbackPromptedAt()) < FEEDBACK_COOLDOWN_MS) return;
      if (await feedbackApi.asked(next.entitlementId)) return;
      await new Promise(resolve => setTimeout(resolve, SHOW_DELAY_MS));
      void storage.markFeedbackPrompted();
      feedbackApi.shown(next.entitlementId).catch(() => {});
      setRequest(next);
    } catch {
      // 묻지 못해도 그만이다
    } finally {
      busy.current = false;
    }
  }), [accountId]);
  if (!request) return null;
  return <ContentFeedbackDialog key={request.entitlementId} request={request} onClose={() => setRequest(null)} />;
}

/** 미리보기(/dev/feedback)에서 보내거나 넘어간 답. 그때는 서버를 부르지 않는다 */
export type FeedbackPreviewAnswer = { rating: number; comment: string } | 'skipped';

export function ContentFeedbackDialog({ request, onClose, preview }: {
  request: FeedbackRequest; onClose(): void; preview?(answer: FeedbackPreviewAnswer): void;
}) {
  const { toast } = usePremium();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [scale] = useState(() => new Animated.Value(0.97));
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.timing(scale, { toValue: 1, duration: motion.fast, easing: motion.easeOut, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, scale]);

  const skip = () => {
    if (sending) return;
    if (preview) preview('skipped');
    else feedbackApi.skip(request.entitlementId).catch(() => {});
    onClose();
  };
  const submit = async () => {
    if (!rating || sending) return;
    setSending(true);
    try {
      if (preview) preview({ rating, comment: comment.trim() });
      else await feedbackApi.submit(request.entitlementId, rating, comment);
      onClose();
      toast('소중한 의견 고마워요');
    } catch {
      setSending(false);
      toast('보내지 못했어요. 잠시 뒤 다시 보내 주세요');
    }
  };
  const verticalMargin = Math.max(insets.top, insets.bottom, 16);

  return (
    <Modal visible transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={skip} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[s.overlay, { paddingLeft: Math.max(insets.left, 16), paddingRight: Math.max(insets.right, 16) }]}>
          {/* 바깥을 눌러도 닫지 않는다 — 쓰던 한 줄이 날아가지 않게 */}
          <Pressable style={StyleSheet.absoluteFill} accessible={false} />
          <Animated.View style={[s.dialog, { maxHeight: height - verticalMargin * 2, transform: [{ scale: reducedMotion ? 1 : scale }] }]} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" bounces={false}>
              <Mascot name="mascot" size={64} />
              <Text style={[txt.h2, s.center, s.title]} accessibilityRole="header">
                {titleOfKey(request.contentKey)}{'\n'}어떠셨어요?
              </Text>
              <View style={s.stars} accessibilityRole="radiogroup" accessibilityLabel="별점">
                {[1, 2, 3, 4, 5].map(n => (
                  <Pressable key={n} onPress={() => setRating(n)} hitSlop={4} style={s.star}
                    accessibilityRole="radio" accessibilityState={{ checked: rating === n }} accessibilityLabel={`별 ${n}개, ${RATING_LABEL[n]}`}>
                    <Text style={[s.starText, { color: n <= rating ? STAR_COLOR : colors.lineStrong }]}>★</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[txt.caption, s.center, s.ratingLabel, rating ? s.ratingChosen : null]}>
                {rating ? RATING_LABEL[rating] : '별을 눌러 골라 주세요'}
              </Text>
              <Text style={[txt.small, s.label]}>
                한 줄 남기기 <Text style={s.optional}>(선택)</Text>
              </Text>
              <Text style={[txt.caption, s.hint]}>짧은 한 줄도 귀 기울여 듣고 더 좋은 풀이로 보답할게요</Text>
              <TextField
                value={comment}
                onChangeText={setComment}
                placeholder="자유롭게 적어주세요."
                multiline
                maxLength={FEEDBACK_COMMENT_MAX}
                containerStyle={s.field}
                style={s.input}
                accessibilityLabel="한 줄 의견 (선택)"
              />
            </ScrollView>
            <View style={s.actions}>
              <PrimaryButton label={sending ? '보내는 중' : '보내기'} onPress={submit} disabled={!rating || sending} />
              <PrimaryButton label="다음에 할게요" variant="text" onPress={skip} />
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(20,18,14,0.45)' },
  dialog: { width: '100%', maxWidth: 390, borderRadius: 18, backgroundColor: colors.card, overflow: 'hidden' },
  body: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 22 },
  center: { textAlign: 'center' },
  title: { marginTop: 8 },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 4, marginTop: 14 },
  star: { paddingHorizontal: 2 },
  starText: { fontSize: 38, lineHeight: 44 },
  ratingLabel: { marginTop: 4, minHeight: 18 },
  ratingChosen: { color: colors.ink, fontWeight: '600' },
  label: { alignSelf: 'stretch', marginTop: 16, color: colors.ink, fontWeight: '600' },
  optional: { color: colors.inkMute, fontWeight: '400' },
  hint: { alignSelf: 'stretch', marginTop: 2 },
  field: { alignSelf: 'stretch', marginTop: 8 },
  input: { height: 80, fontSize: 14 },
  actions: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 },
});
