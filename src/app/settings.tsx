import React, { useMemo, useState } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Appbar, Button, Dialog, Portal, Snackbar } from 'react-native-paper'
import Constants from 'expo-constants'
import { theme, spacing } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { SwitchRow } from '@/components/ui/SwitchRow'
import { TimePickerField } from '@/components/ui/TimePickerField'
import { useReminders } from '@/state/RemindersProvider'

const LIMIT_OPTIONS = [2, 3, 4, 5, 8, 10, 12]
const GAP_OPTIONS = [1, 5, 10, 15, 20, 30, 45]

type ConfirmKind = 'logs' | 'defaults'

const CONFIRM_COPY: Record<ConfirmKind, { title: string; body: string; action: string }> = {
  logs: {
    title: '清空今日记录',
    body: '会删除今天的日志与「今天不用」标记，不影响排程。',
    action: '清空',
  },
  defaults: {
    title: '恢复默认',
    body: '将重置提醒列表、频率和全部设置。此操作不可撤销。',
    action: '恢复',
  },
}

export default function SettingsScreen(): React.JSX.Element {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const ctx = useReminders()
  const { state } = ctx
  const settings = state.settings
  const { permission } = ctx

  const [confirm, setConfirm] = useState<ConfirmKind | null>(null)
  const [snack, setSnack] = useState('')

  const permText = useMemo(() => {
    if (permission.checking) return '检查中…'
    if (permission.status === 'unavailable') return '当前平台不支持通知'
    if (permission.granted) return '已允许'
    return permission.canAskAgain === false ? '已拒绝 · 请到系统设置开启' : '未授权'
  }, [permission])

  const version = Constants.expoConfig?.version ?? '1.0.0'

  function runConfirm(kind: ConfirmKind) {
    if (kind === 'logs') ctx.clearTodayLogs()
    else ctx.restoreDefaults()
    setConfirm(null)
    setSnack(kind === 'logs' ? '已清空今日记录' : '已恢复默认设置')
  }

  return (
    <View style={styles.root}>
      <Appbar.Header mode="small" style={styles.appbar}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="设置" titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {/* 通知权限 */}
        <SectionTitle>通知</SectionTitle>
        <Card>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>通知权限</Text>
              <Text style={styles.itemDesc}>{permText}</Text>
            </View>
            {!permission.granted && permission.status !== 'unavailable' && (
              <GhostButton small label="去授权" tone="primary" onPress={() => void ctx.askPermission()} />
            )}
          </View>
          <View style={styles.dangerRow}>
            <Text style={styles.itemDesc}>
              本地提醒在应用被杀掉或重启后仍会按时间触发；若一直收不到，请检查系统通知设置。
            </Text>
          </View>
        </Card>

        {/* 打扰上限 */}
        <SectionTitle>每天最多提醒次数</SectionTitle>
        <Card>
          <View style={styles.chipWrap}>
            {LIMIT_OPTIONS.map((n) => (
              <Chip
                key={n}
                label={`${n} 次`}
                active={settings.dailyLimit === n}
                onPress={() => ctx.setSettings({ dailyLimit: n })}
              />
            ))}
          </View>
          <Text style={styles.hint}>
            达到上限后当天不再新增排程。选择更低的上限，其余提醒会在次日重新参与排序。
          </Text>
        </Card>

        {/* 最小间隔 */}
        <SectionTitle>两次提醒之间的最小间隔</SectionTitle>
        <Card>
          <View style={styles.chipWrap}>
            {GAP_OPTIONS.map((m) => (
              <Chip
                key={m}
                label={`${m}m`}
                active={settings.minGap === m}
                onPress={() => ctx.setSettings({ minGap: m })}
              />
            ))}
          </View>
          <Text style={styles.hint}>间隔不足的候选会被丢弃；被丢弃的不会顺延补发。</Text>
        </Card>

        {/* 静默时段 */}
        <SectionTitle>入睡后不打扰</SectionTitle>
        <Card>
          <SwitchRow
            title="启用静默免打扰"
            value={settings.quietEnabled}
            description="在设定的时段内不新排提醒"
            onToggle={(v) => ctx.setSettings({ quietEnabled: v })}
          />
          <View style={styles.timeRow}>
            <TimePickerField
              label="开始"
              value={settings.quietStart}
              onChange={(hms) => ctx.setSettings({ quietStart: hms })}
            />
            <TimePickerField
              label="结束"
              value={settings.quietEnd}
              onChange={(hms) => ctx.setSettings({ quietEnd: hms })}
            />
          </View>
          <Text style={styles.hint}>
            支持跨零点，例如 22:00–09:00。落在静默段内的提醒不会立刻响，也不会补发。
          </Text>
        </Card>

        {/* 调试 */}
        <SectionTitle>调试</SectionTitle>
        <Card>
          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>调试工具</Text>
              <Text style={styles.itemDesc}>跳转任意页面、清缓存、查看/重置引导标记</Text>
            </View>
            <GhostButton small label="打开" tone="primary" onPress={() => router.push('/debug')} />
          </View>
          <View style={styles.dangerRow}>
            <Text style={styles.itemDesc}>
              不想等下一个真实提醒？点下面的按钮，1 秒后会收到一条来自当前最高优先级提醒的通知，用来验证动作按钮与音量/振动行为。
            </Text>
          </View>
          <View style={styles.chipWrap}>
            <GhostButton
              small
              label="立刻模拟一条通知"
              tone="primary"
              onPress={() => {
                void ctx.simulateNow().then(setSnack)
              }}
            />
          </View>
        </Card>

        <SectionTitle>数据</SectionTitle>
        <Card>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>清空今日记录</Text>
            <GhostButton small label="清空" tone="neutral" onPress={() => setConfirm('logs')} />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>恢复默认提醒与设置</Text>
            <GhostButton small label="恢复" tone="accent" onPress={() => setConfirm('defaults')} />
          </View>
          <Text style={styles.hint}>
            {Platform.OS === 'ios' ? 'iOS' : 'Android'} · Slight v{version}
          </Text>
        </Card>
      </ScrollView>

      <Portal>
        <Dialog visible={confirm !== null} onDismiss={() => setConfirm(null)}>
          <Dialog.Title>{confirm ? CONFIRM_COPY[confirm].title : ''}</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.itemDesc}>{confirm ? CONFIRM_COPY[confirm].body : ''}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button textColor={theme.textDim} onPress={() => setConfirm(null)}>
              取消
            </Button>
            <Button
              textColor={theme.danger}
              onPress={() => {
                if (confirm) runConfirm(confirm)
              }}
            >
              {confirm ? CONFIRM_COPY[confirm].action : '确定'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={!!snack}
        onDismiss={() => setSnack('')}
        duration={3000}
        style={{ margin: spacing.lg }}
      >
        {snack}
      </Snackbar>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  appbar: { backgroundColor: theme.bg },
  appbarTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  content: { padding: spacing.lg, gap: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  itemTitle: { fontSize: 15, fontWeight: '600', color: theme.text },
  itemDesc: { marginTop: 2, fontSize: 13, color: theme.textDim, lineHeight: 19 },
  hint: { fontSize: 12, color: theme.textFaint, marginTop: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  dangerRow: { marginTop: spacing.md },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.sm,
    gap: spacing.sm,
  },
})