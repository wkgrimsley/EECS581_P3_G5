/*
What each card shows. Simple baseline versions of the pages in morning_dose/src/pages/.
Each view gets its topic's data, already converted by src/api/<topic>.ts.
*/
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { clockTime, timeAgo } from '../format'
import { DailyActivityView } from './DailyActivityView'
import { todayKey } from '../notes'
import type { TopicData } from '../topics'
import type { TopicId } from '../types'
import { colors } from '../theme'

const open = (url: string) => {
  if (url.startsWith('http')) void Linking.openURL(url)
}

function Empty({ text }: { text: string }) {
  return <Text style={s.muted}>{text}</Text>
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={s.row}>{children}</View>
}

function Weather({ data }: { data: TopicData['weather'] }) {
  return (
    <View>
      <Text style={s.muted}>{data.location}</Text>
      <Text style={s.bigTemp}>{Math.round(data.tempF)}°</Text>
      <Text style={s.text}>{data.condition}</Text>
      <Text style={s.muted}>
        High {Math.round(data.highF)}°, low {Math.round(data.lowF)}°
      </Text>
    </View>
  )
}

function News({ data }: { data: TopicData['news'] }) {
  if (data.length === 0) return <Empty text="No stories. Add a keyword or a source." />
  return (
    <View>
      {data.slice(0, 5).map((n) => (
        <Pressable key={n.id} onPress={() => open(n.url)}>
          <Row>
            <Text style={s.strong}>{n.title}</Text>
            <Text style={s.muted}>
              {n.source} · {timeAgo(n.publishedAt)}
            </Text>
          </Row>
        </Pressable>
      ))}
    </View>
  )
}

function Stocks({ data }: { data: TopicData['stocks'] }) {
  if (data.length === 0) return <Empty text="No stocks selected." />
  return (
    <View>
      {data.map((q) => (
        <Row key={q.symbol}>
          <View style={s.between}>
            <Text style={s.strong}>{q.symbol}</Text>
            <Text style={s.text}>{q.price.toFixed(2)}</Text>
          </View>
          <View style={s.between}>
            <Text style={s.muted}>{q.name}</Text>
            <Text style={{ color: q.change >= 0 ? colors.positive : colors.negative }}>
              {q.change >= 0 ? '+' : '−'}
              {Math.abs(q.changePct).toFixed(2)}%
            </Text>
          </View>
        </Row>
      ))}
    </View>
  )
}

function Sports({ data }: { data: TopicData['sports'] }) {
  if (data.length === 0) return <Empty text="No games today." />
  return (
    <View>
      {data.map((g) => (
        <Row key={g.id}>
          <Text style={s.muted}>
            {g.league} · {g.status === 'final' ? 'Final' : g.status === 'live' ? 'Live' : clockTime(g.startTime)}
          </Text>
          <Text style={s.text}>
            {g.away} {g.awayScore ?? ''}
          </Text>
          <Text style={s.text}>
            {g.home} {g.homeScore ?? ''}
          </Text>
        </Row>
      ))}
    </View>
  )
}

function Calendar({ data }: { data: TopicData['calendar'] }) {
  if (data.length === 0) return <Empty text="Nothing scheduled today." />
  return (
    <View>
      {data.map((e) => (
        <Row key={e.id}>
          <Text style={s.muted}>{e.allDay ? 'All day' : clockTime(e.start)}</Text>
          <Text style={s.text}>{e.title}</Text>
          {e.location && <Text style={s.muted}>{e.location}</Text>}
        </Row>
      ))}
    </View>
  )
}

// Read-only for now. Adding/checking off notes is a TODO (see NotesPage.tsx in the web app
// and the addNote/toggleReminder helpers in src/notes.ts).
function Notes({ data }: { data: TopicData['notes'] }) {
  const today = todayKey()
  if (data.reminders.length === 0 && data.notes.length === 0) return <Empty text="No notes or reminders yet." />
  return (
    <View>
      {data.reminders.map((r) => (
        <Row key={r.id}>
          <Text style={s.text}>
            {r.doneOn === today ? '✓ ' : '○ '}
            {r.text}
          </Text>
        </Row>
      ))}
      {data.notes.map((n) => (
        <Row key={n.id}>
          <Text style={s.text}>{n.text}</Text>
          <Text style={s.muted}>{timeAgo(n.createdAt)}</Text>
        </Row>
      ))}
    </View>
  )
}

function WordOfDay({ data }: { data: TopicData['wordofday'] }) {
  if (!data) return <Empty text="No word of the day yet." />
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.word}>{data.word}</Text>
      <Text style={s.muted}>{data.date}</Text>
      <Pressable onPress={() => open(data.url)}>
        <Text style={s.text}>Read the definition on Merriam-Webster →</Text>
      </Pressable>
    </View>
  )
}

// reload loads the card's data again (the Daily Activity card uses it after a permission is granted)
const VIEWS: { [K in TopicId]: (props: { data: TopicData[K]; reload: () => void }) => React.ReactElement } = {
  weather: Weather,
  activity: DailyActivityView,
  news: News,
  stocks: Stocks,
  sports: Sports,
  calendar: Calendar,
  notes: Notes,
  wordofday: WordOfDay,
}

export function TopicView({ id, data, reload }: { id: TopicId; data: unknown; reload: () => void }) {
  const View = VIEWS[id] as (props: { data: unknown; reload: () => void }) => React.ReactElement
  return <View data={data} reload={reload} />
}

const s = StyleSheet.create({
  text: { color: colors.text, fontSize: 17 },
  strong: { color: colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: colors.textMuted, fontSize: 13 },
  row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 2 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  bigTemp: { color: colors.text, fontSize: 96, fontWeight: '200', marginVertical: 8 },
  word: { color: colors.text, fontSize: 34, fontWeight: '700' },
})
