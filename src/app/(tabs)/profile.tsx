import React, { useMemo } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import Constants from 'expo-constants'
import dayjs from 'dayjs'
import { theme, spacing, radius } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { useReminders } from '@/state/RemindersProvider'

export default function ProfileScreen(): React.JSX.Element {
  const router = useRouter()
  const { state, permission, askPermission } = useReminders()
  const { settings } = state

  const stats = useMemo(() => {
    const today = dayjs()
    const okToday = state.logs.filter(
      (l) => dayjs(l.at).isSame(today, 'day') && l.result === 'ok',
    ).length
    const activeDays = new Set(state.logs.map((l) => dayjs(l.at).format('YYYY-MM-DD'))).size
    const enabled = state.reminders.filter((r) => r.enabled).length
    return { okToday, activeDays, enabled }
  }, [state.logs, state.reminders])

  const permUnavailable = permission.status === 'unavailable'
  const permText = permission.checking
    ? '检查中…'
    : permUnavailable
      ? '当前平台不支持通知'
      : permission.granted
        ? '已允许'
        : permission.canAskAgain === false
          ? '已拒绝 · 请到系统设置开启'
          : '未授权'

  const version = Constants.expoConfig?.version ?? '1.0.0'

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* 身份 */}
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarMark}>🌿</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>Slight</Text>
            <Text style={styles.tagline}>一点点就好，不追进度，也不催你。</Text>
          </View>
        </View>

        {/* 统计 */}
        <SectionTitle>我的数据</SectionTitle>
        <Card style={styles.statsCard}>
          <Stat value={String(stats.okToday)} label="今日完成" />
          <View style={styles.statDivider} />
          <Stat value={String(stats.activeDays)} label="记录天数" />
          <View style={styles.statDivider} />
          <Stat value={`${stats.enabled}/${state.reminders.length}`} label="启用提醒" />
        </Card>

        {/* 入口 */}
        <SectionTitle>提醒与设置</SectionTitle>
        <Card style={styles.listCard}>
          <LinkRow
            icon="bell"
            title="我的提醒"
            detail={`${state.reminders.length} 条 · ${stats.enabled} 条启用`}
            onPress={() => router.push('/reminders')}
          />
          <View style={styles.rowDivider} />
          <LinkRow
            icon="sliders"
            title="提醒设置"
            detail={`每日 ${settings.dailyLimit} 次 · 间隔 ${settings.minGap} 分钟`}
            onPress={() => router.push('/settings')}
          />
        </Card>

        {/* 通知权限 */}
        <SectionTitle>通知</SectionTitle>
        <Card style={styles.permCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>通知权限</Text>
            <Text style={styles.rowDetail}>{permText}</Text>
          </View>
          {!permission.granted && !permUnavailable && (
            <GhostButton small label="去授权" tone="primary" onPress={() => void askPermission()} />
          )}
        </Card>

        {/* 关于 */}
        <SectionTitle>关于</SectionTitle>
        <Card>
          <View style={styles.aboutRow}>
            <Text style={styles.rowTitle}>版本</Text>
            <Text style={styles.aboutValue}>v{version}</Text>
          </View>
          <Text style={styles.aboutText}>
            提醒与记录只保存在这台设备上，不上传任何数据。
          </Text>
        </Card>

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function Stat({ value, label }: { value: string; label: string }): React.JSX.Element {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

function LinkRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>['name']
  title: string
  detail: string
  onPress: () => void
}): React.JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.linkIcon}>
        <Feather name={icon} size={16} color={theme.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={theme.textFaint} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMark: { fontSize: 30 },
  name: { fontSize: 24, fontWeight: '800', color: theme.text },
  tagline: { marginTop: 2, fontSize: 13, color: theme.textDim, lineHeight: 19 },
  statsCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  statLabel: { fontSize: 12, color: theme.textDim },
  statDivider: { width: StyleSheet.hairlineWidth, height: 28, backgroundColor: theme.border },
  listCard: { paddingVertical: spacing.xs },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  linkIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 15, fontWeight: '600', color: theme.text },
  rowDetail: { marginTop: 2, fontSize: 12, color: theme.textDim },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.border,
    marginLeft: 32 + spacing.md,
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  aboutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aboutValue: { fontSize: 13, color: theme.textDim, fontVariant: ['tabular-nums'] },
  aboutText: { marginTop: spacing.sm, fontSize: 12, color: theme.textFaint, lineHeight: 18 },
})
