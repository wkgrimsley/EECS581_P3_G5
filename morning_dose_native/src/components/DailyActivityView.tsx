/*
The Daily Activity card: yesterday's screen time and steps, each with a daily goal
the user can change with the − / + buttons. Data comes from src/activity.ts.

When a permission is missing the section shows a button to grant it. After the user
comes back from Settings (or the Health Connect popup) the card loads again.
*/
import { useEffect, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import { DailyActivity } from '../../modules/daily-activity'
import { formatDuration, saveGoals } from '../activity'
import { colors, radius } from '../theme'
import type { DailyActivityData, DailyGoals, Reading } from '../types'

const SCREEN_GOAL_STEP = 15 // minutes
const STEPS_GOAL_STEP = 500

export function DailyActivityView({ data, reload }: { data: DailyActivityData; reload: () => void }) {
  const [goals, setGoals] = useState<DailyGoals>(data.goals)

  // reload when the user comes back from Settings, in case they just allowed access
  const waitingOnPermission = data.screenTimeMs.status === 'no_permission' || data.steps.status === 'no_permission'
  useEffect(() => {
    if (!waitingOnPermission) return
    const sub = AppState.addEventListener('change', (state) => state === 'active' && reload())
    return () => sub.remove()
  }, [waitingOnPermission, reload])

  const changeGoal = (key: keyof DailyGoals, delta: number, min: number) => {
    const next = { ...goals, [key]: Math.max(min, goals[key] + delta) }
    setGoals(next)
    void saveGoals(next)
  }

  if (data.screenTimeMs.status === 'unsupported' && data.steps.status === 'unsupported') {
    return (
      <Text style={s.muted}>
        Screen time and steps only work in the Android build of the app (npm run android), not in Expo Go or
        on iOS.
      </Text>
    )
  }

  return (
    <View style={{ gap: 28 }}>
      <Text style={s.muted}>Yesterday</Text>

      <Section
        title="Screen time"
        reading={data.screenTimeMs}
        format={formatDuration}
        goal={goals.screenTimeMin * 60_000}
        goalLabel={formatDuration(goals.screenTimeMin * 60_000)}
        lowerIsBetter
        onGoalDown={() => changeGoal('screenTimeMin', -SCREEN_GOAL_STEP, SCREEN_GOAL_STEP)}
        onGoalUp={() => changeGoal('screenTimeMin', SCREEN_GOAL_STEP, SCREEN_GOAL_STEP)}
        permission={{
          text: 'Turn on Usage access for Morning Dose to see your screen time.',
          button: 'Open Usage access settings',
          onPress: () => DailyActivity?.openUsageAccessSettings(),
        }}
      />

      <Section
        title="Steps"
        reading={data.steps}
        format={(n) => Math.round(n).toLocaleString()}
        goal={goals.steps}
        goalLabel={`${goals.steps.toLocaleString()} steps`}
        onGoalDown={() => changeGoal('steps', -STEPS_GOAL_STEP, STEPS_GOAL_STEP)}
        onGoalUp={() => changeGoal('steps', STEPS_GOAL_STEP, STEPS_GOAL_STEP)}
        permission={{
          text: 'Allow Morning Dose to read your steps from Health Connect.',
          button: 'Allow step access',
          onPress: () => void DailyActivity?.requestStepsPermission().then((ok) => ok && reload()),
        }}
        install={{
          text: 'Steps come from Health Connect, which needs to be installed or updated.',
          button: 'Get Health Connect',
          onPress: () => DailyActivity?.openHealthConnectInstall(),
        }}
      />
    </View>
  )
}

interface Action {
  text: string
  button: string
  onPress: () => void
}

function Section(props: {
  title: string
  reading: Reading<number>
  format: (n: number) => string
  goal: number
  goalLabel: string
  lowerIsBetter?: boolean // screen time: under the goal is good. steps: over the goal is good.
  onGoalDown: () => void
  onGoalUp: () => void
  permission: Action
  install?: Action
}) {
  const { reading, lowerIsBetter } = props

  return (
    <View style={{ gap: 10 }}>
      <Text style={s.sectionTitle}>{props.title}</Text>

      {reading.status === 'ok' && <Progress {...props} value={reading.value} />}
      {reading.status === 'no_permission' && <Prompt action={props.permission} />}
      {reading.status === 'needs_install' && props.install && <Prompt action={props.install} />}
      {reading.status === 'unsupported' && <Text style={s.muted}>Not available on this phone.</Text>}
      {reading.status === 'error' && <Text style={s.muted}>Couldn’t read this: {reading.message}</Text>}

      <View style={s.goalRow}>
        <Text style={s.muted}>
          Daily goal: {lowerIsBetter ? 'under ' : ''}
          <Text style={s.text}>{props.goalLabel}</Text>
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <StepButton label="−" onPress={props.onGoalDown} />
          <StepButton label="+" onPress={props.onGoalUp} />
        </View>
      </View>
    </View>
  )
}

function Progress({ value, goal, format, lowerIsBetter }: {
  value: number
  goal: number
  format: (n: number) => string
  lowerIsBetter?: boolean
}) {
  const met = lowerIsBetter ? value <= goal : value >= goal
  const diff = format(Math.abs(goal - value))
  const message = lowerIsBetter
    ? met
      ? `${diff} under your goal`
      : `${diff} over your goal`
    : met
      ? `Goal reached, ${diff} extra`
      : `${diff} short of your goal`
  const pct = goal > 0 ? Math.min(1, value / goal) : 1
  const color = met ? colors.positive : colors.negative

  return (
    <View style={{ gap: 8 }}>
      <Text style={s.big}>{format(value)}</Text>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={{ color, fontSize: 15 }}>
        {met ? '✓ ' : ''}
        {message}
      </Text>
    </View>
  )
}

function Prompt({ action }: { action: Action }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.muted}>{action.text}</Text>
      <Pressable style={s.button} onPress={action.onPress}>
        <Text style={s.text}>{action.button}</Text>
      </Pressable>
    </View>
  )
}

function StepButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={s.stepButton} onPress={onPress} hitSlop={6}>
      <Text style={s.stepLabel}>{label}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.textMuted, fontSize: 13 },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: '600' },
  big: { color: colors.text, fontSize: 48, fontWeight: '200' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { color: colors.text, fontSize: 20 },
  button: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.control,
    paddingVertical: 11,
    paddingHorizontal: 20,
  },
})
