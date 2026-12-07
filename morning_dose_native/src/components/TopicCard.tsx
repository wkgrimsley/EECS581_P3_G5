/*
One topic card: loads its data and shows it, with loading and error states.
Like StoryCard.tsx in the web app, but with simple React Native views.
*/
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { TOPIC_LOADERS } from '../topics'
import type { Preferences, TopicId } from '../types'
import { colors, radius } from '../theme'
import { useAsync } from '../useAsync'
import { TopicView } from './TopicViews'

export function TopicCard({ id, prefs, width }: { id: TopicId; prefs: Preferences; width: number }) {
  const topic = TOPIC_LOADERS[id]
  const [state, reload] = useAsync<unknown>(() => topic.load(prefs), topic.deps(prefs))

  return (
    <View style={{ width, paddingHorizontal: 16 }}>
      <View style={styles.card}>
        <Text style={styles.title}>{topic.label}</Text>
        <ScrollView contentContainerStyle={styles.body}>
          {state.status === 'loading' && <ActivityIndicator color={colors.textMuted} />}
          {state.status === 'error' && (
            <View style={{ gap: 6 }}>
              <Text style={styles.errorTitle}>{topic.label} didn’t load</Text>
              <Text style={styles.muted}>{state.error.message}</Text>
              <Pressable style={styles.button} onPress={reload}>
                <Text style={styles.buttonText}>Retry</Text>
              </Pressable>
            </View>
          )}
          {state.status === 'ready' && <TopicView id={id} data={state.data} reload={reload} />}
        </ScrollView>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.card, overflow: 'hidden' },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', paddingHorizontal: 24, paddingTop: 24 },
  body: { padding: 24, paddingTop: 20 },
  errorTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: colors.textMuted, fontSize: 13 },
  button: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.control,
    paddingVertical: 11,
    paddingHorizontal: 20,
  },
  buttonText: { color: colors.text, fontWeight: '500' },
})
