import React, { useMemo } from 'react'
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Feather from '@expo/vector-icons/Feather'
import { theme, spacing } from '@/lib/theme'
import { Card, GhostButton, SectionTitle } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { SwitchRow } from '@/components/ui/SwitchRow'
import { TimePickerField } from '@/components/ui/TimePickerField'
import { useReminders } from '@/state/RemindersProvider'

const LIMIT_OPTIONS = [2, 3, 4, 5, 8, 10, 12]
const GAP_OPTIONS = [5, 10, 15, 20, 30, 45]

export default function SettingsScreen(): React.JSX.Element {
  const router = useRouter()
  const ctx = useReminders()
  const { state } = ctx
  const settings = state.settings
  const { permission } = ctx

  const permText = useMemo(() => {
    if (permission.checking) return '检查中…'
    if (permission.granted) return '已允许'
    return permission.canAskAgain === false ? '已拒绝 · 请到系统设置开启' : '未授权'
  }, [permission])

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={8}>
          <Feather name="chevron-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={styles.title}>设置</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* 通知权限 */}
        <SectionTitle>通知</SectionTitle>
        <Card>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.itemTitle}>通知权限</Text>
              <Text style={styles.itemDesc}>{permText}</Text>
            </View>
            {!permission.granted && (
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
            <Text style={styles.dash}>—</Text>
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
                void ctx.simulateNow().then((text) => Alert.alert('模拟通知', text))
              }}
            />
          </View>
        </Card>

        <SectionTitle>数据</SectionTitle>
        <Card>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>清空今日记录</Text>
            <GhostButton
              small
              label="清空"
              tone="neutral"
              onPress={() =>
                Alert.alert('清空今日记录', '会删除今天的日志与「今天不用」标记，不影响排程。', [
                  { text: '取消', style: 'cancel' },
                  { text: '清空', style: 'destructive', onPress: () => ctx.clearTodayLogs() },
                ])
              }
            />
          </View>
          <View style={styles.actionRow}>
            <Text style={styles.itemTitle}>恢复默认提醒与设置</Text>
            <GhostButton
              small
              label="恢复"
              tone="accent"
              onPress={() =>
                Alert.alert('恢复默认', '将重置提醒列表、频率和全部设置。此操作不可撤销。', [
                  { text: '取消', style: 'cancel' },
                  { text: '恢复', style: 'destructive', onPress: () => ctx.restoreDefaults() },
                ])
              }
            />
          </View>
          <Text style={styles.hint}>{Platform.OS === 'ios' ? 'iOS' : 'Android'} · Slight v0.1</Text>
        </Card>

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
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  itemTitle: { fontSize: 15, fontWeight: '600', color: theme.text },
  itemDesc: { marginTop: 2, fontSize: 13, color: theme.textDim, lineHeight: 19 },
  hint: { fontSize: 12, color: theme.textFaint, marginTop: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  dangerRow: { marginTop: spacing.md },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  dash: { color: theme.textDim },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: spacing.sm },
})
