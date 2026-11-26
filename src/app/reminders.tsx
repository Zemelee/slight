import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { theme, spacing, DAY_LABELS } from '@/lib/theme'
import { Card } from '@/components/ui/Card'
import { ReminderEditor } from '@/components/ReminderEditor'
import { useReminders } from '@/state/RemindersProvider'
import type { Reminder, Trigger } from '@/lib/types'

export default function RemindersScreen(): React.JSX.Element {
  const router = useRouter()
  const ctx = useReminders()
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Reminder | null>(null)

  const isLast = ctx.state.reminders.length === 1

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={8}>
          <Feather name="chevron-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={styles.title}>我的提醒</Text>
        <Pressable
          onPress={() => {
            setEditing(null)
            setEditorOpen(true)
          }}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Feather name="plus" size={22} color={theme.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {ctx.state.reminders.length === 0 ? (
          <Card>
            <Text style={styles.empty}>还没有提醒，点右上角添加一条。</Text>
          </Card>
        ) : (
          ctx.state.reminders.map((r) => (
            <Card key={r.id} style={styles.item}>
              <View style={styles.itemHead}>
                <Text style={styles.icon}>{r.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.meta}>{triggerText(r.trigger)} · {daysText(r.activeWindow.days)}</Text>
                  <Text style={styles.meta}>
                    {r.activeWindow.start}–{r.activeWindow.end} · 优先级{' '}
                    {r.priority === 1 ? '高' : r.priority === 3 ? '低' : '默认'}
                  </Text>
                </View>
                <Switch
                  value={r.enabled}
                  onValueChange={(v) => ctx.toggleEnabled(r.id, v)}
                  trackColor={{ false: theme.border, true: theme.primary }}
                  thumbColor="#fff"
                />
              </View>
              <Pressable
                onPress={() => {
                  setEditing(r)
                  setEditorOpen(true)
                }}
                accessibilityRole="button"
              >
                <Text style={styles.edit}>编辑</Text>
              </Pressable>
            </Card>
          ))
        )}
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <ReminderEditor
        visible={editorOpen}
        initial={editing}
        isLast={isLast}
        onClose={() => {
          setEditorOpen(false)
          setEditing(null)
        }}
        onSave={(r) => (editing ? ctx.updateReminder(r) : ctx.addReminder(r))}
        onDelete={(id) => ctx.removeReminder(id)}
      />
    </SafeAreaView>
  )
}

function triggerText(t: Trigger): string {
  if (t.type === 'interval') return t.minutes >= 60 ? `每 ${t.minutes / 60} 小时` : `每 ${t.minutes} 分钟`
  return `时段内随机 ${t.count} 次`
}

function daysText(days: number[]): string {
  if (days.length === 7) return '每天'
  const workdays = [1, 2, 3, 4, 5].every((d) => days.includes(d)) && days.length === 5
  if (workdays) return '工作日'
  const weekend = [0, 6].every((d) => days.includes(d)) && days.length === 2
  if (weekend) return '周末'
  return days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => `周${DAY_LABELS[d]}`)
    .join(' ')
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: theme.text },
  content: { padding: spacing.lg, gap: spacing.md },
  item: { paddingBottom: spacing.md },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { fontSize: 26 },
  name: { fontSize: 17, fontWeight: '700', color: theme.text },
  meta: { fontSize: 12, color: theme.textDim, marginTop: 2 },
  edit: { color: theme.primary, fontWeight: '700', fontSize: 13, marginTop: spacing.sm },
  empty: { color: theme.textFaint, fontSize: 14 },
})
