/*
Weather data for the Weather story card.

TO GO LIVE:
  1. Register the poller in backend.py and pass the selected location as --city.
  2. Set weather: true in src/api/config.ts.
  3. If the poller's JSON differs from WeatherPollerResponse below, edit toWeather().

Request sent:  POST /api/poll  {"poller": "weather", "locations": ["Lawrence, KS"]}

Author: Jamareon Davis
Creation Date: 2026-11-06
*/
import type { Preferences, WeatherSnapshot } from '../types'
import { pollBackend } from './client'
import { isLive } from './config'
import { mockWeather } from './mockData'

// WeatherAPI's response pieces are kept separate by weather_poller.py.
interface WeatherPollerResponse {
  current?: {
    location?: { name?: string; region?: string }
    current?: { temp_f: number; condition: { text: string } }
  }
  daily_summary?: { maxtemp_f: number; mintemp_f: number }
  hourly?: { time: string; temp_f: number; condition: { text: string } }[]
}

function toWeather(raw: WeatherPollerResponse, requestedLocation: string): WeatherSnapshot {
  const current = raw.current?.current
  const daily = raw.daily_summary
  if (!current || !daily) throw new Error('Weather poller returned incomplete weather data')

  const location = raw.current?.location
  return {
    location: [location?.name, location?.region].filter(Boolean).join(', ') || requestedLocation,
    tempF: current.temp_f,
    condition: current.condition.text,
    highF: daily.maxtemp_f,
    lowF: daily.mintemp_f,
    hourly: (raw.hourly ?? []).map((hour) => ({
      time: hour.time.replace(' ', 'T'),
      tempF: hour.temp_f,
      condition: hour.condition.text,
    })),
  }
}

export async function fetchWeather(prefs: Preferences): Promise<WeatherSnapshot> {
  if (!isLive('weather')) return mockWeather(prefs.location)

  const raw = await pollBackend<WeatherPollerResponse>('weather', { locations: [prefs.location] })
  return toWeather(raw, prefs.location)
}
