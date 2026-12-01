/**
 * 毕业设计模块准入：只有「大四学期」才开放，其它学期菜单隐藏、路由与接口都不可进入。
 *
 * 口径与后端 RoleInterceptor / GraduationService.currentSemesterNo 完全一致：
 *  - 普通本科四年制：第 7 学期（大四上）起开放；
 *  - 专升本两年制：第 3 学期起开放（utils/semester.ts 把第 3 学期映射为「大四上」，
 *    后端 currentSemesterNo 对专升本封顶 4）。
 *
 * offset 由管理员「推进学期」写入 system_config.semester_offset，前端缓存到 localStorage，
 * 每次进入主布局刷新；缓存缺失时按 0 处理，后端仍会做最终校验。
 */

import { ref } from 'vue'

const OFFSET_KEY = 'zhixue_semester_offset'

function readOffset(): number {
  try {
    const n = Number(localStorage.getItem(OFFSET_KEY) || 0)
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  } catch { return 0 }
}

/** 响应式学期偏移：配置加载后同步更新，主布局菜单 computed 会随之重算 */
export const semesterOffset = ref(readOffset())

export function getSemesterOffset(): number { return semesterOffset.value }

export function cacheSemesterOffset(n: number | null | undefined) {
  const v = Number(n) > 0 ? Math.floor(Number(n)) : 0
  semesterOffset.value = v
  try { localStorage.setItem(OFFSET_KEY, String(v)) } catch { /* ignore */ }
}

let offsetPromise: Promise<void> | null = null
/** 路由守卫首次进入毕设页时等待配置加载，避免默认值 0 误拦大四学生 */
export function ensureSemesterOffset(): Promise<void> {
  if (offsetPromise) return offsetPromise
  offsetPromise = fetch('/api/system/config')
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      const v = d?.data?.semesterOffset ?? d?.semesterOffset
      if (v != null) cacheSemesterOffset(v)
    })
    .catch(() => { /* 拉取失败沿用本地缓存，后端仍做最终校验 */ })
    .finally(() => { offsetPromise = null })
  return offsetPromise
}

/** 学生当前学期序（与后端 GraduationService.currentSemesterNo 同公式） */
export function studentSemesterNo(user?: any): number {
  const grade = Number(user?.grade)
  if (!grade || grade < 2000) return 1
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth() + 1
  let sem: number
  if (m >= 8) sem = (y - grade) * 2 + 1
  else if (m === 1) sem = (y - grade) * 2 - 1
  else sem = (y - grade) * 2
  sem = Math.max(1, sem + getSemesterOffset())
  const isZsb = String(user?.major || '').includes('专升本')
  return isZsb ? Math.min(4, sem) : sem
}

/** 是否专升本 */
export function isZsbStudent(user?: any): boolean {
  return String(user?.major || '').includes('专升本')
}

/** 学生是否处于可开放毕业设计模块的学期 */
export function isGraduationProjectOpen(user?: any): boolean {
  if (!user || user.role !== 'student') return true   // 教师/管理员端保留，用于指导大四学生
  const sem = studentSemesterNo(user)
  return sem >= (isZsbStudent(user) ? 3 : 7)
}

/** 给用户看的说明文案 */
export function graduationClosedReason(user?: any): string {
  const sem = studentSemesterNo(user)
  return `毕业设计模块仅在大四学期开放，你目前处于第 ${sem} 学期`
}
