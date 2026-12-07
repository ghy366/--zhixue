/**
 * 3D 数字孪生 · 实时节次解析
 *
 * 口径唯一来源：classSchedule.ts 的 TEACHING_PERIODS（与课表网格、后端冲突检测一致）。
 * 与沙盘内 parseHeatSlots 的“按课程起始时间归节次”不同：这里判断的是“现在正在上哪一节”，
 * 所以必须用精确上下课窗口 [from, to)，课间/午休/课后单独标注。
 *
 * 周末不特殊清空：数据库存在周六/周日课程，isWeekend 只用于文案提示。
 */

import { TEACHING_PERIODS } from './classSchedule'

export type LiveState = 'in-class' | 'break' | 'before-first' | 'after-last'

export interface LiveSlot {
  /** 1=周一 ... 7=周日 */
  day: number
  /** '1-2' | '3-4' | '5-6' | '7-8' | '9-10' */
  period: string
  state: LiveState
  /** 直接可展示的中文文案 */
  label: string
  isWeekend: boolean
  /** 课间/课前时指向下一节 */
  nextPeriod?: string
}

const DAY_CN = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日']

function toMinutes(hhmm: string): number {
  const [h, m] = String(hhmm).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

const WINDOWS = TEACHING_PERIODS.map(p => ({
  key: p.key,
  from: toMinutes(p.from),
  to: toMinutes(p.to),
}))

const FIRST = WINDOWS[0]
const LAST = WINDOWS[WINDOWS.length - 1]

/** 当前时刻 → 实时节次（纯函数，可 Node 直接测试） */
export function resolveCurrentSlot(now: Date = new Date()): LiveSlot {
  const d = now instanceof Date && !isNaN(now.getTime()) ? now : new Date()
  const jsDay = d.getDay() // 0=周日
  const day = jsDay === 0 ? 7 : jsDay
  const isWeekend = day >= 6
  const dayCn = DAY_CN[day]
  const minutes = d.getHours() * 60 + d.getMinutes()

  // 上课中
  for (const w of WINDOWS) {
    if (minutes >= w.from && minutes < w.to) {
      return { day, period: w.key, state: 'in-class', label: `${dayCn} 第${w.key}节 上课中`, isWeekend }
    }
  }
  // 今日首节前
  if (minutes < FIRST.from) {
    return {
      day, period: FIRST.key, state: 'before-first',
      label: `${dayCn} 首节 ${TEACHING_PERIODS[0].from} 开始`, isWeekend, nextPeriod: FIRST.key,
    }
  }
  // 今日课程结束
  if (minutes >= LAST.to) {
    return { day, period: LAST.key, state: 'after-last', label: `${dayCn} 今日课程已结束`, isWeekend }
  }
  // 课间 / 午休 / 晚餐：归到下一节
  for (let i = 0; i < WINDOWS.length - 1; i++) {
    if (minutes >= WINDOWS[i].to && minutes < WINDOWS[i + 1].from) {
      const next = WINDOWS[i + 1].key
      return { day, period: next, state: 'break', label: `${dayCn} 课间 · 下节 ${next}`, isWeekend, nextPeriod: next }
    }
  }
  return { day, period: LAST.key, state: 'after-last', label: `${dayCn} 今日课程已结束`, isWeekend }
}

/** 用于比较“节次是否变化”的键 */
export function slotKey(slot: Pick<LiveSlot, 'day' | 'period'>): string {
  return `${slot.day}-${slot.period}`
}
