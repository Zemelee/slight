import React from 'react'
import { StyleSheet } from 'react-native'
import { List, Switch } from 'react-native-paper'
import { theme, spacing } from '@/lib/theme'

/** 带开关的一行设置（基于 Paper List.Item + Switch） */
export function SwitchRow({
  title,
  value,
  description,
  onToggle,
}: {
  title: string
  value: boolean
  description?: string
  onToggle: (next: boolean) => void
}): React.JSX.Element {
  return (
    <List.Item
      title={title}
      description={description}
      descriptionNumberOfLines={3}
      titleStyle={styles.title}
      descriptionStyle={styles.desc}
      style={styles.row}
      right={() => <Switch value={value} onValueChange={onToggle} color={theme.primary} />}
    />
  )
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 0, paddingVertical: spacing.xs },
  title: { fontSize: 15, fontWeight: '600', color: theme.text },
  desc: { fontSize: 13, color: theme.textDim },
})