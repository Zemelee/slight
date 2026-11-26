import React, { useMemo, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import dayjs from 'dayjs'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { theme, spacing, radius, MAX_SNOOZE, DAY_LABELS } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { ReminderEditor } from '@/components/ReminderEditor'
import { useReminders } from '@/state/RemindersProvider'
import { fullPlan, nextTask, dismissStreak } from '@/lib/engine'
import type { Reminder, Trigger } from '@/lib/types'

export default function TodayScreen(): React.JSX.Element {
  const router = useRouter()
  const ctx = useReminders()
  const { state } = ctx
  const { ready } = ctx

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Reminder | null>(null)
  const [, forceTick] = React.useState(0)

  const today = dayjs()
  const horizon = useMemo(
    () => (ready ? fullPlan(state, Date.now(), 48) : []),
    [state, ready],
  )
  const upcoming = useMemo(() => nextTask(horizon, Date.now()), [horizon])

  const answeredToday = useMemo(
    () =>
      state.logs.filter((l) => {
        const d = dayjs(l.at)
        return d.isSame(today, 'day') && l.result !== 'dismiss'
      }).length,
    [state.logs, today],
  )

  const recentLogs = useMemo(
    () =>
      [...state.logs]
        .filter((l) => dayjs(l.at).isSame(today, 'day'))
        .sort((a, b) => b.at - a.at)
        .slice(0, 6),
    [state.logs, today],
  )

  const adaptiveStreakIds = Object.keys(state.dismissStreaks).filter(
    (id) => dismissStreak(state, id) >= 3,
  )

  const minutesToNext = upcoming ? Math.max(0, Math.round((upcoming.at - Date.now()) / 60_000)) : null
  const remainingCount = Math.max(0, state.settings.dailyLimit - answeredToday)
  const remainingRatio =
    state.settings.dailyLimit > 0 ? remainingCount / state.settings.dailyLimit : 0

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* 顶部：日期 + 设置入口 */}
        <View style={styles.headerRow}>
          <Text style={styles.headerDate}>
            {today.format('M月D日')} · 周{DAY_LABELS[today.day()]}
          </Text>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            hitSlop={12}
          >
            <Feather name="settings" size={22} color={theme.textDim} />
          </Pressable>
        </View>

        {/* 下一个提醒：主信息 */}
        <View style={styles.heroRow}>
          <View style={styles.heroTopRow}>
            <Text style={upcoming ? styles.nextTime : styles.nextTimeMuted}>
              {upcoming
                ? minutesToNext !== null && minutesToNext <= 0
                  ? '马上就到'
                  : `约 ${minutesToNext} 分钟后`
                : '暂无排程'}
            </Text>
            <ProgressRing size={46} stroke={5} progress={remainingRatio}>
              <Text style={styles.ringNumSmall}>{remainingCount}</Text>
            </ProgressRing>
          </View>
          {upcoming ? (
            <>
              <Text style={styles.nextName}>
                {upcoming.reminder.icon} {upcoming.reminder.name}
              </Text>
              <Text style={styles.nextCopy} numberOfLines={2}>
                {upcoming.copy}
              </Text>
            </>
          ) : (
            <Text style={styles.nextNameMuted}>所有提醒都不在当前窗口</Text>
          )}
          <Text style={styles.hint}>
            今日还剩 {remainingCount} 次 · 上限 {state.settings.dailyLimit} 次
          </Text>
        </View>

        {/* 自适应条 */}
        {adaptiveStreakIds.length > 0 && <AdaptiveBar ids={adaptiveStreakIds} />}

        {/* 未来时间轴 */}
        <SectionTitle>接下来</SectionTitle>
        <Card>
          {horizon.slice(0, 6).map((p) => (
            <View key={`${p.reminder.id}-${p.at}`} style={styles.timelineRow}>
              <Text style={styles.timelineIcon}>{p.reminder.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.timelineName}>{p.reminder.name}</Text>
                <Text style={styles.timelineCopy} numberOfLines={1}>
                  {p.copy}
                </Text>
              </View>
              <Text style={styles.timelineTime}>
                {dayjs(p.at).format('HH:mm')}
              </Text>
            </View>
          ))}
          {horizon.length === 0 && (
            <Text style={styles.emptyHint}>没有更多安排，去设置里调大窗口或添加提醒吧。</Text>
          )}
        </Card>

        {/* 我的提醒 */}
        <View style={styles.rowBetween}>
          <SectionTitle>我的提醒</SectionTitle>
          <Pressable onPress={() => router.push('/reminders')} accessibilityRole="button">
            <Text style={styles.link}>查看全部</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => openNew()}>
          <Card style={styles.addCard}>
            <Feather name="plus" size={16} color={theme.primary} />
            <Text style={styles.addText}>新建提醒</Text>
          </Card>
        </Pressable>
        {state.reminders.slice(0, 3).map((r) => (
          <ReminderRow key={r.id} reminder={r} onPress={() => openEdit(r)} />
        ))}

        {/* 今日记录 */}
        <SectionTitle>今日记录</SectionTitle>
        {recentLogs.length === 0 ? (
          <Card>
            <Text style={styles.emptyHint}>还没有收到过提醒。</Text>
          </Card>
        ) : (
          <Card>
            {recentLogs.map((l) => (
              <View key={l.id} style={styles.timelineRow}>
                <Text style={styles.timelineIcon}>{l.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.timelineName}>{l.name}</Text>
                  <Text style={styles.timelineCopy} numberOfLines={1}>
                    {l.copy}
                  </Text>
                </View>
                <Chip
                  small
                  label={
                    l.result === 'ok'
                      ? '已完成'
                      : l.result === 'snooze'
                        ? `稍等 · 剩 ${Math.max(0, MAX_SNOOZE - (state.snoozeCounts[l.reminderId]?.count ?? 0))} 次`
                        : '跳过'
                  }
                  active={l.result === 'ok'}
                />
              </View>
            ))}
          </Card>
        )}

        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <ReminderEditor
        visible={editorOpen}
        initial={editing}
        isLast={state.reminders.length === 1}
        onClose={() => {
          setEditorOpen(false)
          setEditing(null)
          forceTick((x) => x + 1)
        }}
        onSave={(r) => {
          if (editing) ctx.updateReminder(r)
          else ctx.addReminder(r)
        }}
        onDelete={(id) => ctx.removeReminder(id)}
      />
    </SafeAreaView>
  )

  function openNew() {
    setEditing(null)
    setEditorOpen(true)
  }
  function openEdit(r: Reminder) {
    setEditing(r)
    setEditorOpen(true)
  }

  // 内联组件：把需要用到的外部回调串起来
  function AdaptiveBar({ ids }: { ids: string[] }) {
    return (
      <View style={styles.adaptBar}>
        <Text style={styles.adaptText}>
          最近好像不太需要 {ids.map((id) => state.reminders.find((r) => r.id === id)?.icon ?? '').join(' ')}？
        </Text>
        <View style={styles.adaptActions}>
          <GhostButton
            small
            label="把它调成每小时"
            tone="accent"
            onPress={() => ids.forEach((id) => ctx.applyFrequencyChange(id, 60))}
          />
          <GhostButton small label="保留原样" tone="neutral" onPress={() => undefined} />
        </View>
      </View>
    )
  }
}

