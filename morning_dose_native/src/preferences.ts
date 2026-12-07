/*
User preferences, saved on the phone with AsyncStorage for now
(see platform.storage in src/api/config.ts).
Ported from morning_dose/src/hooks/usePreferences.ts, same storage keys and format.

Which topics are turned on is saved under Felix's ENABLED_MODULES_KEY from
src/modules.ts so it's only stored in one place.
Everything else (order, location, keywords, stocks, etc.) is saved under PREFERENCES_KEY.

When user accounts are done (Sprint 2 Story 4) we can change loadPreferences /
savePreferences to call the backend and nothing else in the app has to change.

Author: Jamareon Davis
Creation Date: 2026-11-06
*/
import { platform } from './api/config'
import { ENABLED_MODULES_KEY, parseEnabledModules } from './modules'
import type { Preferences, TopicId } from './types'

export const PREFERENCES_KEY = 'morningDose.preferences'
export const TOPIC_IDS: TopicId[] = ['notes', 'weather', 'activity', 'calendar', 'news', 'stocks', 'sports', 'wordofday']

export const defaultPreferences: Preferences = {
  topicOrder: ['notes', 'weather', 'activity', 'calendar', 'news', 'stocks', 'sports', 'wordofday'],
  enabled: { notes: true, weather: true, activity: true, calendar: true, news: true, stocks: true, sports: true, wordofday: true },
  location: 'Lawrence, KS',
  stocks: ['AAPL', 'MSFT', 'NVDA'],
  newsKeywords: ['technology'],
  newsSources: ['bbc-news'],
  leagues: [],
}

/**
 * Builds the user's preferences from what was saved (the raw strings from storage).
 */
export function restorePreferences(savedPrefs: string | null, savedEnabled: string | null): Preferences {
  let saved: Partial<Preferences> = {}
  try {
    saved = JSON.parse(savedPrefs ?? '{}')
  } catch {
    // if it can't be read just use the defaults
  }
  let enabledIds: string[] = TOPIC_IDS
  try {
    enabledIds = parseEnabledModules(savedEnabled)
  } catch {
    // saved list is broken, everything on
  }
  // topics we added after this user last saved (like Notes) start turned on
  // and go in their normal spot in the order
  const savedOrder = (saved.topicOrder ?? []).filter((id) => TOPIC_IDS.includes(id))
  const isNew = (id: TopicId) => saved.topicOrder !== undefined && !saved.topicOrder.includes(id)
  const enabled = Object.fromEntries(
    TOPIC_IDS.map((id) => [id, enabledIds.includes(id) || isNew(id)]),
  ) as Record<TopicId, boolean>
  const topicOrder = [...savedOrder]
  for (const id of defaultPreferences.topicOrder) {
    if (!topicOrder.includes(id)) topicOrder.splice(defaultPreferences.topicOrder.indexOf(id), 0, id)
  }
  return { ...defaultPreferences, ...saved, topicOrder, enabled }
}

/** The strings to write to storage. savedEnabled is what's in storage now, so modules without a card keep their setting. */
export function serializePreferences(prefs: Preferences, savedEnabled: string | null) {
  const { enabled, ...rest } = prefs
  let previous: string[] = []
  try {
    previous = parseEnabledModules(savedEnabled)
  } catch {
    // ignore a broken saved list
  }
  const others = previous.filter((id) => !TOPIC_IDS.includes(id as TopicId))
  return {
    [PREFERENCES_KEY]: JSON.stringify(rest),
    [ENABLED_MODULES_KEY]: JSON.stringify([...others, ...TOPIC_IDS.filter((id) => enabled[id])]),
  }
}

export async function loadPreferences(): Promise<Preferences> {
  const { storage } = platform
  try {
    const [p, e] = await Promise.all([storage.getItem(PREFERENCES_KEY), storage.getItem(ENABLED_MODULES_KEY)])
    return restorePreferences(p, e)
  } catch {
    return defaultPreferences
  }
}

export async function savePreferences(prefs: Preferences): Promise<void> {
  const { storage } = platform
  try {
    const entries = serializePreferences(prefs, await storage.getItem(ENABLED_MODULES_KEY))
    await Promise.all(Object.entries(entries).map(([k, v]) => storage.setItem(k, v)))
  } catch {
    // storage might not work (like in private browsing), so it only lasts until the app closes
  }
}
