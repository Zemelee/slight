import React from 'react'
import { StyleSheet } from 'react-native'
import { Chip as PaperChip } from 'react-native-paper'
import { theme, radius } from '@/lib/theme'

/** 小标签：活动/默认/静默、优先级；基于 Paper Chip */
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

  return (
    <PaperChip
      compact={small}
      selected={active}
      showSelectedCheck={false}
      mode="flat"
      onPress={onPress}
      style={[styles.chip, { backgroundColor: bg }]}
      textStyle={{ color: fg, fontSize: small ? 12 : 13, fontWeight: '600' }}
    >
      {label}
    </PaperChip>
  )
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: radius.full,
  },
})