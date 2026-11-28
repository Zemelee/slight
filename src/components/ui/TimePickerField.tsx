import React, { useCallback, useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { Picker } from '@react-native-picker/picker'
import { Button, Text, TextInput } from 'react-native-paper'
import { theme, radius, spacing } from '@/lib/theme'

/**
 * 时间选择器（HH:mm），基于 Paper TextInput + 底部弹层。
 * 点开时先改草稿，点「确定」才写回；「取消」不生效。
 */
export function TimePickerField({
  label,
  value,
  onChange,
  style,
}: {
  label: string
  value: string
  onChange: (hms: string) => void
  style?: object
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const parts = value.split(':')
  const hour = Number(parts[0] ?? 9)
  const minute = Number(parts[1] ?? 0)
  const [draft, setDraft] = useState({ hour, minute })

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), [])
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), [])

  const openPicker = useCallback(() => {
    setDraft({ hour, minute })
    setOpen(true)
  }, [hour, minute])

  const confirm = useCallback(() => {
    onChange(
      `${String(draft.hour).padStart(2, '0')}:${String(draft.minute).padStart(2, '0')}`,
    )
    setOpen(false)
  }, [draft, onChange])

  return (
    <View style={[styles.wrap, style]}>
      <Pressable accessibilityLabel={`选择${label}时间`} onPress={openPicker}>
        <View pointerEvents="none">
          <TextInput
            mode="outlined"
            label={label}
            value={value}
            editable={false}
            style={styles.input}
            outlineColor={theme.border}
            activeOutlineColor={theme.primary}
            textColor={theme.text}
            right={<TextInput.Icon icon="clock-outline" color={theme.primary} />}
          />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text variant="titleMedium" style={styles.sheetTitle}>
              选择{label}
            </Text>
            <View style={styles.pickersRow}>
              <View style={styles.pickerCol}>
                <Text variant="labelMedium" style={styles.unit}>
                  时
                </Text>
                <Picker
                  selectedValue={draft.hour}
                  onValueChange={(v) => setDraft((d) => ({ ...d, hour: Number(v) }))}
                  style={styles.picker}
                  itemStyle={{ color: theme.text }}
                >
                  {hours.map((h) => (
                    <Picker.Item key={h} label={`${h}`} value={h} />
                  ))}
                </Picker>
              </View>
              <View style={styles.pickerCol}>
                <Text variant="labelMedium" style={styles.unit}>
                  分
                </Text>
                <Picker
                  selectedValue={draft.minute}
                  onValueChange={(v) => setDraft((d) => ({ ...d, minute: Number(v) }))}
                  style={styles.picker}
                  itemStyle={{ color: theme.text }}
                >
                  {minutes.map((m) => (
                    <Picker.Item key={m} label={`${String(m).padStart(2, '0')}`} value={m} />
                  ))}
                </Picker>
              </View>
            </View>
            <View style={styles.actions}>
              <Button compact onPress={() => setOpen(false)} textColor={theme.textDim}>
                取消
              </Button>
              <Button mode="contained" compact onPress={confirm}>
                确定
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  input: { backgroundColor: theme.card },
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
    textAlign: 'center',
    marginBottom: spacing.md,
    color: theme.text,
  },
  pickersRow: {
    flexDirection: 'row',
    height: 180,
  },
  pickerCol: { flex: 1, alignItems: 'center' },
  picker: { width: '100%' },
  unit: { color: theme.textDim, marginBottom: spacing.xs },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
})