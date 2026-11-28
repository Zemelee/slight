import React from 'react'
import { Tabs } from 'expo-router'
import { BottomNavigation } from 'react-native-paper'

const TAB_META: Record<string, { title: string; focused: string; unfocused: string }> = {
  index: { title: '今日', focused: 'home-variant', unfocused: 'home-variant-outline' },
  learn: { title: '学习', focused: 'book-open-variant', unfocused: 'book-open-outline' },
  profile: { title: '我的', focused: 'account-circle', unfocused: 'account-circle-outline' },
}

export default function TabsLayout(): React.JSX.Element {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => {
        const routes = props.state.routes.map((route) => {
          const meta = TAB_META[route.name]
          return {
            key: route.key,
            title: meta?.title ?? route.name,
            focusedIcon: meta?.focused ?? 'circle',
            unfocusedIcon: meta?.unfocused ?? 'circle-outline',
          }
        })

        return (
          <BottomNavigation.Bar
            navigationState={{ index: props.state.index, routes }}
            safeAreaInsets={props.insets}
            onTabPress={({ route }) => {
              props.navigateToTab(route.key)
            }}
          />
        )
      }}
    >
      <Tabs.Screen name="index" options={{ title: '今日' }} />
      <Tabs.Screen name="learn" options={{ title: '学习' }} />
      <Tabs.Screen name="profile" options={{ title: '我的' }} />
    </Tabs>
  )
}