/*
Morning Dose — mobile app shell (React Native / Expo).
Baseline version of morning_dose/src/App.tsx: a header and one card per enabled
topic. Swipe left/right to move between cards.

Not ported yet: the swipe-away story deck animation, the ⋯ menu,
the Preferences screen, and editing notes.
*/
import './src/platform' // must be first: sets up the backend URL and storage
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { TopicCard } from './src/components/TopicCard'
import { loadPreferences } from './src/preferences'
import { colors } from './src/theme'
import type { Preferences } from './src/types'

export default function App() {
  const [prefs, setPrefs] = useState<Preferences | null>(null)
  const { width } = useWindowDimensions()

  useEffect(() => {
    void loadPreferences().then(setPrefs)
  }, [])

  const topics = prefs ? prefs.topicOrder.filter((id) => prefs.enabled[id]) : []
  const today = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <Text style={styles.title}>Today</Text>
          <Text style={styles.date}>{today}</Text>
        </View>
        {prefs && (
          <FlatList
            data={topics}
            keyExtractor={(id) => id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => <TopicCard id={item} prefs={prefs} width={width} />}
            contentContainerStyle={{ paddingBottom: 16 }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  title: { color: colors.text, fontSize: 34, fontWeight: '700' },
  date: { color: colors.textMuted, fontSize: 15, marginTop: 2 },
})
