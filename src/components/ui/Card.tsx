import React from 'react'
import { StyleSheet, type ViewStyle } from 'react-native'
import { Button, Surface, Text } from 'react-native-paper'
import { theme, radius, spacing } from '@/lib/theme'

export function Card({
  children,
  style,
}: {
  children: React.ReactNode
  style?: ViewStyle | ViewStyle[]
}): React.JSX.Element {
  return (
    <Surface elevation={0} style={[styles.card, style]}>
      {children}
    </Surface>
  )
}

export function SectionTitle({ children }: { children: string }): React.JSX.Element {
  return (
    <Text variant="labelLarge" style={styles.sectionTitle}>
      {children}
    </Text>
  )
}

export function GhostButton({
  label,
  onPress,
  tone = 'neutral',
  small = false,
  disabled = false,
}: {
  label: string
  onPress: () => void
  tone?: 'neutral' | 'primary' | 'danger' | 'accent'
  small?: boolean
  disabled?: boolean
}): React.JSX.Element {
  const mode =
    tone === 'neutral' ? 'outlined' : tone === 'accent' ? 'contained-tonal' : 'contained'
  const buttonColor = tone === 'danger' ? theme.danger : undefined
  const textColor = tone === 'primary' || tone === 'danger' ? theme.white : theme.text

  return (
    <Button
      mode={mode}
      compact={small}
      disabled={disabled}
      onPress={onPress}
      buttonColor={buttonColor}
      textColor={textColor}
      style={[styles.button, tone === 'neutral' && styles.buttonOutlined]}
      labelStyle={[styles.buttonLabel, small && styles.buttonLabelSmall]}
    >
      {label}
    </Button>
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
    borderRadius: radius.md,
  },
  buttonOutlined: {
    borderColor: theme.border,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  buttonLabelSmall: {
    fontSize: 13,
  },
})