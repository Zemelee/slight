import React from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from 'react-native-paper'
import { theme, spacing, radius } from '@/lib/theme'
import { Card } from '@/components/ui/Card'
import { useReminders } from '@/state/RemindersProvider'

export default function OnboardingScreen(): React.JSX.Element {
  const ctx = useReminders()
  const insets = useSafeAreaInsets()

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <View style={styles.brandRow}>
        <Text style={styles.mark}>🌿</Text>
        <Text style={styles.brand}>Slight</Text>
      </View>
      <Text style={styles.tagline}>一点点就好。不追进度，也不催你。</Text>

      <View style={styles.dateRow}>
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString('zh-CN', {
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </Text>
      </View>

      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📬</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>每天最多提醒几次</Text>
            <Text style={styles.infoDesc}>
              到上限就当天不再新增；没回过的会顺延到明天重新排序。
            </Text>
          </View>
        </View>
        <View style={[styles.infoRow, styles.infoDivider]}>
          <Text style={styles.infoIcon}>🕊️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>不回也没关系</Text>
            <Text style={styles.infoDesc}>
              点「今天不用」不会扣次数；连续几次之后我们会主动建议你把它调稀一点。
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.ctaRow}>
        <Button
          mode="contained"
          onPress={() => ctx.completeOnboarding()}
          style={{ borderRadius: radius.md }}
          contentStyle={styles.ctaContent}
          labelStyle={styles.ctaLabel}
        >
          好，开始
        </Button>
      </View>

      <Text style={styles.foot}>随时可在「设置」里改回默认。</Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: theme.bg },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mark: { fontSize: 28 },
  brand: { fontSize: 30, fontWeight: '800', color: theme.text, letterSpacing: 0.5 },
  tagline: { fontSize: 15, color: theme.textDim, lineHeight: 23 },
  dateRow: { marginTop: spacing.xs },
  dateText: { fontSize: 13, color: theme.textFaint, fontVariant: ['tabular-nums'] },
  infoCard: { gap: spacing.md, borderRadius: radius.lg },
  infoRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  infoDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
    paddingTop: spacing.md,
  },
  infoIcon: { fontSize: 22 },
  infoTitle: { fontSize: 16, fontWeight: '700', color: theme.text },
  infoDesc: { marginTop: 3, fontSize: 13, color: theme.textDim, lineHeight: 20 },
  ctaRow: { marginTop: spacing.lg },
  ctaContent: { height: 52 },
  ctaLabel: { fontSize: 16, fontWeight: '700' },
  foot: { textAlign: 'center', fontSize: 12, color: theme.textFaint },
})
