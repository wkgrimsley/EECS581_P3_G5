/*
API settings for the mobile app. Ported from morning_dose/src/api/config.ts.
This is the file to change when a poller is ready to use
(keep it in sync with LIVE_DATA in the web app).

src/platform.ts calls configurePlatform() once at startup to say where the
backend is, whether to force placeholder data, and how to save things (AsyncStorage).

Author: Jamareon Davis
Creation Date: 2026-11-06
*/
import type { TopicId } from '../types'

// true = get this topic from the backend
// false = show the placeholder data from mockData.ts
// change a topic to true once its poller is added to POLLER_FILES in backend.py
export const LIVE_DATA: Record<TopicId, boolean> = {
  news: true, // backend/pollers/news_poller.py
  stocks: false,
  weather: false,
  sports: false,
  calendar: false,
  notes: false, // saved on the device for now, see src/notes.ts
  activity: false, // read from the phone itself, see src/activity.ts
  wordofday: false,
}

// Simple key/value storage (AsyncStorage on the phone, kept in memory until configured).
export interface KeyValueStore {
  getItem(key: string): string | null | Promise<string | null>
  setItem(key: string, value: string): void | Promise<void>
}

export interface PlatformSettings {
  // where the Flask backend (backend/backend.py) is running, e.g. http://192.168.1.20:5000
  apiBase: string
  // true = use placeholder data for every topic (no backend needed)
  forceMocks: boolean
  // added to the "can't reach the backend" error, tells the user how to turn on mock data
  offlineHint: string
  storage: KeyValueStore
}

const memoryStore = new Map<string, string>()

const settings: PlatformSettings = {
  apiBase: '',
  forceMocks: false,
  offlineHint: '',
  // until an app calls configurePlatform(), keep things in memory
  storage: {
    getItem: (key) => memoryStore.get(key) ?? null,
    setItem: (key, value) => void memoryStore.set(key, value),
  },
}

export function configurePlatform(patch: Partial<PlatformSettings>) {
  Object.assign(settings, patch)
}

export const platform: Readonly<PlatformSettings> = settings

export const isLive = (topic: TopicId) => LIVE_DATA[topic] && !settings.forceMocks
