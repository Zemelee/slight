import React, { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Icon, Surface } from 'react-native-paper'
import { theme, spacing, radius } from '@/lib/theme'
import { useReminders } from '@/state/RemindersProvider'

export default function OnboardingScreen(): React.JSX.Element {
  const ctx = useReminders()
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)

  const dailyLimit = ctx.state.settings.dailyLimit

  async function allow() {
    if (busy) return
    setBusy(true)
    try {
      await ctx.askPermission()
    } finally {
      ctx.completeOnboarding(false)
    }
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <View style={styles.top}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Text style={styles.brandEmoji}>🌿</Text>
            </View>
            <Text style={styles.brand}>Slight</Text>
          </View>

          {step === 0 ? (
            <>
              <View style={styles.art}>
                <View style={styles.artCircle}>
                  <Text style={styles.artEmoji}>🌿</Text>
                </View>
                <View style={[styles.artDot, styles.artDotA]} />
                <View style={[styles.artDot, styles.artDotB]} />
              </View>

              <Text style={styles.heroTitle}>一点点就好</Text>
              <Text style={styles.heroSub}>
                在合适的时间，轻轻提醒你一下{'\n'}不追进度，也不催你
              </Text>

              <Surface elevation={0} style={styles.featureCard}>
                <Feature
                  icon="bell-outline"
                  title={`每天最多 ${dailyLimit} 次`}
                  desc="到上限就停，不刷存在感。"
                />
                <View style={styles.featureDivider} />
                <Feature
                  icon="heart-outline"
                  title="在忙？那请暂时忽略我"
                  desc="长期连续忽略建议调整提醒频率"
                />
                <View style={styles.featureDivider} />
                <Feature
                  icon="tune-variant"
                  title="随时能改"
                  desc="频率、生效时段、静默模式都在设置里。"
                />
              </Surface>
            </>
          ) : (
            <>
              <View style={styles.art}>
                <View style={[styles.artCircle, styles.artCircleBell]}>
                  <Icon source="bell-outline" size={56} color={theme.primary} />
                </View>
                <View style={[styles.artDot, styles.artDotA]} />
                <View style={[styles.artDot, styles.artDotB]} />
              </View>

              <Text style={styles.heroTitle}>打开提醒</Text>
              <Text style={styles.heroSub}>
                提醒来自本机通知：不上传数据，也不需要账号。{'\n'}
                没有通知权限，就收不到它们。
              </Text>

              <Surface elevation={0} style={styles.featureCard}>
                <Feature
                  icon="shield-check-outline"
                  title="只存在本机"
                  desc="提醒和记录不会上传，换设备也不同步。"
                />
                <View style={styles.featureDivider} />
                <Feature
                  icon="bell-off-outline"
                  title="可以随时关"
                  desc="之后在「我的 → 通知权限」里重新打开或关闭。"
                />
              </Surface>
            </>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {[0, 1].map((i) => (
              <View key={i} style={[styles.dot, step === i && styles.dotActive]} />
            ))}
          </View>

          {step === 0 ? (
            <>
              <Button
                mode="contained"
                onPress={() => setStep(1)}
                style={styles.primaryBtn}
                contentStyle={styles.btnContent}
                labelStyle={styles.btnLabel}
              >
                继续
              </Button>
              <Text style={styles.foot}>两步完成，不需要注册。</Text>
            </>
          ) : (
            <>
              <Button
                mode="contained"
                onPress={() => void allow()}
                disabled={busy}
                style={styles.primaryBtn}
                contentStyle={styles.btnContent}
                labelStyle={styles.btnLabel}
              >
                {busy ? '正在打开…' : '允许通知'}
              </Button>
              <View style={styles.secondaryRow}>
                <Button compact mode="text" textColor={theme.textDim} onPress={() => setStep(0)}>
                  上一步
                </Button>
                <Button
                  compact
                  mode="text"
                  textColor={theme.textDim}
                  onPress={() => ctx.completeOnboarding(false)}
                >
                  稍后再说
                </Button>
              </View>
              <Text style={styles.foot}>之后可在「我的 → 通知权限」里重新打开。</Text>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

function Feature({
  icon,
  title,
  desc,
}: {
  icon: string
  title: string
  desc: string
}): React.JSX.Element {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Icon source={icon} size={18} color={theme.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDesc}>{desc}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  top: { gap: spacing.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandEmoji: { fontSize: 16 },
  brand: { fontSize: 17, fontWeight: '800', color: theme.text, letterSpacing: 0.5 },
  art: {
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artCircle: {
    width: 132,
    height: 132,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artCircleBell: { backgroundColor: theme.accentTrailed },
  artEmoji: { fontSize: 52 },
  artDot: { position: 'absolute', borderRadius: radius.full },
  artDotA: {
    width: 14,
    height: 14,
    backgroundColor: theme.warn,
    opacity: 0.45,
    left: '22%',
    top: 26,
  },
  artDotB: {
    width: 8,
    height: 8,
    backgroundColor: theme.primary,
    opacity: 0.35,
    right: '24%',
    bottom: 28,
  },
  heroTitle: { fontSize: 30, fontWeight: '800', color: theme.text, letterSpacing: 0.3 },
  heroSub: { fontSize: 15, color: theme.textDim, lineHeight: 24 },
  featureCard: {
    marginTop: spacing.sm,
    backgroundColor: theme.card,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  featureTitle: { fontSize: 15, fontWeight: '700', color: theme.text },
  featureDesc: { marginTop: 3, fontSize: 12, color: theme.textDim, lineHeight: 18 },
  featureDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.border,
    marginLeft: 36 + spacing.md,
  },
  footer: { marginTop: 'auto', gap: spacing.sm },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: spacing.xs },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.border,
  },
  dotActive: { width: 18, backgroundColor: theme.primary },
  primaryBtn: { borderRadius: radius.md },
  btnContent: { height: 52 },
  btnLabel: { fontSize: 16, fontWeight: '700' },
  secondaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -spacing.xs,
  },
  foot: { textAlign: 'center', fontSize: 12, color: theme.textFaint },
})