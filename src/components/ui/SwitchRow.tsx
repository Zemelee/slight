import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { theme, radius, spacing } from '@/lib/theme'

/** 带开关的一行设置（value 文案在行尾） */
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
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.desc}>{description}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: value }}
        onPress={() => onToggle(!value)}
        style={[styles.track, value && styles.trackOn]}
      >
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  texts: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600', color: theme.text },
  desc: { marginTop: 2, fontSize: 13, color: theme.textDim },
  track: {
    width: 48,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: theme.border,
    padding: 3,
    justifyContent: 'center',
  },
  trackOn: { backgroundColor: theme.primary },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.white,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  thumbOn: { alignSelf: 'flex-end' },
})
