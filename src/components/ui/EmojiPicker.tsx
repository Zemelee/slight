import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { TouchableRipple } from 'react-native-paper'
import { theme, radius, spacing } from '@/lib/theme'
import { EMOJI_PRESETS } from '@/lib/defaults'

/** 图标选择网格，基于 Paper TouchableRipple 的水波纹反馈 */
export function EmojiPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (emoji: string) => void
}): React.JSX.Element {
  return (
    <View style={styles.grid}>
      {EMOJI_PRESETS.map((e) => {
        const selected = e === value
        return (
          <TouchableRipple
            key={e}
            accessibilityRole="button"
            accessibilityLabel={`图标 ${e}`}
            accessibilityState={{ selected }}
            onPress={() => onChange(e)}
            borderless
            style={[styles.cell, selected && styles.cellActive]}
          >
            <Text style={styles.emoji}>{e}</Text>
          </TouchableRipple>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  cellActive: {
    borderColor: theme.primary,
    backgroundColor: theme.card,
  },
  emoji: { fontSize: 20 },
})