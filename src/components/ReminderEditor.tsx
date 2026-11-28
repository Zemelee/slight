import React, { useState } from 'react'
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Appbar, Button, IconButton, SegmentedButtons, TextInput } from 'react-native-paper'
import { theme, radius, spacing, DAY_LABELS } from '@/lib/theme'
import type { Priority, Reminder, Trigger } from '@/lib/types'
import { EMOJI_PRESETS } from '@/lib/defaults'
import { Chip } from './ui/Chip'
import { TimePickerField } from './ui/TimePickerField'
import { EmojiPicker } from './ui/EmojiPicker'

const INTERVAL_OPTIONS = [1, 15, 30, 45, 60, 90, 120]
const WEEKDAY_SHORTCUTS: { label: string; days: number[] }[] = [
  { label: '每天', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: '工作日', days: [1, 2, 3, 4, 5] },
  { label: '周末', days: [0, 6] },
]

function blankCopy(i: number): { id: string; text: string } {
  return { id: `c${Date.now()}-${i}`, text: '' }
}

/** 新建 / 编辑提醒的表单：字段都是受控 state，保存时通过 onSave 交还父组件。 */
export function ReminderEditor({
  visible,
  initial,
  onClose,
  onSave,
  onDelete,
  isLast,
}: {
  visible: boolean
  initial: Reminder | null
  onClose: () => void
  onSave: (r: Reminder) => void
  onDelete?: (id: string) => void
  isLast: boolean
}): React.JSX.Element {
  // useState 只在首次挂载时读初始值，所以父组件要“打开时才渲染”本组件，否则会停留在旧数据
  const [editingId] = useState(() => initial?.id ?? `r-${Math.random().toString(36).slice(2, 10)}`)
  const [icon, setIcon] = useState(initial?.icon ?? EMOJI_PRESETS[0])
  const [name, setName] = useState(initial?.name ?? '')
  const [copies, setCopies] = useState<{ id: string; text: string }[]>(
    initial
      ? initial.copies.map((t, i) => ({ id: `c-editing-${i}`, text: t }))
      : [{ id: 'c-new-0', text: '' }],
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

  function toggleDay(d: number) {
    // 别原地 push/splice，生成新数组 React 才会重新渲染
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()))
  }

  function addCopy() {
    if (copies.length >= 5) return
    setCopies((prev) => [...prev, blankCopy(prev.length)])
  }
  function removeCopy(id: string) {
    if (copies.length <= 1) return
    setCopies((prev) => prev.filter((c) => c.id !== id))
  }
  function updateCopy(id: string, text: string) {
    setCopies((prev) => prev.map((c) => (c.id === id ? { ...c, text } : c)))
  }

  // 能由 state 算出来的值不必再存一份，每次渲染重新计算即可
  const trimmed = copies.map((c) => c.text.trim()).filter(Boolean)
  const canSave = name.trim().length > 0 && trimmed.length >= 1

  function save() {
    if (!canSave) return
    const trigger: Trigger =
      triggerKind === 'interval'
        ? { type: 'interval', minutes }
        : { type: 'times', count: timesCount }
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
        <Appbar.Header mode="small" style={styles.appbar}>
          <Appbar.BackAction onPress={onClose} accessibilityLabel="关闭" />
          <Appbar.Content
            title={initial ? '编辑提醒' : '新建提醒'}
            titleStyle={styles.appbarTitle}
          />
          <Appbar.Action
            icon="check"
            color={canSave ? theme.primary : theme.textFaint}
            disabled={!canSave}
            onPress={save}
            accessibilityLabel="保存"
          />
        </Appbar.Header>

        {/* keyboardShouldPersistTaps：键盘弹出时第一次点击就能命中按钮 */}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>图标</Text>
          <EmojiPicker value={icon} onChange={setIcon} />

          <TextInput
            mode="outlined"
            label="名称"
            value={name}
            onChangeText={setName}
            placeholder="例如：喝口水"
            maxLength={20}
            style={styles.input}
            outlineColor={theme.border}
            activeOutlineColor={theme.primary}
            textColor={theme.text}
          />

          <View style={styles.rowBetween}>
            <Text style={styles.label}>文案（至少 1 条，最多 5 条）</Text>
            <Button
              compact
              mode="text"
              icon="plus"
              disabled={copies.length >= 5}
              onPress={addCopy}
            >
              添加
            </Button>
          </View>
          {/* key 用稳定的 id，不要用下标：删中间项时下标会变，输入框内容会串行 */}
          {copies.map((c, idx) => (
            <View key={c.id} style={styles.copyRow}>
              <Text style={styles.copyIndex}>{idx + 1}</Text>
              <TextInput
                mode="outlined"
                dense
                value={c.text}
                onChangeText={(t) => updateCopy(c.id, t)}
                placeholder={`消息 ${idx + 1}`}
                maxLength={60}
                style={styles.copyInput}
                outlineColor={theme.border}
                activeOutlineColor={theme.primary}
                textColor={theme.text}
              />
              <IconButton
                icon="close-circle-outline"
                size={20}
                iconColor={copies.length <= 1 ? theme.textFaint : theme.danger}
                disabled={copies.length <= 1}
                onPress={() => removeCopy(c.id)}
                accessibilityLabel="删除这条文案"
              />
            </View>
          ))}

          <Text style={styles.label}>什么时候提醒</Text>
          <SegmentedButtons
            value={triggerKind}
            onValueChange={(v) => setTriggerKind(v as Trigger['type'])}
            buttons={[
              { value: 'interval', label: '间隔' },
              { value: 'times', label: '时段内随机' },
            ]}
            style={styles.segment}
          />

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
              <View style={styles.stepper}>
                <IconButton
                  icon="minus"
                  mode="contained-tonal"
                  size={18}
                  disabled={timesCount <= 1}
                  onPress={() => setTimesCount((n) => Math.max(1, n - 1))}
                  accessibilityLabel="减少次数"
                />
                <Text style={styles.stepperValue}>{timesCount} 次</Text>
                <IconButton
                  icon="plus"
                  mode="contained-tonal"
                  size={18}
                  disabled={timesCount >= 8}
                  onPress={() => setTimesCount((n) => Math.min(8, n + 1))}
                  accessibilityLabel="增加次数"
                />
              </View>
              <Text style={styles.hint}>在生效时段内随机 {timesCount} 次</Text>
            </View>
          )}

          <Text style={styles.label}>生效日</Text>
          <View style={styles.chipWrap}>
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <Chip
                key={d}
                label={DAY_LABELS[d]}
                active={days.includes(d)}
                onPress={() => toggleDay(d)}
              />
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

          <Text style={styles.label}>有效窗口</Text>
          <View style={styles.timeRow}>
            <TimePickerField label="开始" value={start} onChange={setStart} />
            <TimePickerField label="结束" value={end} onChange={setEnd} />
          </View>
          <Text style={styles.hint}>窗口之外不会提醒；窗口结束后仍未完成的顺延到下一轮。</Text>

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
              <Button
                mode="text"
                icon="trash-can-outline"
                textColor={theme.danger}
                onPress={() => {
                  onDelete(initial.id)
                  onClose()
                }}
              >
                删除这条提醒
              </Button>
            )
          )}
          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </View>
    </Modal>
  )
}

/** 两个星期数组是否相同（顺序无关） */
function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((x) => s.has(x))
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  appbar: { backgroundColor: theme.bg },
  appbarTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  content: { padding: spacing.lg, gap: spacing.md },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    color: theme.textDim,
    marginTop: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  input: { backgroundColor: theme.card },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  copyIndex: { width: 18, fontSize: 13, color: theme.textDim, textAlign: 'center' },
  copyInput: { flex: 1, backgroundColor: theme.card },
  hint: { fontSize: 12, color: theme.textFaint, marginTop: 2 },
  warn: { color: theme.warn, fontSize: 13, marginTop: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  segment: { borderRadius: radius.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepperValue: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  timeRow: { flexDirection: 'row', gap: spacing.md },
})