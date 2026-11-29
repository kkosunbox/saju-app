import AsyncStorage from '@react-native-async-storage/async-storage';
import { uuid } from 'expo';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { API_URL } from '@/api/config';

const STORAGE_KEY = 'woonpick:access-visit:app';
const VISIT_MS = 30 * 60 * 1000;

interface Visit {
  id: string;
  startedAt: number;
  sent: boolean;
}

let visit: Visit | null = null;
let sending = false;

async function recordAccessVisit(device: 'ios' | 'android') {
  if (sending) return;
  sending = true;
  try {
    if (!visit) {
      try {
        visit = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY) ?? 'null');
      } catch {
        // Use in-memory deduplication if persistent storage is unavailable.
      }
    }

    const now = Date.now();
    if (!visit?.id || now - visit.startedAt >= VISIT_MS) {
      visit = { id: uuid.v4(), startedAt: now, sent: false };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(visit)).catch(() => {});
    }
    if (visit.sent) return;

    const response = await fetch(`${API_URL}/v1/access-visits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: visit.id, device, client: 'app' }),
    });
    if (response.ok) {
      visit.sent = true;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(visit)).catch(() => {});
    }
  } catch {
    // A failed request can be retried the next time the app is opened.
  } finally {
    sending = false;
  }
}

export function useRecordNativeAccessVisit() {
  useEffect(() => {
    const device = Platform.OS;
    if (device !== 'ios' && device !== 'android') return;

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void recordAccessVisit(device);
    });
    if (AppState.currentState === 'active') void recordAccessVisit(device);
    return () => subscription.remove();
  }, []);
}