function ReminderRow({ reminder, onPress,}: {
  reminder: Reminder
  onPress: () => void
}): React.JSX.Element {
  return (
    <Pressable onPress={onPress}>
      <Card style={styles.reminderCard}>
        <Text style={styles.reminderIcon}>{reminder.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.reminderName}>{reminder.name}</Text>
          <Text style={styles.reminderMeta} numberOfLines={1}>
            {triggerText(reminder.trigger.type)} · {reminder.activeWindow.start}–
            {reminder.activeWindow.end}
          </Text>
        </View>
        {!reminder.enabled && <Chip small label="静默" />}
      </Card>
    </Pressable>
  )
}

function triggerText(t: Trigger['type']): string {
  return t === 'interval' ? '间隔' : '随机时段'
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  headerDate: { fontSize: 13, fontWeight: '600', color: theme.textDim, letterSpacing: 0.3 },
  heroRow: { gap: spacing.sm },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  ringNumSmall: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  nextTime: { fontSize: 15, fontWeight: '700', color: theme.primary, fontVariant: ['tabular-nums'] },
  nextTimeMuted: { fontSize: 14, color: theme.textDim },
  nextName: { fontSize: 26, fontWeight: '700', color: theme.text, lineHeight: 34 },
  nextNameMuted: { fontSize: 16, color: theme.textDim },
  nextCopy: { fontSize: 15, color: theme.textDim, lineHeight: 22 },
  hint: { fontSize: 12, color: theme.textFaint },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { color: theme.primary, fontWeight: '700', fontSize: 13 },
  addCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center' },
  addText: { color: theme.primary, fontWeight: '700', fontSize: 15 },
  reminderCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reminderIcon: { fontSize: 22 },
  reminderName: { fontSize: 16, fontWeight: '600', color: theme.text },
  reminderMeta: { fontSize: 12, color: theme.textDim, marginTop: 2 },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  timelineIcon: { fontSize: 20 },
  timelineName: { fontSize: 15, fontWeight: '600', color: theme.text },
  timelineCopy: { fontSize: 12, color: theme.textDim, marginTop: 1 },
  timelineTime: { fontSize: 13, color: theme.primary, fontVariant: ['tabular-nums'], fontWeight: '600' },
  emptyHint: { fontSize: 13, color: theme.textFaint },
  adaptBar: {
    backgroundColor: theme.accentTrailed,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  adaptText: { fontSize: 14, color: theme.text, fontWeight: '600' },
  adaptActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
})
