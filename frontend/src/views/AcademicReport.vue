<template>
  <div class="page-wrap report-page liquid">
    <div class="rp-head">
      <div class="rp-head-left">
        <div class="rp-eyebrow" v-html="icon('sparkles') + ' ' + t('AI 学业诊断')" />
        <h1>{{ t('AI 学业报告') }}</h1>
        <p>{{ t('把 GPA、专业排名、毕业进度与选课积分合成一份可回看的诊断报告') }}</p>
      </div>
      <div class="rp-actions">
        <button class="btn btn-primary" :disabled="generating" @click="generate">
          <span v-html="icon('sparkles')" />
          {{ generating ? t('正在生成…') : (report ? t('重新生成') : t('生成学业报告')) }}
        </button>
        <button v-if="report" class="btn btn-ghost" @click="downloadMd">
          <span v-html="icon('download')" /> {{ t('下载 Markdown') }}
        </button>
        <button v-if="report" class="btn btn-ghost" @click="printReport">
          <span v-html="icon('file-text')" /> {{ t('打印') }}
        </button>
      </div>
    </div>

    <div v-if="generating" class="rp-loading">
      <div class="rp-loading-orbit"><span v-html="icon('sparkles')" /></div>
      <div>
        <b>{{ t('正在汇总你的学业数据…') }}</b>
        <p>{{ t('GPA 与排名 → 毕业进度 → 本学期选课 → AI 撰写诊断') }}</p>
      </div>
    </div>
    <div v-if="error" class="rp-error" @click="error = ''">
      <span v-html="icon('alert-triangle')" /> {{ error }}
    </div>

    <template v-if="report">
      <div class="rp-meta">
        <span class="rp-source" :class="report.source === 'ai' ? 'ai' : 'rule'">
          {{ report.source === 'ai' ? t('AI 生成') : t('规则版报告') }}
        </span>
        <span><span v-html="icon('clock')" /> {{ report.generatedAt || report.createdAt }}</span>
        <span><span v-html="icon('cpu')" /> {{ report.modelLabel || t('自动级联') }}</span>
        <span class="rp-title-tail">{{ report.title }}</span>
      </div>
      <div v-if="report.warning" class="rp-warning">
        <span v-html="icon('alert-triangle')" /> {{ report.warning }}
      </div>

      <div class="rp-kpis">
        <div class="kpi-card">
          <span class="kpi-label" v-html="icon('award') + ' ' + t('加权 GPA')" />
          <b class="kpi-value">{{ gpa.value }}</b>
          <span class="kpi-sub">{{ t('修读 {n} 门 · {c} 学分', { n: gpa.courseCount || 0, c: gpa.totalCredit || 0 }) }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label" v-html="icon('target') + ' ' + t('专业排名')" />
          <b class="kpi-value">{{ ranking.total ? ranking.rank : '—' }}<small v-if="ranking.total"> / {{ ranking.total }}</small></b>
          <span class="kpi-sub">{{ !ranking.total ? t('暂无同专业数据') : (ranking.rank === 1 ? t('专业第一名') : t('超过同专业 {n}% 同学', { n: Math.max(1, 100 - (ranking.percentile || 0)) })) }}</span>
        </div>
        <div class="kpi-card accent">
          <span class="kpi-label" v-html="icon('check-circle') + ' ' + t('毕业进度')" />
          <b class="kpi-value">{{ graduation.percent }}<small>%</small></b>
          <div class="kpi-track"><i :style="{ width: Math.min(100, graduation.percent || 0) + '%' }" /></div>
          <span class="kpi-sub">{{ graduation.earned }} / {{ graduation.required }} {{ t('学分') }}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label" v-html="icon('alert-circle') + ' ' + t('毕业学分缺口')" />
          <b class="kpi-value" :class="{ ok: !graduation.gap }">{{ graduation.gap }}</b>
          <span class="kpi-sub">{{ graduation.gap ? t('按分类补齐，不可跨类抵扣') : t('已全部达标') }}</span>
        </div>
      </div>

      <div class="section rp-summary">
        <div class="section-header">
          <div class="section-title" v-html="icon('file-text') + ' ' + t('总体评价')" />
          <span class="rp-sum-tip">{{ t('基于当前数据快照生成，数值与毕业审核、成绩档案同源') }}</span>
        </div>
        <p class="rp-summary-text">{{ report.summary }}</p>
      </div>

      <div class="rp-body" :style="{ '--side-span': Math.max(1, sections.length), '--last-row': Math.max(2, sections.length + 1) }">
        <div class="rp-main">
          <div v-for="(sec, i) in sections" :key="i" class="section rp-section">
            <div class="section-header">
              <div class="section-title" v-html="icon(['award', 'target', 'sparkles'][i] || 'file-text') + ' ' + sec.heading" />
            </div>
            <ul class="rp-bullets">
              <li v-for="(b, j) in bulletList(sec)" :key="j">{{ b }}</li>
            </ul>
          </div>
          <div class="section rp-section rp-todo">
            <div class="section-header">
              <div class="section-title" v-html="icon('check-circle') + ' ' + t('行动清单')" />
            </div>
            <ol class="rp-steps">
              <li v-for="(s, i) in suggestions" :key="i"><span>{{ i + 1 }}</span>{{ s }}</li>
            </ol>
          </div>
        </div>

        <aside class="rp-side">
          <div class="section rp-side-card">
            <div class="section-header">
              <div class="section-title" v-html="icon('alert-triangle') + ' ' + t('重点提醒')" />
              <span class="rp-side-count">{{ highlights.length }}</span>
            </div>
            <div v-for="(h, i) in highlights" :key="i" class="rp-risk" :class="h.level || 'low'">
              <b>{{ h.title }}</b>
              <p>{{ h.detail }}</p>
            </div>
            <div v-if="!highlights.length" class="rp-none">{{ t('暂无重点提醒') }}</div>
          </div>
          <div class="section rp-side-card">
            <div class="section-header">
              <div class="section-title" v-html="icon('clock') + ' ' + t('历史报告')" />
            </div>
            <div class="rp-history">
              <button v-for="h in history" :key="h.reportId" class="rp-hist-item"
                :class="{ on: h.reportId === report.reportId }" @click="load(h.reportId)">
                <span class="hist-date">{{ h.createdAt }}</span>
                <span class="hist-title">{{ h.title }}</span>
                <span class="hist-src">{{ h.source === 'ai' ? t('AI') : t('规则') }}</span>
                <span class="hist-del" :title="t('删除')" @click.stop="remove(h.reportId)">
                  <span v-html="icon('trash')" />
                </span>
              </button>
              <div v-if="!history.length" class="rp-none">{{ t('还没有历史报告') }}</div>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <div v-else-if="!generating" class="rp-empty">
      <div class="rp-empty-icon" v-html="icon('sparkles')" />
      <b>{{ t('生成第一份学业报告') }}</b>
      <p>{{ t('系统会读取你的成绩、专业排名、毕业进度与本学期选课，交给 AI 写成一份结构化诊断。') }}</p>
      <button class="btn btn-primary" @click="generate">{{ t('立即生成') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import http from '@/api'
import { narrate, narrateSoft } from '@/utils/botNarration'
import { useNavBotStore } from '@/stores/navBot'
import { t } from '@/i18n'

const navBot = useNavBotStore()

const icon = (n: string) => `<svg class="icon"><use href="#i-${n}"/></svg>`

const report = ref<any>(null)
const history = ref<any[]>([])
const router = useRouter()
const generating = ref(false)
const error = ref('')

const snapshot = computed<Record<string, any>>(() => report.value?.snapshot || {})
const gpa = computed<Record<string, any>>(() => snapshot.value.gpa || {})
const ranking = computed<Record<string, any>>(() => snapshot.value.ranking || {})
const graduation = computed<Record<string, any>>(() => snapshot.value.graduation || {})
const sections = computed<any[]>(() => report.value?.sections || [])
const highlights = computed<any[]>(() => report.value?.highlights || [])
const suggestions = computed<string[]>(() => report.value?.suggestions || [])

/** 把报告快照里的真实数字交给机器人播报，禁止在前端心算或编造 */
function reportParams(): Record<string, any> {
  const s = report.value?.snapshot || {}
  const g = s.gpa || {}, r = s.ranking || {}, gd = s.graduation || {}
  return {
    gpa: g.value ?? '—',
    rank: r.rank || '—',
    total: r.total || '—',
    pct: r.percentile ?? '—',
    percent: gd.percent ?? '—',
    earned: gd.earned ?? '—',
    required: gd.required ?? '—',
    gap: gd.gap ?? 0,
  }
}

function bulletList(sec: any): string[] {
  const b = sec?.bullets
  return Array.isArray(b) ? b.map((x: any) => String(x)) : []
}

async function loadHistory() {
  try {
    const r: any = await http.get('/ai-report/history')
    history.value = r?.data || []
  } catch { history.value = [] }
}

async function loadLatest() {
  try {
    const r: any = await http.get('/ai-report/latest')
    if (r?.data) {
      report.value = r.data
      // 进页面就把已有报告的关键数字读出来；soft 只在机器人空闲时播，不打断别的动作
      narrateSoft('report.generated', reportParams())
    }
  } catch (e: any) {
    error.value = e?.message || t('报告加载失败')
  } finally {
    await loadHistory()
  }
}

async function load(id: number) {
  try {
    const r: any = await http.get(`/ai-report/${id}`)
    if (r?.data) {
      report.value = r.data
      narrateSoft('report.generated', reportParams())
      ElMessage.success(t('已切换到该报告'))
    }
  } catch (e: any) { error.value = e?.message || t('加载失败') }
}

async function generate() {
  if (generating.value) return
  generating.value = true
  error.value = ''
  const startPath = router.currentRoute.value.path
  navBot.reset()   // 清掉上一轮可能残留的常驻气泡和堵塞的队列
  narrate('report.generating')
  try {
    const r: any = await http.post('/ai-report/generate', { channel: '', model: '' }, { silentBot: true })
    report.value = r?.data || report.value
    await loadHistory()
    // 生成期间用户可能已切页：此时路由 watch 已 reset 过，不能再把报告气泡播到新页面
    if (router.currentRoute.value.path !== startPath) return
    // 关键：generating 是常驻气泡，不 reset 的话「已生成」会永远堵在队列里播不出来
    navBot.reset()
    narrate('report.generated', reportParams())
    if (report.value?.source === 'template' && report.value?.warning) {
      ElMessage.warning(report.value.warning)
    } else {
      ElMessage.success(t('学业报告已生成'))
    }
  } catch (e: any) {
    error.value = e?.message || t('报告生成失败')
    if (router.currentRoute.value.path !== startPath) return
    navBot.reset()
    narrate('report.failed')
  } finally {
    generating.value = false
  }
}

async function remove(id: number) {
  try {
    await ElMessageBox.confirm(t('确定删除这份报告吗？'), t('提示'), { type: 'warning' })
    await http.delete(`/ai-report/${id}`)
    if (report.value?.reportId === id) report.value = null
    await loadHistory()
    if (!report.value) await loadLatest()
    ElMessage.success(t('报告已删除'))
  } catch (e: any) {
    if (e !== 'cancel' && e !== 'close') error.value = e?.message || t('删除失败')
  }
}

function markdown(): string {
  const r = report.value
  if (!r) return ''
  const lines: string[] = [`# ${r.title || t('学业诊断报告')}`, '']
  lines.push(`> ${t('生成时间')}：${r.generatedAt || r.createdAt || ''} · ${t('模型')}：${r.modelLabel || t('自动级联')}`)
  if (r.warning) lines.push('', `> ${r.warning}`)
  lines.push('', '## ' + t('总体评价'), '', String(r.summary || ''), '', '## ' + t('重点提醒'), '')
  for (const h of highlights.value) lines.push(`- **${h.title}**：${h.detail}`)
  for (const sec of sections.value) {
    lines.push('', `## ${sec.heading}`, '')
    for (const b of bulletList(sec)) lines.push(`- ${b}`)
  }
  lines.push('', '## ' + t('行动清单'), '')
  suggestions.value.forEach((s, i) => lines.push(`${i + 1}. ${s}`))
  return lines.join('\n')
}

function downloadMd() {
  const blob = new Blob([markdown()], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `学业诊断报告-${new Date().toISOString().slice(0, 10)}.md`
  a.click()
  URL.revokeObjectURL(url)
}

function printReport() { window.print() }

onMounted(loadLatest)
</script>

<style scoped>
.report-page { max-width: 1380px; margin: 0 auto; padding: 30px 34px 180px; }
.rp-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 24px; flex-wrap: wrap; }
.rp-eyebrow { display: flex; align-items: center; gap: 6px; color: var(--primary); font-size: 11px; letter-spacing: .2em; text-transform: uppercase; font-weight: 600; }
.rp-head h1 { margin: 9px 0 7px; font-size: 30px; font-weight: 650; letter-spacing: -.02em; color: var(--text); }
.rp-head p { margin: 0; color: var(--text-light); font-size: 13px; line-height: 1.7; }
.rp-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.btn :deep(.icon), .rp-eyebrow :deep(.icon), .section-title :deep(.icon),
.kpi-label :deep(.icon),
.rp-meta :deep(.icon), .rp-error :deep(.icon), .rp-warning :deep(.icon),
.rp-summary :deep(.icon), .rp-section :deep(.icon), .rp-side-card :deep(.icon) {
  width: 15px; height: 15px; vertical-align: -2px; margin-right: 6px;
  fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
}
.rp-summary .section-title, .rp-section .section-title, .rp-side-card .section-title { margin-right: auto !important; }
.section-title { flex: none !important; white-space: nowrap;
  display: flex !important; align-items: center !important; justify-content: flex-start !important;
  gap: 7px; text-align: left !important; font-size: 16px; }
.section-header { flex-wrap: wrap; row-gap: 6px; }
.section-title :deep(.icon) { margin-right: 0 !important; flex: 0 0 auto; color: var(--primary); }
.section-title :deep(svg) { width: 15px; height: 15px; flex: 0 0 auto; }

.rp-loading { display: flex; align-items: center; gap: 18px; padding: 26px 28px; margin-bottom: 20px;
  border: 1px solid color-mix(in srgb, var(--primary) 32%, transparent); border-radius: 16px;
  background: color-mix(in srgb, var(--primary) 8%, var(--card)); }
.rp-loading-orbit { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center;
  background: var(--primary-bg); color: var(--primary); animation: rp-spin 2.4s linear infinite; }
.rp-loading-orbit :deep(.icon) { width: 22px; height: 22px; }
.rp-loading b { font-size: 14px; color: var(--text); }
.rp-loading p { margin: 4px 0 0; font-size: 12px; color: var(--text-light); }
@keyframes rp-spin { to { transform: rotate(360deg); } }
.rp-error { display: flex; align-items: center; gap: 6px; padding: 12px 16px; margin-bottom: 16px; cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--danger, #ef4444) 35%, transparent); border-radius: 10px;
  background: color-mix(in srgb, var(--danger, #ef4444) 8%, var(--card)); color: var(--danger, #ef4444); font-size: 13px; }

.rp-meta { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 16px; font-size: 12px; color: var(--text-light); }
.rp-source { padding: 4px 10px; border-radius: 999px; font-weight: 600; }
.rp-source.ai { background: var(--primary-bg); color: var(--primary); }
.rp-source.rule { background: rgba(245,158,11,.14); color: #b45309; }
.rp-title-tail { margin-left: auto; }
.rp-warning { margin-bottom: 16px; padding: 10px 14px; font-size: 12px; border-radius: 10px;
  background: rgba(245,158,11,.12); color: #b45309; border: 1px solid rgba(245,158,11,.28); }

.rp-kpis { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 14px; margin-bottom: 24px; align-items: stretch; }
.kpi-card { position: relative; padding: 18px 20px 17px; border-radius: 16px; border: 1px solid var(--border);
  background: linear-gradient(160deg, color-mix(in srgb, var(--card) 92%, var(--primary) 4%), var(--card));
  display: grid; grid-template-rows: auto auto 18px auto; align-content: start; row-gap: 6px;
  min-height: 152px; overflow: hidden; transition: transform .2s, border-color .2s; }
.kpi-card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--primary) 42%, transparent); }
.kpi-card::after { content:''; position:absolute; right:-22px; top:-22px; width:90px; height:90px; border-radius:50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--primary) 12%, transparent), transparent 70%); pointer-events:none; }
.kpi-card:not(.accent)::before { content:''; grid-row: 3; align-self: center; height: 5px; }
.kpi-card.accent { border-color: color-mix(in srgb, var(--primary) 38%, transparent);
  background: color-mix(in srgb, var(--primary) 7%, var(--card)); }
.kpi-label { grid-row: 1; display: flex; align-items: center; gap: 7px; font-size: 11px; letter-spacing: .14em; color: var(--text-light); }
.kpi-label :deep(.icon) { width: 14px; height: 14px; flex: 0 0 auto; color: var(--primary); }
.kpi-value { grid-row: 2; font-size: 34px; line-height: 1.05; color: var(--text); font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.kpi-value small { font-size: 14px; font-weight: 400; color: var(--text-light); }
.kpi-value.ok { color: var(--primary); }
.kpi-sub { grid-row: 4; align-self: end; font-size: 11.5px; color: var(--text-light); line-height: 1.5; }
.kpi-track { grid-row: 3; align-self: center; height: 5px; border-radius: 999px; background: var(--border); overflow: hidden; margin: 0; }
.kpi-track i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--primary-dark), var(--primary-light)); }

