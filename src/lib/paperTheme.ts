import { MD3LightTheme, type MD3Theme } from 'react-native-paper'
import { theme } from '@/lib/theme'

/**
 * 把现有的暖色调色板映射成 Material Design 3 主题，
 * 让 Paper 组件沿用应用原本的视觉语言，而不是默认的紫色
 */
export const paperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 5,
  colors: {
    ...MD3LightTheme.colors,
    primary: theme.primary,
    onPrimary: theme.white,
    primaryContainer: theme.primarySoft,
    onPrimaryContainer: '#24453A',
    secondary: '#8A7A5C',
    onSecondary: theme.white,
    secondaryContainer: theme.accentTrailed,
    onSecondaryContainer: '#3B3428',
    tertiary: theme.warn,
    onTertiary: theme.white,
    tertiaryContainer: '#F3E7D5',
    onTertiaryContainer: '#4A3A22',
    background: theme.bg,
    onBackground: theme.text,
    surface: theme.card,
    onSurface: theme.text,
    surfaceVariant: '#EFEAE1',
    onSurfaceVariant: '#6F6A61',
    outline: '#C9C2B5',
    outlineVariant: theme.border,
    error: theme.danger,
    onError: theme.white,
    errorContainer: '#F6ECEC',
    onErrorContainer: '#5C2B2B',
    inverseSurface: theme.text,
    inverseOnSurface: theme.bg,
    inversePrimary: '#A9C8BA',
    elevation: {
      level0: 'transparent',
      level1: '#F4F1EA',
      level2: '#F1EDE5',
      level3: '#EDE9E0',
      level4: '#ECE7DD',
      level5: '#E9E3D8',
    },
  },
}