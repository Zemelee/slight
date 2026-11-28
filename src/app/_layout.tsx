import React from 'react'
import { SplashScreen, Stack } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, PaperProvider } from 'react-native-paper'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { theme } from '@/lib/theme'
import { paperTheme } from '@/lib/paperTheme'
import { SlightProvider, useReminders } from '@/state/RemindersProvider'

const paperSettings = {
  icon: ({ name, color, size }: { name: string; color?: string; size?: number }) => (
    <MaterialCommunityIcons
      name={name as keyof typeof MaterialCommunityIcons.glyphMap}
      color={color}
      size={size}
    />
  ),
}

const screenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: theme.bg },
} as const

/** 读档完成前显示 loading；hydrate 后按 onboarded 决定挂载哪套 Stack */
function AppShell(): React.JSX.Element {
  const { state, ready } = useReminders()

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator animating color={theme.primary} />
      </View>
    )
  }

  // 数据就绪后再收起系统启动屏，避免白屏闪烁
  SplashScreen.hideAsync().catch(() => undefined)

  // 注意：Stack 的直接子节点只能是 Screen / Stack.Protected，
  // 用 Fragment 包一层会被 expo-router 视为非法子节点并丢弃（零声明 -> 崩溃）。
  // 所以这里挂两套平级 Stack，key 强制重挂载：引导完成后导航状态重置到主界面，
  // onboarding 也不再可返回；未引导时主界面三屏根本不在导航树里。
  if (!state.onboarded) {
    return (
      <Stack key="onboarding" screenOptions={screenOptions}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="debug" />
      </Stack>
    )
  }

  return (
    <Stack key="main" screenOptions={screenOptions}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="reminders" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="debug" />
    </Stack>
  )
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export default function RootLayout(): React.JSX.Element {
  return (
    <PaperProvider theme={paperTheme} settings={paperSettings}>
      <SlightProvider>
        <AppShell />
        <StatusBar style="dark" />
      </SlightProvider>
    </PaperProvider>
  )
}