.rp-summary { padding: 20px 24px; border-radius: 16px; border: 1px solid var(--border); background: var(--card); }
.rp-summary .section-header { margin-bottom: 12px; }
.rp-sum-tip { font-size: 12px; color: var(--text-light); }
.rp-summary-text { margin: 0; font-size: 15px; line-height: 1.95; color: var(--text); letter-spacing: .01em; }
.rp-body { display: grid; grid-template-columns: minmax(0, 1fr) 320px; grid-auto-rows: auto;
  gap: 18px 20px; margin-top: 20px; align-items: stretch; }
.rp-main, .rp-side { display: contents; }
.rp-main > * { grid-column: 1; min-width: 0; }
.rp-side > .rp-side-card:first-child { grid-column: 2; grid-row: 1 / span var(--side-span, 3); }
.rp-side > .rp-side-card:last-child { grid-column: 2; grid-row: var(--last-row, 4); }
.rp-section { padding: 20px 24px; border-radius: 16px; border: 1px solid var(--border); background: var(--card); }
.rp-section .section-header { margin-bottom: 12px; }
.rp-bullets { margin: 0; padding-left: 20px; }
.rp-bullets li { font-size: 13.5px; line-height: 1.95; color: var(--text); }
.rp-bullets li::marker { color: var(--primary); }
.rp-todo { background: color-mix(in srgb, var(--primary) 6%, var(--card)); border-color: color-mix(in srgb, var(--primary) 28%, transparent); }
.rp-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.rp-steps li { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; line-height: 1.6; color: var(--text); }
.rp-steps li span { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  background: var(--primary); color: #fff; font-size: 11px; }
.rp-side-card { padding: 18px 18px 20px; border-radius: 16px; border: 1px solid var(--border); background: var(--card); }
.rp-side-card .section-header { margin-bottom: 12px; }
.rp-side-count { margin-left: auto; font-size: 12px; color: var(--text-light); }
.rp-risk { padding: 11px 13px; border-radius: 10px; border-left: 3px solid var(--primary);
  background: var(--bg); margin-bottom: 9px; }
.rp-risk.high { border-left-color: #ef4444; } .rp-risk.medium { border-left-color: #f59e0b; }
.rp-risk.low { border-left-color: #38bdf8; } .rp-risk.ok { border-left-color: var(--primary); }
.rp-risk b { font-size: 13px; color: var(--text); }
.rp-risk p { margin: 4px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-light); }
.rp-history { display: grid; gap: 6px; }
.rp-hist-item { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 2px 8px; text-align: left; cursor: pointer;
  padding: 9px 10px; border-radius: 9px; border: 1px solid transparent; background: var(--bg); color: var(--text); }
.rp-hist-item:hover, .rp-hist-item.on { border-color: var(--primary); background: var(--primary-bg); }
.hist-date { grid-column: 1; grid-row: 1; font-size: 11px; color: var(--text-light); }
.hist-src { grid-column: 2; grid-row: 1; font-size: 11px; color: var(--primary); }
.hist-title { grid-column: 1 / -1; grid-row: 2; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hist-del { grid-column: 3; grid-row: 1; justify-self: end; color: var(--text-light); }
.hist-del:hover { color: #ef4444; }
.hist-del :deep(.icon) { width: 14px; height: 14px; }
.rp-none { font-size: 12px; color: var(--text-light); padding: 12px 0; }

.rp-empty { margin-top: 30px; padding: 64px 24px; text-align: center; border-radius: 18px;
  border: 1px dashed color-mix(in srgb, var(--primary) 38%, transparent); background: var(--card); }
.rp-empty-icon { width: 60px; height: 60px; margin: 0 auto 16px; border-radius: 50%; display: grid; place-items: center;
  background: var(--primary-bg); color: var(--primary); }
.rp-empty-icon :deep(.icon) { width: 28px; height: 28px; }
.rp-empty b { display: block; font-size: 17px; color: var(--text); }
.rp-empty p { margin: 8px auto 20px; max-width: 520px; font-size: 13px; line-height: 1.7; color: var(--text-light); }

@media (max-width: 1100px) {
  .rp-kpis { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .rp-body { grid-template-columns: 1fr; }
  .rp-main > *, .rp-side > * { grid-column: auto !important; grid-row: auto !important; }
}
@media (max-width: 640px) {
  .report-page { padding: 18px 14px 140px; }
  .rp-kpis { grid-template-columns: 1fr; }
}
@media print {
  .rp-head .rp-actions, .rp-side, .rp-side-card, .rp-loading, .rp-error, .rp-warning { display: none !important; }
  .report-page { padding: 0; }
  .rp-kpis, .rp-summary, .rp-section { break-inside: avoid; }
  body, .report-page, .rp-kpis, .rp-summary, .rp-section { background: #fff !important; color: #111 !important; }
}
</style>
