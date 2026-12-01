import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'
import { useNavBotStore } from '@/stores/navBot'
import { t } from '@/i18n'

const http = axios.create({
  baseURL: '/api',
  timeout: 30000  // AI 对话可能耗时较长，给 30s
})

http.interceptors.request.use((config) => {
  const auth = useAuthStore()
  if (auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`
  }
  return config
})

/* ===== 时空导航员全局兜底 =====
 * 页面已用 botNarration.narrate() 精细播报的动作，请求上打 silentBot 标记避免重复；
 * 未标记的写操作失败 → warning 插队播报（失败也要有回应）；
 * 未标记的写操作成功 → soft 轻气泡（只在机器人空闲时出现，不抢精细文案的戏）。 */
declare module 'axios' {
  export interface AxiosRequestConfig { silentBot?: boolean }
}

/** 机器人是否可播报（登录页无机器人 / Chat 页小机器人隐藏） */
function botSpeakable(): boolean {
  const p = router.currentRoute.value.path
  return !p.startsWith('/login') && !p.startsWith('/chat')
}

/** 写操作才兜底；AI 对话/探针/模拟等高频或已有专属反馈的接口跳过 */
const BOT_SKIP = /^\/(ai\/|auth\/|enrollments\/simulate|announcements\/\d+\/read)/
function isWrite(cfg: any): boolean {
  const m = (cfg?.method || '').toLowerCase()
  if (m !== 'post' && m !== 'put' && m !== 'delete') return false
  const url: string = cfg?.url || ''
  return !BOT_SKIP.test(url)
}

http.interceptors.response.use(
  (res) => {
    const data = res.data
    // 后端统一返回 { success, message, data }
    if (data && typeof data.success === 'boolean') {
      if (!data.success) {
        const msg = data.message || '请求失败'
        // 后端重启会清空内存 SessionStore，旧 token 会返回"登录已过期" → 清理并回登录页
        if (msg.includes('登录已过期') || msg.includes('未登录') || msg.includes('请重新登录')) {
          const auth = useAuthStore()
          auth.logout()
          if (router.currentRoute.value.path !== '/login') router.push('/login')
        } else if (isWrite(res.config) && !res.config.silentBot && botSpeakable()) {
          useNavBotStore().setScene('warning', t('这步没成功：{reason}。稍后再试一次，或让我帮你看看哪里卡住了。', { reason: msg }), 7000)
        }
        return Promise.reject(new Error(msg))
      }
      // 成功兜底：轻气泡（页面若随后 narrate 精细文案，soft 已让位不会覆盖）
      if (isWrite(res.config) && !res.config.silentBot && botSpeakable() && data.message) {
        useNavBotStore().soft(String(data.message), 3000)
      }
      return data // 返回整个 ApiResponse { success, message, data }
    }
    return data
  },
  (err) => {
    // 后端未启动 / Vite 代理连不上时，给可操作的提示，而不是笼统的 Network Error / 登录失败
    const st = err.response?.status
    if (!err.response || st === 502 || st === 503 || st === 504) {
      if (isWrite(err.config) && !err.config?.silentBot && botSpeakable()) {
        useNavBotStore().setScene('warning', t('后端服务暂时连不上，刚才的操作没有生效。等它恢复我陪你重试。'), 7000)
      }
      return Promise.reject(new Error('后端服务不可用，请先启动 Spring Boot（端口 8080）'))
    }
    if (err.response?.status === 401) {
      const auth = useAuthStore()
      auth.logout()
      router.push('/login')
    }
    // 403 = 后端统一鉴权拦截器拒绝（角色不匹配）：透出后端的具体提示，不跳登录页
    if (err.response?.status === 403) {
      const msg = err.response?.data?.message || '权限不足'
      if (isWrite(err.config) && !err.config?.silentBot && botSpeakable()) {
        useNavBotStore().setScene('warning', t('这个操作被权限拦下了：{reason}。需要的话找管理员开通。', { reason: msg }), 7000)
      }
      return Promise.reject(new Error(msg))
    }
    if (isWrite(err.config) && !err.config?.silentBot && botSpeakable()) {
      const msg = err.response?.data?.message || err.message || t('网络异常')
      useNavBotStore().setScene('warning', t('这步没成功：{reason}。数据没有变动，稍后再试一次。', { reason: msg }), 7000)
    }
    return Promise.reject(err)
  }
)

export default http