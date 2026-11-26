import React, { useEffect, useState } from 'react'
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SafeAreaView } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import * as Notifications from 'expo-notifications'
import { theme, spacing } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { ONBOARD_KEY, STORAGE_KEY } from '@/lib/store'
import { useReminders } from '@/state/RemindersProvider'

// typed_routes 只放行磁盘上已被生成器收录的路径；未注册时用断言走同一函数签名
type Href = Parameters<typeof router.navigate>[0]

// typed_routes 当前只收录了 /、/reminders、/settings、/debug；onboarding 也一并列出，方便手工测首启
const ROUTES: { path: string; label: string }[] = [
  { path: '/', label: '/' },
  { path: '/reminders', label: '/reminders' },
  { path: '/settings', label: '/settings' },
  { path: '/onboarding', label: '/onboarding' },
  { path: '/debug', label: '/debug' },
]

export default function DebugScreen(): React.JSX.Element {
  const ctx = useReminders()
  const { state, ready } = ctx

  const [path, setPath] = useState('')
  const [keys, setKeys] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  // 递增触发重读 Storage（不依赖 key 文本变化）
  const [refreshTick, setRefreshTick] = useState(0)

  // 读取/刷新 AsyncStorage 摘要
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const all = await AsyncStorage.getAllKeys()
        const onBoard = await AsyncStorage.getItem(ONBOARD_KEY)
        const snapshotRaw = await AsyncStorage.getItem(STORAGE_KEY)
        let detail = ''
        if (snapshotRaw) {
          try {
            const parsed = JSON.parse(snapshotRaw) as {
              reminders?: unknown
              settings?: unknown
              logs?: unknown
            }
            detail = ` · reminders ${Array.isArray(parsed.reminders) ? parsed.reminders.length : 0}`
            detail += ` · logs ${Array.isArray(parsed.logs) ? parsed.logs.length : 0}`
          } catch {
            detail = ' · @slight/state/v1 解析失败'
          }
        }
        if (!cancelled) {
          setKeys(
            `@slight/onboarded=${JSON.stringify(onBoard)}${detail || ''}\n` +
              `@slight/state/v1=${snapshotRaw ? `${snapshotRaw.slice(0, 240)}…` : '（无）'}\n` +
              `\n全部按键（${all.length}）：\n${all.join('\n') || '（空）'}`,
          )
        }
      } catch (error) {
        if (!cancelled) setKeys(`读取失败：${String(error)}`)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshTick])

  function confirm(title: string, message: string, action: () => void): void {
    Alert.alert(title, message, [
      { text: '取消', style: 'cancel' },
      { text: '确定', style: 'destructive', onPress: action },
    ])
  }

  async function run(id: string, task: () => Promise<void> | void): Promise<void> {
    if (busy) return
    setBusy(id)
    try {
      await task()
    } catch (error) {
      Alert.alert('操作失败', String(error))
    } finally {
      setBusy(null)
    }
  }

  const navButtons = (
    <View style={styles.chipWrap}>
      {ROUTES.map((r) => (
        <GhostButton
          key={r.path}
          small
          label={r.label}
          tone="neutral"
          onPress={() =>
            void run(`nav-${r.path}`, () => {
              router.navigate(r.path as Href)
            })
          }
        />
      ))}
    </View>
  )

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={8}>
          <Feather name="chevron-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={styles.title}>调试</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* 导航 */}
        <SectionTitle>跳转任意页面</SectionTitle>
        <Card>
          {navButtons}
          <View style={styles.customRow}>
            <TextInput
              style={styles.input}
              value={path}
              onChangeText={setPath}
              placeholder="/ 路径，例如 /reminders"
              placeholderTextColor={theme.textFaint}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <GhostButton
              small
              label="跳转"
              tone="primary"
              onPress={() =>
                void run('nav-custom', () => {
                  const target = path.trim()
                  if (!target) return
                  router.navigate(target as Href)
                })
              }
            />
          </View>
          <Text style={styles.hint}>
            未在当前 Stack 注册的路径会被重定向到初始页。想稳定测试首启，先把 onboarded 清掉并重启 Expo Go。
          </Text>
        </Card>

        {/* 缓存摘要 */}
        <SectionTitle>当前就绪状态</SectionTitle>
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>ready</Text>
            <Chip small label={ready ? 'true' : 'false'} active={ready} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>onboarded</Text>
            <Chip small label={String(state.onboarded)} active={state.onboarded} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>提醒 / 日志</Text>
            <Text style={styles.valueText}>
              {state.reminders.length} / {state.logs.length}
            </Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.itemTitle}>平台</Text>
            <Text style={styles.valueText}>{Platform.OS}</Text>
          </View>
        </Card>

        {/* 引导标记 */}
        <SectionTitle>引导标记</SectionTitle>
        <Card>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>设为已引导</Text>
            <GhostButton
              small
              label="onboarded = true"
              tone="neutral"
              onPress={() => ctx.setOnboarded(true)}
            />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>重置为首启</Text>
            <GhostButton
              small
              label="移除 onboarded"
              tone="accent"
              onPress={() =>
                void run('clear-onboard', async () => {
                  await AsyncStorage.removeItem(ONBOARD_KEY)
                  ctx.setOnboarded(false)
                })
              }
            />
          </View>
          <Text style={styles.hint}>
            移除后需杀掉 App 重进，_layout 才会按「只注册 onboarding」重新挂载。
          </Text>
        </Card>

        {/* 数据清理 */}
        <SectionTitle>数据</SectionTitle>
        <Card>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>清空今日记录与 streak</Text>
            <GhostButton
              small
              label="清空"
              tone="neutral"
              onPress={() => confirm('清空今日记录', '删除今天的日志、今天不用标记与 snooze 计数。', () => ctx.clearTodayLogs())}
            />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>恢复默认提醒与设置</Text>
            <GhostButton
              small
              label="恢复"
              tone="accent"
              onPress={() => confirm('恢复默认', '重置提醒列表与全部设置，不影响 onboarded。', () => ctx.restoreDefaults())}
            />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>删除 @slight/state/v1</Text>
            <GhostButton
              small
              label="删除"
              tone="danger"
              onPress={() =>
                confirm(
                  '删除状态快照',
                  '立即移除 @slight/state/v1；下次启动会用默认数据重建。',
                  () =>
                    void run('del-state', async () => {
                      await AsyncStorage.removeItem(STORAGE_KEY)
                      ctx.replaceAll({ reminders: [], settings: state.settings, logs: [] })
                    }),
                )
              }
            />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>删除全部 AsyncStorage</Text>
            <GhostButton
              small
              label="全删"
              tone="danger"
              onPress={() =>
                confirm(
                  '删除全部缓存',
                  '清空该 App 在本机存储的所有键（含 onboarded），等于恢复出厂。杀掉 App 后重进生效。',
                  () =>
                    void run('wipe-all', async () => {
                      const all = await AsyncStorage.getAllKeys()
                      await AsyncStorage.multiRemove(all)
                      ctx.setOnboarded(false)
                      ctx.replaceAll({ reminders: [], settings: state.settings, logs: [] })
                    }),
                )
              }
            />
          </View>
        </Card>

        {/* 通知 */}
        <SectionTitle>通知</SectionTitle>
        <Card>
          <View style={styles.chipWrap}>
            <GhostButton small label="清除最后响应" tone="neutral" onPress={() => void run('clear-last-response', () => Notifications.clearLastNotificationResponseAsync())} />
            <GhostButton
              small
              label="立刻模拟一条通知"
              tone="primary"
              onPress={() =>
                void run('simulate', async () => {
                  const text = await ctx.simulateNow()
                  Alert.alert('模拟通知', text)
                })
              }
            />
          </View>
          <Text style={styles.hint}>
            simulate 走真实排程通道，1 秒后触发，可验证动作按钮与渠道配置。
          </Text>
        </Card>

        {/* 原始快照 */}
        <SectionTitle>AsyncStorage 快照</SectionTitle>
        <Card>
          <ScrollView style={styles.logBox}>
            <Text style={styles.logText}>{keys ?? '读取中…'}</Text>
          </ScrollView>
          <GhostButton
            small
            label="重新读取"
            tone="neutral"
            onPress={() => setRefreshTick((t) => t + 1)}
          />
        </Card>

        {busy && (
          <View style={styles.busyBar}>
            <Text style={styles.busyText}>{busy}</Text>
          </View>
        )}

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: theme.text },
  content: { padding: spacing.lg, gap: spacing.md },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  itemTitle: { fontSize: 15, fontWeight: '600', color: theme.text, flexShrink: 1 },
  valueText: { fontSize: 13, color: theme.textDim, fontVariant: ['tabular-nums'] },
  hint: { fontSize: 12, color: theme.textFaint, marginTop: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  customRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 38,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    backgroundColor: theme.card,
    color: theme.text,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.sm,
    gap: spacing.sm,
  },
  logBox: { maxHeight: 260, backgroundColor: theme.primarySoft, borderRadius: 12, padding: spacing.md },
  logText: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }), fontSize: 11, color: theme.text, lineHeight: 17 },
  busyBar: { alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, backgroundColor: theme.accentTrailed, borderRadius: 999 },
  busyText: { fontSize: 12, color: theme.textDim },
})
