/*
What each topic loads. src/topics/registry.ts pairs these with the screen
that shows the data (like morning_dose/src/topics/registry.ts does on the web).

Author: Jamareon Davis
Creation Date: 2026-11-06
*/
import { loadDailyActivity } from './activity'
import { fetchCalendar } from './api/calendar'
import { fetchNews } from './api/news'
import { fetchSports } from './api/sports'
import { fetchStocks } from './api/stocks'
import { fetchWeather } from './api/weather'
import { fetchWordOfDay } from './api/wordOfDay'
import { MODULES } from './modules'
import { loadNotes } from './notes'
import type { CalendarEvent, DailyActivityData, NewsItem, NotesData, Preferences, SportsGame, StockQuote, TopicId, WeatherSnapshot, WordOfDay } from './types'

// the data type each topic's view receives
export interface TopicData {
  notes: NotesData
  weather: WeatherSnapshot
  activity: DailyActivityData
  calendar: CalendarEvent[]
  news: NewsItem[]
  stocks: StockQuote[]
  sports: SportsGame[]
  wordofday: WordOfDay | null
}

export interface TopicLoader<T> {
  id: TopicId
  label: string
  description: string
  load: (prefs: Preferences) => Promise<T>
  // which preferences make this card load again when they change
  deps: (prefs: Preferences) => unknown[]
}

const info = (id: TopicId) => {
  const m = MODULES.find((x) => x.id === id)
  return { id, label: m?.name ?? id, description: m?.description ?? '' }
}

export const TOPIC_LOADERS: { [K in TopicId]: TopicLoader<TopicData[K]> } = {
  notes: { ...info('notes'), load: loadNotes, deps: () => [] },
  weather: { ...info('weather'), load: fetchWeather, deps: (p) => [p.location] },
  activity: { ...info('activity'), load: loadDailyActivity, deps: () => [] },
  calendar: { ...info('calendar'), load: fetchCalendar, deps: () => [] },
  news: { ...info('news'), load: fetchNews, deps: (p) => [p.newsKeywords.join(), p.newsSources.join()] },
  stocks: { ...info('stocks'), load: fetchStocks, deps: (p) => [p.stocks.join()] },
  sports: { ...info('sports'), load: fetchSports, deps: (p) => [p.leagues.join()] },
  wordofday: { ...info('wordofday'), load: fetchWordOfDay, deps: () => [] },
}
