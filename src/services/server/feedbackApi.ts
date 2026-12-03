/** 유료 콘텐츠를 다 본 뒤 남기는 별점 · 한 줄 (열람권마다 한 번). */
import { Platform } from 'react-native';
import { api, call } from '../../api/client';

/** 서버가 받는 한 줄 최대 길이 */
export const FEEDBACK_COMMENT_MAX = 300;

const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

export const feedbackApi = {
  /** 이 열람권에 이미 물어봤는지 (창을 띄웠거나 별점을 남겼거나 넘어갔거나) */
  asked: async (entitlementId: number) =>
    (await call<{ asked: boolean }>(api.GET('/v1/content-feedback', { params: { query: { entitlementId } } }))).asked,
  /** 창을 띄웠다고 남긴다 — 답 없이 앱을 닫아도 물어본 수에 들어가게 */
  shown: (entitlementId: number) =>
    call(api.POST('/v1/content-feedback', {
      body: { entitlementId, status: 'shown', platform },
    })),
  submit: (entitlementId: number, rating: number, comment: string) =>
    call(api.POST('/v1/content-feedback', {
      body: { entitlementId, status: 'submitted', rating, comment: comment.trim() || undefined, platform },
    })),
  skip: (entitlementId: number) =>
    call(api.POST('/v1/content-feedback', {
      body: { entitlementId, status: 'skipped', platform },
    })),
};
