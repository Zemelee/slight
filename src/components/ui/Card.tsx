import React from 'react'
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { theme, radius, spacing } from '@/lib/theme'

export function Card({
  children,
  style,
}: {
  children: React.ReactNode
  style?: ViewStyle | ViewStyle[]
}): React.JSX.Element {
  return <View style={[styles.card, style]}>{children}</View>
}

export function SectionTitle({ children }: { children: string }): React.JSX.Element {
  return <Text style={styles.sectionTitle}>{children}</Text>
}

export function GhostButton({
  label,
  onPress,
  tone = 'neutral',
  small = false,
}: {
  label: string
  onPress: () => void
  tone?: 'neutral' | 'primary' | 'danger' | 'accent'
  small?: boolean
}): React.JSX.Element {
  const bg =
    tone === 'primary'
      ? theme.primary
      : tone === 'danger'
        ? theme.danger
        : tone === 'accent'
          ? theme.accentTrailed
          : theme.border
  const fg = tone === 'primary' || tone === 'danger' ? theme.white : theme.text
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.buttonLabel, small && styles.buttonLabelSmall, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    color: theme.textDim,
    marginBottom: spacing.sm,
  },
  button: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  buttonLabelSmall: {
    fontSize: 13,
  },
})
