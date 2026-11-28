import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { theme, radius, spacing } from '@/lib/theme'

/** 小标签：活动/默认/静默、优先级 */
export function Chip({
  label,
  active = false,
  tone = 'neutral',
  small = false,
  onPress,
}: {
  label: string
  active?: boolean
  tone?: 'neutral' | 'primary' | 'danger' | 'warn'
  small?: boolean
  onPress?: () => void
}): React.JSX.Element {
  const bg = active
    ? tone === 'danger'
      ? theme.danger
      : tone === 'warn'
        ? theme.warn
        : theme.primary
    : theme.primarySoft
  let fg
  if (active) {
    fg = theme.white
  } else if (tone === 'danger') {
    fg = theme.danger
  } else if (tone === 'warn') {
    fg = '#8A6A1F'
  } else {
    fg = theme.primary
  }

  const body = (
    <View style={[styles.chip, small && styles.chipSmall, { backgroundColor: bg }]}>
      <Text style={[styles.label, small && styles.labelSmall, { color: fg }]}>{label}</Text>
    </View>
  )
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress}>
        {body}
      </Pressable>
    )
  }
  return body
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  chipSmall: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelSmall: {
    fontSize: 12,
  },
})
