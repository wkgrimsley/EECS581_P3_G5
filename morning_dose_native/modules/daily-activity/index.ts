/*
JavaScript side of the Daily Activity native module (Android only).
The Kotlin code is in android/src/main/java/expo/modules/dailyactivity/DailyActivityModule.kt.

DailyActivity is null on iOS and inside Expo Go, because the native code only exists
in a build made with `npm run android`.
*/
import { requireOptionalNativeModule } from 'expo'

export type HealthConnectStatus = 'available' | 'needs_update' | 'unavailable'

export interface DailyActivityNative {
  hasUsageAccess(): boolean
  openUsageAccessSettings(): void
  getScreenTimeMs(startMs: number, endMs: number): Promise<number>
  healthConnectStatus(): HealthConnectStatus
  openHealthConnectInstall(): void
  hasStepsPermission(): Promise<boolean>
  requestStepsPermission(): Promise<boolean>
  getSteps(startMs: number, endMs: number): Promise<number>
}

export const DailyActivity = requireOptionalNativeModule<DailyActivityNative>('DailyActivity')
