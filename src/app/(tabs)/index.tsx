import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import dayjs from 'dayjs'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Divider, Icon, IconButton, Surface } from 'react-native-paper'
import { theme, spacing, radius, MAX_SNOOZE, DAY_LABELS } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { ReminderEditor } from '@/components/ReminderEditor'
import { useReminders } from '@/state/RemindersProvider'
import { fullPlan, nextTask, dismissStreak, type Planned } from '@/lib/engine'
import type { Reminder, Trigger } from '@/lib/types'

export default function TodayScreen(): React.JSX.Element {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const ctx = useReminders()
  const { state, ready } = ctx

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Reminder | null>(null)
  const [nowTick, setNowTick] = useState(() => Date.now())

  // 倒计时/时间轴每 30 秒自刷新，避免停在页面上数字越来越旧
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const today = dayjs()
  const horizon = useMemo(
    () => (ready ? fullPlan(state, nowTick, 48) : []),
    [state, ready, nowTick],
  )
  const upcoming = useMemo(() => nextTask(horizon, nowTick), [horizon, nowTick])

  const timeline = useMemo(() => {
    const groups: { key: string; label: string; items: Planned[] }[] = []
    for (const p of horizon.slice(0, 8)) {
      const key = dayjs(p.at).format('YYYY-MM-DD')
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.items.push(p)
      else groups.push({ key, label: dayLabel(p.at), items: [p] })
    }
    return groups
  }, [horizon])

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

  const minutesToNext = upcoming
    ? Math.max(0, Math.round((upcoming.at - nowTick) / 60_000))
    : null
  const remainingCount = Math.max(0, state.settings.dailyLimit - answeredToday)
  const remainingRatio =
    state.settings.dailyLimit > 0 ? remainingCount / state.settings.dailyLimit : 0

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* 问候 */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>{greeting()}</Text>
            <Text style={styles.headerDate}>
              {today.format('M月D日')} · 周{DAY_LABELS[today.day()]}
            </Text>
          </View>
          <IconButton
            icon="cog-outline"
            size={22}
            iconColor={theme.textDim}
            onPress={() => router.push('/settings')}
            accessibilityLabel="打开设置"
          />
        </View>

        {/* 下一个提醒：主卡 */}
        <Surface elevation={0} style={styles.hero}>
          <View style={styles.heroHead}>
            <Text style={styles.heroKicker}>
              {upcoming
                ? minutesToNext !== null && minutesToNext <= 0
                  ? '马上就到'
                  : `约 ${minutesToNext} 分钟后的提醒`
                : '今天暂时没有安排'}
            </Text>
            <ProgressRing size={46} stroke={5} progress={remainingRatio}>
              <Text style={styles.ringNum}>{remainingCount}</Text>
            </ProgressRing>
          </View>

          {upcoming ? (
            <>
              <View style={styles.heroNameRow}>
                <Text style={styles.heroEmoji}>{upcoming.reminder.icon}</Text>
                <Text style={styles.heroName}>{upcoming.reminder.name}</Text>
              </View>
              <Text style={styles.heroCopy}>{upcoming.copy}</Text>
            </>
          ) : (
            <Text style={styles.heroEmpty}>
              所有提醒都不在当前窗口，去设置里调大生效时段吧。
            </Text>
          )}

          <View style={styles.heroFoot}>
            <Text style={styles.heroHint}>今日还剩 {remainingCount} 次</Text>
            <Text style={styles.heroHint}>上限 {state.settings.dailyLimit} 次</Text>
          </View>
        </Surface>

        {/* 自适应条 */}
        {adaptiveStreakIds.length > 0 && <AdaptiveBar ids={adaptiveStreakIds} />}

        {/* 接下来：按天分组 */}
        <SectionTitle>接下来</SectionTitle>
        <Card style={styles.timelineCard}>
          {timeline.map((group) => (
            <View key={group.key}>
              <Text style={styles.groupLabel}>{group.label}</Text>
              {group.items.map((p) => (
                <View key={`${p.reminder.id}-${p.at}`} style={styles.timelineRow}>
                  <View style={styles.timelineIconWrap}>
                    <Text style={styles.timelineIcon}>{p.reminder.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineName}>{p.reminder.name}</Text>
                    <Text style={styles.timelineCopy} numberOfLines={1}>
                      {p.copy}
                    </Text>
                  </View>
                  <Text style={styles.timelineTime}>{dayjs(p.at).format('HH:mm')}</Text>
                </View>
              ))}
            </View>
          ))}
          {timeline.length === 0 && (
            <Text style={styles.emptyHint}>没有更多安排，去设置里调大窗口或添加提醒吧。</Text>
          )}
        </Card>

        {/* 我的提醒 */}
        <View style={styles.rowBetween}>
          <SectionTitle>我的提醒</SectionTitle>
          <Button compact mode="text" onPress={() => router.push('/reminders')}>
            查看全部
          </Button>
        </View>
        <Card style={styles.listCard}>
          {state.reminders.slice(0, 3).map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 && <Divider />}
              <ReminderRow reminder={r} onPress={() => openEdit(r)} />
            </React.Fragment>
          ))}
          <Divider />
          <Button
            mode="text"
            icon="plus"
            onPress={openNew}
            style={styles.newButton}
            contentStyle={styles.newButtonContent}
            labelStyle={styles.newButtonLabel}
          >
            新建提醒
          </Button>
        </Card>

        {/* 今日记录 */}
        <SectionTitle>今日记录</SectionTitle>
        {recentLogs.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Icon source="leaf" size={18} color={theme.textFaint} />
            <Text style={styles.emptyHint}>还没有收到提醒，安静的一天。</Text>
          </Card>
        ) : (
          <Card style={styles.timelineCard}>
            {recentLogs.map((l) => (
              <View key={l.id} style={styles.timelineRow}>
                <View style={styles.timelineIconWrap}>
                  <Text style={styles.timelineIcon}>{l.icon}</Text>
                </View>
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
      </ScrollView>

      {editorOpen && (
        <ReminderEditor
          visible
          initial={editing}
          isLast={state.reminders.length === 1}
          onClose={() => {
            setEditorOpen(false)
            setEditing(null)
            setNowTick(Date.now())
          }}
          onSave={(r) => {
            if (editing) ctx.updateReminder(r)
            else ctx.addReminder(r)
          }}
          onDelete={(id) => ctx.removeReminder(id)}
        />
      )}
    </View>
  )

  function openNew() {
    setEditing(null)
    setEditorOpen(true)
  }
  function openEdit(r: Reminder) {
    setEditing(r)
    setEditorOpen(true)
  }

  function AdaptiveBar({ ids }: { ids: string[] }) {
    return (
      <View style={styles.adaptBar}>
        <View style={styles.adaptHead}>
          <Icon source="lightbulb-outline" size={16} color={theme.text} />
          <Text style={styles.adaptText}>
            最近好像不太需要{' '}
            {ids.map((id) => state.reminders.find((r) => r.id === id)?.icon ?? '').join(' ')}？
          </Text>
        </View>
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

function ReminderRow({
  reminder,
  onPress,
}: {
  reminder: Reminder
  onPress: () => void
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.reminderRow, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.reminderIconWrap}>
        <Text style={styles.reminderIcon}>{reminder.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.reminderNameRow}>
          <Text style={styles.reminderName}>{reminder.name}</Text>
          {!reminder.enabled && <Chip small label="静默" />}
        </View>
        <Text style={styles.reminderMeta} numberOfLines={1}>
          {triggerText(reminder.trigger.type)} · {reminder.activeWindow.start}–
          {reminder.activeWindow.end}
        </Text>
      </View>
      <Icon source="chevron-right" size={18} color={theme.textFaint} />
    </Pressable>
  )
}

function triggerText(t: Trigger['type']): string {
  return t === 'interval' ? '间隔' : '随机时段'
}

function greeting(date = dayjs()): string {
  const h = date.hour()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

function dayLabel(at: number): string {
  const diff = dayjs(at).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '明天'
  if (diff === 2) return '后天'
  return dayjs(at).format('M月D日')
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
  greeting: { fontSize: 24, fontWeight: '800', color: theme.text },
  headerDate: { marginTop: 2, fontSize: 12, color: theme.textDim, letterSpacing: 0.3 },
  hero: {
    backgroundColor: theme.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroKicker: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.primary,
    letterSpacing: 0.2,
  },
  ringNum: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  heroNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroEmoji: { fontSize: 26 },
  heroName: { fontSize: 24, fontWeight: '800', color: theme.text, lineHeight: 32 },
  heroCopy: { fontSize: 15, color: '#4A5F55', lineHeight: 22 },
  heroEmpty: { fontSize: 15, color: '#4A5F55', lineHeight: 22 },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CFE0D7',
    paddingTop: spacing.sm,
  },
  heroHint: { fontSize: 12, color: '#5C7369', fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timelineCard: { paddingVertical: spacing.sm },
  groupLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.textFaint,
    letterSpacing: 0.6,
    marginTop: spacing.sm,
    marginBottom: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  timelineIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineIcon: { fontSize: 17 },
  timelineName: { fontSize: 14, fontWeight: '600', color: theme.text },
  timelineCopy: { fontSize: 12, color: theme.textDim, marginTop: 1 },
  timelineTime: {
    fontSize: 13,
    color: theme.primary,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  emptyHint: { fontSize: 13, color: theme.textFaint, lineHeight: 19 },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  listCard: { padding: 0, overflow: 'hidden' },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  reminderIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderIcon: { fontSize: 18 },
  reminderNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  reminderName: { fontSize: 15, fontWeight: '700', color: theme.text },
  reminderMeta: { fontSize: 12, color: theme.textDim, marginTop: 2 },
  newButton: { margin: spacing.xs, borderRadius: radius.md },
  newButtonContent: { height: 42 },
  newButtonLabel: { fontSize: 14, fontWeight: '700' },
  adaptBar: {
    backgroundColor: theme.accentTrailed,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  adaptHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  adaptText: { flex: 1, fontSize: 14, color: theme.text, fontWeight: '600' },
  adaptActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
})