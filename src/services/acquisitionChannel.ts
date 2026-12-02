import { useEffect } from 'react';
import { Platform } from 'react-native';
import { requestData } from '@/api/client';

/** public/campaign-visit.js 가 이 브라우저의 첫 유입경로를 남기는 키 */
const CHANNEL_KEY = 'woonpick:acquisition-channel';

function storedChannel(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(CHANNEL_KEY);
  } catch {
    return null;
  }
}

/** 웹 유입경로를 계정에 남긴다. 서버는 계정별로 처음 받은 값만 지킨다 */
export function useReportAcquisitionChannel(accountKey: string | undefined) {
  useEffect(() => {
    if (accountKey === undefined) return;
    const channel = storedChannel();
    if (!channel) return;
    const sentKey = `${CHANNEL_KEY}:sent:${accountKey}`;
    try {
      if (window.localStorage.getItem(sentKey)) return;
    } catch {
      // 저장소를 못 쓰면 열 때마다 보내도 서버가 첫 값만 남긴다.
    }
    requestData('/v1/auth/user/acquisition-channel', { channel }, 'PUT')
      .then(() => {
        try {
          window.localStorage.setItem(sentKey, '1');
        } catch {
          // 위와 같음
        }
      })
      .catch(() => {
        // 기록 실패는 앱 이용에 영향을 주지 않는다. 다음에 열 때 다시 보낸다.
      });
  }, [accountKey]);
}
