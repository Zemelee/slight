import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { theme, spacing, radius } from '@/lib/theme'
import { Card, GhostButton } from '@/components/ui/Card'

/** 09 · 10：真实可访问的公开测试接口，返回 [{ userId, id, title, body }] */
const COURSE_API = 'https://jsonplaceholder.typicode.com/posts?_limit=12'

interface Course {
  id: number
  title: string
  body: string
}

/** 08：演示 map 渲染用的静态数组，key 用稳定的 id 而不是下标 */
const WEEK_PLAN = [
  { id: 'w1', text: '通读 Hook 文档' },
  { id: 'w2', text: '写一个计数器' },
  { id: 'w3', text: '把接口数据渲染成列表' },
]

export default function LearnScreen(): React.JSX.Element {
  // 07：useState——状态变了，组件自动重新渲染
  const [count, setCount] = useState(0)

  // 09 / 10：网络请求的三种状态：加载中、失败信息、数据
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tookMs, setTookMs] = useState<number | null>(null)

  // 11：时钟，每秒更新一次
  const [now, setNow] = useState(() => new Date())

  // 12：搜索关键词，以及防抖 300ms 后真正生效的关键词
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')

  // 10：fetch 发起请求；要等 await，所以函数是 async
  const loadCourses = useCallback(async () => {
    setLoading(true)
    setError('')
    const started = Date.now()
    try {
      const res = await fetch(COURSE_API)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as Course[]
      setCourses(data)
      setTookMs(Date.now() - started)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setTookMs(null)
    } finally {
      setLoading(false)
    }
  }, [])

  // 11：依赖项为 []，表示只在挂载时执行一次，卸载时清理定时器
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // 12：依赖项是 [query]——每次输入都重设定时器，停手 300ms 才生效（防抖）
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  // 过滤结果由数据派生，不需要额外的 state
  const results = useMemo(() => {
    const kw = debounced.toLowerCase()
    return kw
      ? courses.filter((c) => `${c.title} ${c.body}`.toLowerCase().includes(kw))
      : courses
  }, [debounced, courses])
  const searching = query.trim() !== debounced

  const clock = `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>RN 学习笔记</Text>
          <Text style={styles.subtitle}>7 个小例子，从 useState 到网络请求，边点边看。</Text>
        </View>

        {/* 07 */}
        <LessonCard no="07" title="Hook 之 useState 状态管理" hint="state 是组件自己的数据，set 之后界面自动重绘。">
          <View style={styles.counterRow}>
            <GhostButton small label="− 1" tone="neutral" onPress={() => setCount((c) => c - 1)} />
            <Text style={styles.counterValue}>{count}</Text>
            <GhostButton small label="+ 1" tone="primary" onPress={() => setCount((c) => c + 1)} />
          </View>
          <Pressable accessibilityRole="button" onPress={() => setCount(0)}>
            <Text style={styles.link}>重置为 0</Text>
          </Pressable>
        </LessonCard>

        {/* 08 */}
        <LessonCard no="08" title="使用 map 遍历并渲染数据" hint="数组.map 成组件数组；key 用稳定 id，列表增删才不会错位。">
          {WEEK_PLAN.map((item, i) => (
            <View key={item.id} style={styles.planRow}>
              <Text style={styles.planIndex}>{i + 1}</Text>
              <Text style={styles.planText}>{item.text}</Text>
            </View>
          ))}
        </LessonCard>

        {/* 09 + 10 */}
        <LessonCard no="09 · 10" title="运行真实接口 · 发起网络请求" hint="按钮里调用 async 函数，用 fetch 拿数据，并处理加载与失败。">
          <GhostButton
            small
            label={loading ? '请求中…' : courses.length > 0 ? '重新请求' : '发起请求'}
            tone="primary"
            onPress={() => {
              if (!loading) void loadCourses()
            }}
          />
          {loading && <LoadingHint text="正在请求课程列表…" />}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>请求失败：{error}</Text>
              <Text style={styles.hint}>检查网络后重试；接口地址是文件顶部的 COURSE_API。</Text>
            </View>
          )}
          {!loading && !error && courses.length > 0 && (
            <Text style={styles.meta}>
              接口返回 {courses.length} 条 · 用时 {tookMs ?? 0} ms · 第 12 步会搜索这批数据
            </Text>
          )}
          {!loading && !error && courses.length === 0 && (
            <Text style={styles.hint}>点一下按钮，会从公开测试接口拉 12 条数据。</Text>
          )}
        </LessonCard>

        {/* 11 */}
        <LessonCard no="11" title="Hook 之 useEffect 自动运行" hint="依赖项是 []：挂载后执行一次；返回的函数在卸载时清理。">
          <Text style={styles.clock}>{clock}</Text>
          <Text style={styles.hint}>
            这个时间每秒自动更新：setInterval 里调 setNow，状态一变界面就重绘。
          </Text>
        </LessonCard>

        {/* 12 */}
        <LessonCard no="12" title="用 useEffect 依赖项实现搜索" hint="依赖项是 [query]：每敲一个字重设定时器，停手 300ms 后才过滤（防抖）。">
          <TextInput
            value={query}
            onChangeText={setQuery}
            editable={courses.length > 0}
            placeholder={courses.length > 0 ? '搜索课程标题或内容' : '先在上一步请求数据'}
            placeholderTextColor={theme.textFaint}
            style={styles.searchInput}
          />
          {courses.length === 0 ? (
            <Text style={styles.hint}>还没有数据，先点第 9 步的「发起请求」。</Text>
          ) : (
            <>
              <Text style={styles.meta}>
                共 {courses.length} 条，命中 {results.length} 条
                {debounced ? ` · 关键词「${debounced}」` : ''}
                {searching ? ' · 输入中…' : ''}
              </Text>
              {results.slice(0, 3).map((c) => (
                <View key={c.id} style={styles.resultRow}>
                  <Text style={styles.resultTitle} numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text style={styles.resultBody} numberOfLines={1}>
                    {c.body}
                  </Text>
                </View>
              ))}
            </>
          )}
        </LessonCard>

        {/* 13 */}
        <LessonCard no="13" title="自定义加载中组件" hint="把重复的 UI 抽成组件；需要时传 props 定制文案。">
          <LoadingHint text="这就是 LoadingHint：一个转圈 + 一行字" />
          <Text style={styles.hint}>第 9 步请求时用的也是它，只是文字不同。</Text>
        </LessonCard>

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function LessonCard({
  no,
  title,
  hint,
  children,
}: {
  no: string
  title: string
  hint: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Card style={styles.lessonCard}>
      <View style={styles.lessonHead}>
        <View style={styles.lessonNo}>
          <Text style={styles.lessonNoText}>{no}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lessonTitle}>{title}</Text>
          <Text style={styles.lessonHint}>{hint}</Text>
        </View>
      </View>
      <View style={styles.demo}>{children}</View>
    </Card>
  )
}

function LoadingHint({ text = '加载中…' }: { text?: string }): React.JSX.Element {
  return (
    <View style={styles.loadingBox}>
      <ActivityIndicator color={theme.primary} />
      <Text style={styles.loadingText}>{text}</Text>
    </View>
  )
}

function two(n: number): string {
  return String(n).padStart(2, '0')
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  header: { gap: 4, paddingVertical: spacing.xs },
  title: { fontSize: 24, fontWeight: '800', color: theme.text },
  subtitle: { fontSize: 13, color: theme.textDim, lineHeight: 19 },
  lessonCard: { gap: spacing.md },
  lessonHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  lessonNo: {
    minWidth: 34,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
  },
  lessonNoText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.primary,
    fontVariant: ['tabular-nums'],
  },
  lessonTitle: { fontSize: 16, fontWeight: '700', color: theme.text },
  lessonHint: { marginTop: 3, fontSize: 12, color: theme.textDim, lineHeight: 18 },
  demo: { gap: spacing.sm },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  counterValue: {
    fontSize: 34,
    fontWeight: '800',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  link: { color: theme.primary, fontWeight: '700', fontSize: 13 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  planIndex: {
    width: 20,
    fontSize: 13,
    fontWeight: '700',
    color: theme.primary,
    fontVariant: ['tabular-nums'],
  },
  planText: { flex: 1, fontSize: 14, color: theme.text },
  meta: { fontSize: 12, color: theme.textDim, lineHeight: 18 },
  hint: { fontSize: 12, color: theme.textFaint, lineHeight: 18 },
  errorBox: {
    backgroundColor: '#F6ECEC',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  errorText: { fontSize: 13, fontWeight: '600', color: theme.danger },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  loadingText: { fontSize: 13, color: theme.textDim },
  clock: {
    fontSize: 30,
    fontWeight: '800',
    color: theme.primary,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  searchInput: {
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: theme.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    paddingHorizontal: spacing.md,
    color: theme.text,
    fontSize: 15,
  },
  resultRow: { gap: 1 },
  resultTitle: { fontSize: 14, fontWeight: '600', color: theme.text },
  resultBody: { fontSize: 12, color: theme.textDim },
})