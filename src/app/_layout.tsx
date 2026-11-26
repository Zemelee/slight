import React from 'react'
import { Stack } from 'expo-router'
import { theme } from '@/lib/theme'
import { SlightProvider } from '@/state/RemindersProvider'

export default function RootLayout(): React.JSX.Element {
  return (
    <SlightProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      />
    </SlightProvider>
  )
}
