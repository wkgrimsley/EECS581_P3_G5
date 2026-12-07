/*
Daily Activity card: yesterday's screen time and step count, plus the user's daily goals.

The numbers come from the phone itself (modules/daily-activity), not the backend:
  - screen time from Android's usage stats (needs "Usage access" in Settings)
  - steps from Health Connect (needs the step permission)
Goals are saved on the phone with AsyncStorage.
Android only. On iOS or in Expo Go the card says it needs the Android build.
*/
import { Platform } from 'react-native'
import { DailyActivity } from '../modules/daily-activity'
import { platform } from './api/config'
import type { DailyActivityData, DailyGoals, Reading } from './types'

const GOALS_KEY = 'morningDose.dailyGoals'

export const defaultGoals: DailyGoals = { screenTimeMin: 180, steps: 8000 }

export async function loadGoals(): Promise<DailyGoals> {
  try {
    const saved = JSON.parse((await platform.storage.getItem(GOALS_KEY)) ?? '{}') as Partial<DailyGoals>
    return { ...defaultGoals, ...saved }
  } catch {
    return defaultGoals
  }
}

export async function saveGoals(goals: DailyGoals): Promise<void> {
  try {
    await platform.storage.setItem(GOALS_KEY, JSON.stringify(goals))
  } catch {
    // if storage fails the goal only lasts until the app closes
  }
}

// midnight yesterday to midnight today, in the phone's time zone
export function yesterdayRange(now = new Date()) {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1)
  return { start: start.getTime(), end: end.getTime() }
}

const errorReading = (e: unknown): Reading<number> => ({
  status: 'error',
  message: e instanceof Error ? e.message : String(e),
})

async function loadScreenTime(start: number, end: number): Promise<Reading<number>> {
  if (!DailyActivity) return { status: 'unsupported' }
  try {
    if (!DailyActivity.hasUsageAccess()) return { status: 'no_permission' }
    return { status: 'ok', value: await DailyActivity.getScreenTimeMs(start, end) }
  } catch (e) {
    return errorReading(e)
  }
}

async function loadSteps(start: number, end: number): Promise<Reading<number>> {
  if (!DailyActivity) return { status: 'unsupported' }
  try {
    const hc = DailyActivity.healthConnectStatus()
    if (hc === 'unavailable') return { status: 'unsupported' }
    if (hc === 'needs_update') return { status: 'needs_install' }
    if (!(await DailyActivity.hasStepsPermission())) return { status: 'no_permission' }
    return { status: 'ok', value: await DailyActivity.getSteps(start, end) }
  } catch (e) {
    return errorReading(e)
  }
}

export async function loadDailyActivity(): Promise<DailyActivityData> {
  const goals = await loadGoals()
  if (Platform.OS !== 'android' || !DailyActivity) {
    return { goals, screenTimeMs: { status: 'unsupported' }, steps: { status: 'unsupported' } }
  }
  const { start, end } = yesterdayRange()
  const [screenTimeMs, steps] = await Promise.all([loadScreenTime(start, end), loadSteps(start, end)])
  return { goals, screenTimeMs, steps }
}

// "2h 05m", "45m"
export function formatDuration(ms: number) {
  const mins = Math.round(ms / 60_000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}
