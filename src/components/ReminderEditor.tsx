import React, { useMemo, useState } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { theme, radius, spacing, DAY_LABELS } from '@/lib/theme'
import type { Priority, Reminder, Trigger } from '@/lib/types'
import { EMOJI_PRESETS } from '@/lib/defaults'
import { Chip } from './ui/Chip'
import { TimePickerField } from './ui/TimePickerField'
import { GhostButton } from './ui/Card'

const INTERVAL_OPTIONS = [15, 30, 45, 60, 90, 120]
const WEEKDAY_SHORTCUTS: { label: string; days: number[] }[] = [
  { label: '每天', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: '工作日', days: [1, 2, 3, 4, 5] },
  { label: '周末', days: [0, 6] },
]

function blankCopy(i: number): { id: string; text: string } {
  return { id: `c${Date.now()}-${i}`, text: '' }
}

export function ReminderEditor({
  visible,
  initial,
  onClose,
  onSave,
  onDelete,
  isLast,
}: {
  visible: boolean
  /** null = 新建 */
  initial: Reminder | null
  onClose: () => void
  onSave: (r: Reminder) => void
  onDelete?: (id: string) => void
  isLast: boolean;
}): React.JSX.Element {
  const [editingId] = useState(() =>
    initial?.id ?? `r-${Math.random().toString(36).slice(2, 10)}`,
  )
  const [icon, setIcon] = useState(initial?.icon ?? EMOJI_PRESETS[0])
  const [name, setName] = useState(initial?.name ?? '')
  const [copies, setCopies] = useState<{ id: string; text: string }[]>(
    initial ? initial.copies.map((t, i) => ({ id: `c-editing-${i}`, text: t })) : [{ id: 'c-new-0', text: '' }],
  )
  const [triggerKind, setTriggerKind] = useState<Trigger['type']>(initial?.trigger.type ?? 'interval')
  const [minutes, setMinutes] = useState(
    initial?.trigger.type === 'interval' ? initial.trigger.minutes : 45,
  )
  const [timesCount, setTimesCount] = useState(
    initial?.trigger.type === 'times' ? initial.trigger.count : 4,
  )
  const [days, setDays] = useState<number[]>(
    initial?.activeWindow.days ?? [0, 1, 2, 3, 4, 5, 6],
  )
  const [start, setStart] = useState(initial?.activeWindow.start ?? '09:00')
  const [end, setEnd] = useState(initial?.activeWindow.end ?? '21:00')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 2)

  const emojiSubset = useMemo(() => EMOJI_PRESETS, [])

  function toggleDay(d: number) {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()))
  }

  function addCopy() {
    if (copies.length >= 5) return
    setCopies((prev) => [...prev, blankCopy(prev.length)])
  }
  function removeCopy(id: string) {
    if (copies.length <= 3) return
    setCopies((prev) => prev.filter((c) => c.id !== id))
  }
  function updateCopy(id: string, text: string) {
    setCopies((prev) => prev.map((c) => (c.id === id ? { ...c, text } : c)))
  }

  const trimmed = copies.map((c) => c.text.trim()).filter(Boolean)
  const canSave = name.trim().length > 0 && trimmed.length >= 1

  function save() {
    if (!canSave) return
    const trigger: Trigger =
      triggerKind === 'interval' ? { type: 'interval', minutes } : { type: 'times', count: timesCount }
    onSave({
      id: editingId,
      icon,
      name: name.trim(),
      copies: trimmed,
      trigger,
      activeWindow: { days, start, end },
      priority,
      enabled: initial?.enabled ?? true,
    })
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={onClose} accessibilityRole="button">
            <Text style={styles.cancel}>取消</Text>
          </Pressable>
          <Text style={styles.title}>{initial ? '编辑提醒' : '新建提醒'}</Text>
          <GhostButton small label="保存" tone="primary" onPress={save} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* 图标 + 名称 */}
          <View style={styles.rowBetween}>
            <Text style={styles.label}>图标</Text>
            <View style={styles.iconGrid}>
              {emojiSubset.slice(0, 8).map((e) => (
                <Pressable
                  key={e}
                  accessibilityRole="button"
                  onPress={() => setIcon(e)}
                  style={[styles.iconCell, icon === e && styles.iconCellActive]}
                >
                  <Text style={styles.iconEmoji}>{e}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Text style={styles.label}>名称</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="例如：喝口水"
            placeholderTextColor={theme.textFaint}
            style={styles.input}
            maxLength={20}
          />

          {/* 文案 */}
          <View style={styles.rowBetween}>
            <Text style={styles.label}>文案（至少 1 条，最多 5 条）</Text>
            <Pressable onPress={addCopy} disabled={copies.length >= 5} accessibilityRole="button">
              <Text style={[styles.addBtn, copies.length >= 5 && { opacity: 0.4 }]}>+ 添加</Text>
            </Pressable>
          </View>
          {copies.map((c, idx) => (
            <View key={c.id} style={styles.copyRow}>
              <Text style={styles.copyIndex}>{idx + 1}</Text>
              <TextInput
                value={c.text}
                onChangeText={(t) => updateCopy(c.id, t)}
                placeholder={`消息 ${idx + 1}`}
                placeholderTextColor={theme.textFaint}
                style={[styles.input, { flex: 1 }]}
                maxLength={60}
              />
              <Pressable
                onPress={() => removeCopy(c.id)}
                disabled={copies.length <= 3}
                accessibilityRole="button"
              >
                <Text style={[styles.remove, copies.length <= 3 && { opacity: 0.3 }]}>删</Text>
              </Pressable>
            </View>
          ))}
          {copies.length < 3 ? (
            <Text style={styles.hint}>再补 {3 - copies.length} 条即可保存</Text>
          ) : null}

          {/* 触发方式 */}
          <Text style={styles.label}>什么时候提醒</Text>
          <View style={styles.segmentWrap}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTriggerKind('interval')}
              style={[styles.seg, triggerKind === 'interval' && styles.segActive]}
            >
              <Text style={[styles.segText, triggerKind === 'interval' && styles.segTextActive]}>
                间隔
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTriggerKind('times')}
              style={[styles.seg, triggerKind === 'times' && styles.segActive]}
            >
              <Text style={[styles.segText, triggerKind === 'times' && styles.segTextActive]}>
                时段内随机
              </Text>
            </Pressable>
          </View>

          {triggerKind === 'interval' ? (
            <View style={styles.chipWrap}>
              {INTERVAL_OPTIONS.map((m) => (
                <Chip
                  key={m}
                  label={m >= 60 ? `${m / 60}h` : `${m}m`}
                  active={minutes === m}
                  onPress={() => setMinutes(m)}
                />
              ))}
              <Text style={styles.hint}>每隔 {minutes} 分钟一次</Text>
            </View>
          ) : (
            <View style={styles.chipWrap}>
              <Stepper value={timesCount} min={1} max={8} onChange={setTimesCount} />
              <Text style={styles.hint}>在生效时段内随机 {timesCount} 次</Text>
            </View>
          )}

          {/* 生效日 */}
          <Text style={styles.label}>生效日</Text>
          <View style={styles.chipWrap}>
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <Chip key={d} label={DAY_LABELS[d]} active={days.includes(d)} onPress={() => toggleDay(d)} />
            ))}
          </View>
          <View style={styles.chipWrap}>
            {WEEKDAY_SHORTCUTS.map((s) => (
              <Chip
                key={s.label}
                label={s.label}
                active={sameSet(s.days, days)}
                onPress={() => setDays(s.days)}
              />
            ))}
          </View>

          {/* 生效时段 */}
          <Text style={styles.label}>有效窗口</Text>
          <View style={styles.rowBetween}>
            <TimePickerField label="开始" value={start} onChange={setStart} />
            <TimePickerField label="结束" value={end} onChange={setEnd} />
          </View>
          <Text style={styles.hint}>窗口之外不会提醒；窗口结束后仍未完成的顺延到下一轮。</Text>

          {/* 优先级 */}
          <Text style={styles.label}>冲突时权重</Text>
          <View style={styles.chipWrap}>
            <Chip label="高" active={priority === 1} tone="danger" onPress={() => setPriority(1)} />
            <Chip label="默认" active={priority === 2} onPress={() => setPriority(2)} />
            <Chip label="低" active={priority === 3} onPress={() => setPriority(3)} />
          </View>

          {isLast ? (
            <Text style={styles.warn}>这是最后一条提醒，无法删除</Text>
          ) : (
            onDelete &&
            initial && (
              <GhostButton
                label="删除这条提醒"
                tone="neutral"
                onPress={() => {
                  onDelete(initial.id)
                  onClose()
                }}
              />
            )
          )}
          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </View>
    </Modal>
  )
}

function Stepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number
  min: number
  max: number
  onChange: (n: number) => void
}): React.JSX.Element {
  return (
    <View style={stepStyles.wrap}>
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        style={[stepStyles.btn, value <= min && { opacity: 0.35 }]}
      >
        <Text style={stepStyles.btnText}>−</Text>
      </Pressable>
      <Text style={stepStyles.value}>{value} 次</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        style={[stepStyles.btn, value >= max && { opacity: 0.35 }]}
      >
        <Text style={stepStyles.btnText}>+</Text>
      </Pressable>
    </View>
  )
}

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((x) => s.has(x))
}

const stepStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 20, color: theme.primary, fontWeight: '700', lineHeight: 24 },
  value: { fontSize: 15, fontWeight: '700', color: theme.text, fontVariant: ['tabular-nums'] },
})

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg, paddingTop: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: theme.text },
  cancel: { fontSize: 15, color: theme.textDim },
  content: { padding: spacing.lg, gap: spacing.md },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4, color: theme.textDim, marginTop: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: theme.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    paddingHorizontal: spacing.md,
    color: theme.text,
    fontSize: 16,
  },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  copyIndex: { width: 18, fontSize: 13, color: theme.textDim },
  remove: { color: theme.danger, fontSize: 14, paddingHorizontal: spacing.sm },
  addBtn: { color: theme.primary, fontWeight: '700', fontSize: 14 },
  hint: { fontSize: 12, color: theme.textFaint, marginTop: 2 },
  warn: { color: theme.warn, fontSize: 13, marginTop: spacing.md },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  iconCell: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: theme.card,
    borderWidth: 2,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCellActive: { borderColor: theme.primary, backgroundColor: theme.primarySoft },
  iconEmoji: { fontSize: 20 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: theme.accentTrailed,
    borderRadius: radius.md,
    padding: 4,
  },
  seg: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center' },
  segActive: { backgroundColor: theme.card, shadowColor: '#000', shadowOpacity: 0.08, elevation: 2 },
  segText: { fontSize: 14, fontWeight: '600', color: theme.textDim },
  segTextActive: { color: theme.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
})
