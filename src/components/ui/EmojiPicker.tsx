import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { theme, radius, spacing } from '@/lib/theme'
import { EMOJI_PRESETS } from '@/lib/defaults'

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
          <Pressable
            key={e}
            accessibilityRole="button"
            onPress={() => onChange(e)}
            style={[styles.cell, selected && styles.cellActive]}
          >
            <Text style={styles.emoji}>{e}</Text>
          </Pressable>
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
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cellActive: {
    borderColor: theme.primary,
    backgroundColor: theme.card,
  },
  emoji: { fontSize: 22 },
})
