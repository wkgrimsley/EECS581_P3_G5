/*
Runs once at startup (imported first in App.tsx).
Tells the data layer where the backend is and how to save things on the phone.

Backend address:
  - Android emulator: http://10.0.2.2:5000 (the emulator's name for your computer)
  - iOS simulator:    http://localhost:5000
  - A real phone:     set EXPO_PUBLIC_API_BASE in morning_dose_native/.env.local,
                      e.g. EXPO_PUBLIC_API_BASE=http://192.168.1.20:5000
Placeholder data for everything: EXPO_PUBLIC_USE_MOCKS=true in .env.local
*/
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
import { configurePlatform } from './api/config'

const defaultApiBase = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000'

configurePlatform({
  apiBase: process.env.EXPO_PUBLIC_API_BASE || defaultApiBase,
  forceMocks: process.env.EXPO_PUBLIC_USE_MOCKS === 'true',
  offlineHint: '(Or set EXPO_PUBLIC_USE_MOCKS=true in morning_dose_native/.env.local to use placeholder data.)',
  storage: AsyncStorage,
})
