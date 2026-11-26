import React, { useCallback, useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Picker } from '@react-native-picker/picker'
import { theme, radius, spacing } from '@/lib/theme'

/**
 * 时间选择器（HH:mm）。
 * iOS：底部抽屉 + 两个 Picker 列（时、分）。
 * Android：同构（Picker 在 modal 里也可用）。
 */
export function TimePickerField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hms: string) => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const parts = value.split(':')
  const hour = Number(parts[0] ?? 9)
  const minute = Number(parts[1] ?? 0)

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), [])
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), [])

  const confirm = useCallback(
    (h: number, m: number) => {
      onChange(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
      setOpen(false)
    },
    [onChange],
  )

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>选择{label}</Text>
            <View style={styles.pickersRow}>
              <View style={styles.pickerCol}>
                <Text style={styles.unit}>时</Text>
                <Picker
                  selectedValue={hour}
                  onValueChange={(v) => confirm(Number(v), minute)}
                  itemStyle={{ color: theme.text }}
                >
                  {hours.map((h) => (
                    <Picker.Item key={h} label={`${h}`} value={h} />
                  ))}
                </Picker>
              </View>
              <View style={styles.pickerCol}>
                <Text style={styles.unit}>分</Text>
                <Picker
                  selectedValue={minute}
                  onValueChange={(v) => confirm(hour, Number(v))}
                  itemStyle={{ color: theme.text }}
                >
                  {minutes.map((m) => (
                    <Picker.Item key={m} label={`${String(m).padStart(2, '0')}`} value={m} />
                  ))}
                </Picker>
              </View>
            </View>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.doneBtn}>
              <Text style={styles.doneText}>关闭</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    minWidth: 120,
  },
  label: { fontSize: 15, fontWeight: '600', color: theme.text },
  value: { fontSize: 18, fontWeight: '700', color: theme.primary, fontVariant: ['tabular-nums'] },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.md,
    color: theme.text,
  },
  pickersRow: {
    flexDirection: 'row',
    height: 180,
  },
  pickerCol: { flex: 1, alignItems: 'center' },
  unit: { fontSize: 13, color: theme.textDim, marginBottom: spacing.xs },
  doneBtn: {
    marginTop: spacing.md,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { color: theme.primary, fontWeight: '700', fontSize: 15 },
})
