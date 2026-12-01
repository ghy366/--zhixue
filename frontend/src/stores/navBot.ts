import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * 全系统共享的「时空导航员」状态总线。
 *
 * 各页面不直接操作机器人，只调用 setScene() / say() / soft() / react()，
 * MainLayout 里的常驻 <Bot3D> 订阅本 store 的 scene 与 message。
 * Chat 页的大机器人仍用它自己的 botState（对话阶段），互不干扰；
 * 在 Chat 页 MainLayout 会隐藏常驻小机器人，避免两个 WebGL 上下文重复。
 *
 * 升级为「消息队列 + 优先级」：连续触发不再互相吞句——
 * - warning 立即插队并打断当前气泡（冲突/失败不能被好消息盖掉）；
 * - 其余按先进先出排队逐条播放，队列上限 3 条（超出丢最旧的普通消息）；
 * - soft() 为免打扰轻气泡：只在机器人空闲时显示，绝不排队。
 */
export type NavScene =
  | 'idle'          // 待机（默认）
  | 'navigating'    // 时空导航员：首页
  | 'thinking'      // 分析中：选课推荐
  | 'planning'      // 规划中：学分规划，核心亮起
  | 'warning'       // 警示：冲突检测，橙光
  | 'confirm'       // 确认：完成选课，蓝色动画

const SCENE_LABEL: Record<NavScene, string> = {
  idle: '待机',
  navigating: '时空导航',
  thinking: '分析中',
  planning: '规划中',
  warning: '检测到冲突',
  confirm: '已完成',
}

interface BubbleItem { scene: NavScene; msg: string; holdMs: number }

export const useNavBotStore = defineStore('navBot', () => {
  const scene = ref<NavScene>('idle')
  const message = ref('')
  const visible = ref(false)
  let holdTimer: ReturnType<typeof setTimeout> | null = null
  const queue: BubbleItem[] = []

  const label = computed(() => SCENE_LABEL[scene.value] || '待机')

  /** 清除自动回待机的计时器 */
  function clearHold() {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null }
  }

  /** 当前气泡播完：回待机并尝试播放下一条排队消息 */
  function finishCurrent() {
    clearHold()
    scene.value = 'idle'
    visible.value = false
    message.value = ''
    const next = queue.shift()
    if (next) show(next)
  }

  /** 立即播放一条消息（内部） */
  function show(item: BubbleItem) {
    clearHold()
    scene.value = item.scene
    message.value = item.msg
    visible.value = true
    // idle 场景固定短驻留；其余场景 holdMs<=0 时给 60s 兜底，防止异常路径下队列永久堵塞
    const hold = item.scene === 'idle' ? (item.holdMs > 0 ? item.holdMs : 4000)
                                       : (item.holdMs > 0 ? item.holdMs : 60000)
    if (hold > 0) holdTimer = setTimeout(finishCurrent, hold)
  }

  /**
   * 切换场景（队列版）。
   * @param s 场景
   * @param msg 旁白文案（显示在机器人气泡里）
   * @param holdMs 多少毫秒后自动回待机；<=0 表示常驻直到下次调用
   *
   * 兼容旧调用语义：无消息的场景切换（如 thinking 常驻）立即生效并清空队列；
   * 带消息时：warning 插队打断，其余排队播放。
   */
  function setScene(s: NavScene, msg = '', holdMs = 6000) {
    if (!msg) {
      clearHold()
      queue.length = 0
      scene.value = s
      message.value = ''
      visible.value = false
      if (s !== 'idle' && holdMs > 0) holdTimer = setTimeout(finishCurrent, holdMs)
      return
    }
    const item: BubbleItem = { scene: s, msg, holdMs }
    if (s === 'warning') { queue.length = 0; show(item); return }
    if (visible.value) {
      queue.push(item)
      while (queue.length > 3) queue.shift()
      return
    }
    show(item)
  }

  /** 只更新旁白，不改变场景（同场景换文案：立即替换当前气泡） */
  function say(msg: string, holdMs = 5000) {
    if (!msg) return
    show({ scene: scene.value === 'idle' ? 'navigating' : scene.value, msg, holdMs })
  }

  /**
   * 免打扰轻气泡：仅在机器人空闲时显示（正在播重要消息则直接丢弃），
   * 用于筛选/翻页/全局兜底等高频低价值事件，避免气泡刷屏。
   */
  function soft(msg: string, holdMs = 3500) {
    if (!msg || visible.value || queue.length) return
    show({ scene: 'idle', msg, holdMs })
  }

  /** 语义化事件入口：页面动作成功后调用，文案由 botNarration 登记表提供 */
  function react(key: string, params?: Record<string, any>) {
    // 延迟 import 避免循环依赖（botNarration 不反向依赖本 store）
    import('@/utils/botNarration').then(({ narrate }) => narrate(key, params))
  }

  /** 立即回待机（清空队列） */
  function reset() {
    clearHold()
    queue.length = 0
    scene.value = 'idle'
    message.value = ''
    visible.value = false
  }

  return { scene, message, visible, label, setScene, say, soft, react, reset }
})