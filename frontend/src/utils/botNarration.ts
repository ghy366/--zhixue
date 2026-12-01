/**
 * 「时空导航员」页面动作旁白登记表。
 *
 * 仿后端 AiPageCatalogService 的思路：按「页面.动作」登记场景 + 文案模板，
 * 页面在接口成功回调里调 narrate('intents.submit', { ...真实数据 })，
 * 机器人按 navBot 队列逐条播报——做到每个页面、每个按钮句句有回应。
 *
 * 约定：
 * - 模板走 t()（中文即 key），英文在 i18n/dicts/bot.ts；
 * - 占位符只填接口返回的真实数据，禁止心算编造；
 * - 失败分支由 api/index.ts 的 axios 拦截器统一兜底，这里只登记成功/主动取消分支；
 * - 挂科等敏感场景用 planning/confirm（暖色），不用 warning 放大焦虑。
 */
import { t } from '@/i18n'
import router from '@/router'
import { useNavBotStore, type NavScene } from '@/stores/navBot'

export interface NarrationEntry {
  scene: NavScene
  /** 文案模板（中文即 i18n key），或按参数动态选模板 */
  text: string | ((p: Record<string, any>) => string)
  holdMs?: number
}

/** 播报节流：同一 key 在窗口期内只播一次（防连点刷屏） */
const lastFire: Record<string, number> = {}
const THROTTLE_MS = 1200

/** 当前是否允许机器人说话：登录页无机器人；Chat 页小机器人隐藏，避免对空气说话 */
function botAvailable(): boolean {
  const path = router.currentRoute.value.path
  return !path.startsWith('/login') && !path.startsWith('/chat')
}

/** 语义化播报入口：页面动作成功后调用 */
export function narrate(key: string, params: Record<string, any> = {}) {
  const entry = REGISTRY[key]
  if (!entry || !botAvailable()) return
  const now = Date.now()
  if (lastFire[key] && now - lastFire[key] < THROTTLE_MS) return
  lastFire[key] = now
  const raw = typeof entry.text === 'function' ? entry.text(params) : entry.text
  const msg = t(raw, params)
  useNavBotStore().setScene(entry.scene, msg, entry.holdMs ?? 6000)
}

/** 免打扰轻播报：仅空闲时显示（筛选/翻页等高频动作） */
export function narrateSoft(key: string, params: Record<string, any> = {}) {
  const entry = REGISTRY[key]
  if (!entry || !botAvailable()) return
  const now = Date.now()
  if (lastFire[key] && now - lastFire[key] < THROTTLE_MS) return
  lastFire[key] = now
  const raw = typeof entry.text === 'function' ? entry.text(params) : entry.text
  useNavBotStore().soft(t(raw, params), entry.holdMs ?? 3500)
}

// ===================== 登记表 =====================
const REGISTRY: Record<string, NarrationEntry> = {

  // ===== 学生：选课意向 Intents =====
  'intents.adjust': { scene: 'planning', text: '《{course}》意向已调到 {points} 分，剩余 {remaining} 分可分配。开放前分数随时能改，我帮你记着。' },
  'intents.remove': { scene: 'idle', text: '已把《{course}》移出意向，分数退回池子。还有 {remaining} 分可以押给更想要的课。', holdMs: 4500 },
  'intents.clear': { scene: 'idle', text: '意向单已清空，{pool} 分全部回到池子。想好了随时重新收藏，我都在。', holdMs: 4500 },
  'intents.submit': { scene: 'confirm', text: '已提交 {n} 门课程意向，共投入 {points} 分。选课一开放我提醒你一键转正式，竞争激烈的课记得留保底。' },

  // ===== 学生：课程目录 CourseList =====
  'courses.intentAdd': { scene: 'confirm', text: '《{course}》已收进意向单，先押 {points} 分占个位。开放后我提醒你一键转正式，现在分数随时能调。', holdMs: 5000 },
  'courses.intentRemove': { scene: 'idle', text: '已把《{course}》移出意向，{points} 分退回池子。还有 {remaining} 分可以押给更想要的课。', holdMs: 4500 },
  'courses.intentSave': { scene: 'planning', text: (p) => p.line != null
    ? '《{course}》意向已调到 {points} 分。参考录取线 {line} 分，这个投入目前{zone}，开放前还能改。'
    : '《{course}》意向已调到 {points} 分。这门课暂无人竞争，开放后大概率稳进，分数随时能改。' },
  'courses.enrolled': { scene: 'confirm', text: (p) => p.line != null
    ? '《{course}》报名成功，已投 {points} 分！当前竞争线 {line} 分，你的投入{zone}，结算前我会持续帮你盯排名。'
    : '《{course}》报名成功，已投 {points} 分！这门课还没形成竞争线，目前很稳，结算前我帮你盯着。' },
  'courses.enrollRisk': { scene: 'warning', text: '《{course}》报上了，但 {points} 分暂低于竞争线 {line} 分。还剩 {remaining} 分，建议加码或备一门保底，别把鸡蛋放一个篮子。', holdMs: 8000 },
  'courses.cancelEnroll': { scene: 'confirm', text: '《{course}》报名已撤销，{points} 分全额退回。池子还有 {remaining} 分，想清楚下一门投哪儿，我帮你看着竞争线。', holdMs: 5500 },
  'courses.drop': { scene: 'warning', text: '已退选《{course}》，名额马上释放给其他同学。空出来的位置要不要我推荐几门？', holdMs: 5500 },
  'courses.waitJoin': { scene: 'planning', text: '《{course}》满员了，已帮你排进候补队列。前面每退一人你就前进一位，递补一到我立刻提醒你确认。' },
  'courses.swapHold': { scene: 'confirm', text: '《{to}》换课保底已挂起：递补成功才自动退《{from}》，选不上原课毫发无损，我盯着。', holdMs: 5500 },
  'courses.noPoints': { scene: 'warning', text: '{pool} 分已经全部投出去了。想选《{course}》得先从别的课抽回一些分——我帮你看看哪门最稳、可以让一让。', holdMs: 8000 },
  'courses.maxCourses': { scene: 'warning', text: '本学期 {max} 门的上限到了。贪多嚼不烂，真想换课的话先退一门，我帮你算算哪门替换最划算。', holdMs: 8000 },
  'courses.notOpen': { scene: 'navigating', text: '第 {round} 轮还没开放，先帮你存成意向了。开放一到我第一时间叫你，分数都给你留着。' },
  'courses.staggerWait': { scene: 'navigating', text: '{grade} 级的窗口 {time} 才开。趁这会儿把意向单排好序，到点直接冲。' },
  'courses.roundOpened': { scene: 'navigating', text: '选课通道开了！你在目录页的话现在点「选课」就能直接报名，热门课手慢无，我帮你盯着竞争线。', holdMs: 9000 },

  // ===== 学生：我的课程 MyEnrollments =====
  'enrollments.dropRequest': { scene: 'warning', text: '已为《{course}》发起退课申请，任课老师审批前课时仍占位，我会帮你盯着进度。' },
  'enrollments.drop': { scene: 'confirm', text: '《{course}》已退选，投入的积分已返还。名额会流转给候补的同学，课表同步更新。', holdMs: 5000 },
  'enrollments.batchDrop': { scene: 'confirm', text: '批量退选完成，共处理 {n} 门课，积分已返还。课表和毕业进度我都帮你重新核对过了。', holdMs: 5500 },
  'enrollments.withdraw': { scene: 'confirm', text: '退课申请已撤回，《{course}》恢复正常选课状态，老师那边不会再看到这条申请。', holdMs: 5000 },
  'enrollments.cancel': { scene: 'confirm', text: '《{course}》报名已取消，{points} 分退回池子。想好了随时再投，我帮你看着竞争线。', holdMs: 5000 },
  'enrollments.cancelWait': { scene: 'idle', text: '已退出《{course}》的候补队列。这门课就先放下了，想再排队随时回来。', holdMs: 4500 },

  // ===== 学生：候补队列 Waitlist =====
  'waitlist.confirm': { scene: 'confirm', text: '候补转正！《{course}》名额已锁定并写入课表，恭喜！这门课接下来按时上就行。', holdMs: 6000 },
  'waitlist.swapConfirm': { scene: 'confirm', text: '原子换课完成：《{to}》已录取，《{from}》同步退掉，课表无缝衔接，我帮你核对过了。', holdMs: 6000 },
  'waitlist.cancel': { scene: 'idle', text: '已取消《{course}》的候补，位次让给后面的同学。想去别的课我帮你看看竞争线。', holdMs: 4500 },

  // ===== 学生：成绩档案 Grades（安慰系：不用 warning 放大焦虑） =====
  'grades.makeupRegistered': { scene: 'confirm', text: (p) => Number(p.attempt) > 1
    ? '再战一次不丢人，《{course}》补考已报上（第 {attempt} 次）。这次我们换个打法：先攻上次失分的大题，我把复习重点帮你列出来。'
    : (p.gap != null
      ? '别灰心，《{course}》这次 {score} 分只是差了一口气。补考报名已办好，离及格线只差 {gap} 分，把薄弱章节过一遍，我陪你把它拿回来。'
      : '别灰心，一次考试说明不了什么。《{course}》补考报名已办好，这次从平时分开始稳稳积累，我陪你把它拿回来。'), holdMs: 8000 },
  'grades.makeupScheduled': { scene: 'navigating', text: '《{course}》补考定在 {time}，{location}。时间够用，我到时候提前提醒你，别错过就行。', holdMs: 6500 },
  'grades.retakeConfirm': { scene: 'planning', text: '重修不是重来，是把这门课真正学扎实的机会。{credit} 学分 · {fee} 元，想清楚了再确认，我都在。', holdMs: 7000 },
  'grades.retakeApplied': { scene: 'confirm', text: '《{course}》重修已报上，这一步需要勇气，你做得很好。教务安排出来我第一时间告诉你，这次我们从头稳稳地过。', holdMs: 8000 },
  'grades.retakePostpone': { scene: 'idle', text: '没关系，先不急着决定。重修通道会一直开着，想好了随时回来，我帮你留着这门课的复习建议。', holdMs: 5500 },
  'grades.classChosen': { scene: 'confirm', text: '已进班！《{course}》跟班 {classNo} 已写入课表，跟着节奏走，这学期就是新的开始。', holdMs: 6500 },

  // ===== 学生：我的课表 Schedule =====
  // 今日课摘要与切周为轻广播（soft，仅空闲时播，不刷屏）；
  // 点详情/地图定位/导出是用户主动动作，用 confirm 正常播报。
  'schedule.todayHas': {
    scene: 'navigating',
    text: '今天{day}有 {n} 节课，第一节 {time}《{course}》在 {room}。',
    holdMs: 8000,
  },
  'schedule.todayFree': {
    scene: 'navigating',
    text: '今天没课，正好可以好好放松一下——去操场走走、听首歌，或者早点休息。',
    holdMs: 7000,
  },
  'schedule.classDetail': {
    scene: 'navigating',
    text: '《{course}》{day} {time}，{room}。要找楼就点「地图定位」。',
    holdMs: 6500,
  },
  'schedule.located': {
    scene: 'confirm',
    text: '已在校园地图定位 {place}，蓝色光柱就是教学楼。',
    holdMs: 5000,
  },
  'schedule.exportIcs': {
    scene: 'confirm',
    text: '.ics 日历已导出，16 周课表都在里面，手机日历导入后考试周会提醒你。',
    holdMs: 5500,
  },
  'schedule.exportPng': {
    scene: 'confirm',
    text: '课表图片已保存，可以直接发班级群。',
    holdMs: 4500,
  },
  'schedule.weekChanged': {
    scene: 'navigating',
    text: '第 {week} 周共 {n} 节课，{busyDay}最满（{m} 节）。',
    holdMs: 5000,
  },
  'schedule.weekReset': {
    scene: 'navigating',
    text: '已回到本周（第 {week} 周）。',
    holdMs: 4000,
  },

  // ===== 学生：课程评价 Reviews =====
  'reviews.submit': { scene: 'confirm', text: '《{course}》的 {stars} 星评价已提交，你的反馈会帮到下一届选课的同学。', holdMs: 5000 },
  'reviews.update': { scene: 'confirm', text: '《{course}》的评价已更新为 {stars} 星，以你最新的感受为准。', holdMs: 4500 },

  // ===== 学生：学业报告 AcademicReport =====
  // 生成后读报告快照里的真实数字播报，而不是一句万能套话。
  // 模板本身作为 i18n key 登记在 dicts/bot.ts，英文环境同样能插值。
  'report.generated': {
    scene: 'confirm',
    text: (p) => Number(p.gap) > 0
      ? '报告已生成：加权 GPA {gpa}，专业排名 {rank}/{total}（前 {pct}%），毕业进度 {percent}%（已修 {earned}/{required} 学分），还差 {gap} 学分，建议优先补齐必修缺口。'
      : '报告已生成：加权 GPA {gpa}，专业排名 {rank}/{total}（前 {pct}%），毕业进度 100%，学分要求已全部达标，保持节奏就好。',
    holdMs: 8000,
  },
  // 不能 holdMs=0：接口异常时气泡会永久常驻，且把后续「已生成」堵在队列里播不出来。
  // 这里给一个兜底超时；正常路径由 AcademicReport.generate() 在结束后 reset + 播结果。
  'report.generating': { scene: 'thinking', text: '正在汇总你的成绩、学分与选课数据，生成学业诊断…', holdMs: 25000 },
  'report.failed': { scene: 'warning', text: '报告生成没成功，点一下「重新生成」我再试一次。', holdMs: 5000 },

  // ===== 学生：意见反馈 Suggestions =====
  'suggestions.submit': { scene: 'confirm', text: '反馈已投递给教务处，管理员一回复我就提醒你。', holdMs: 5000 },
  'suggestions.reply': { scene: 'confirm', text: '反馈处理状态已更新，回复内容已同步给学生端。', holdMs: 4500 },
  'suggestions.remove': { scene: 'idle', text: '这条反馈已删除。有新想法随时再提，我帮你送达。', holdMs: 4000 },

  // ===== 学生/教师：导师匹配 AdvisorApply =====
  'advisor.applyTopic': { scene: 'confirm', text: '已向 {teacher} 老师的《{topic}》投递申请，双选结果公布前还可以调整志愿。', holdMs: 6000 },
  'advisor.apply': { scene: 'confirm', text: '已提交为第 {n} 志愿，等待 {teacher} 老师审批。任一志愿被确认后其余自动失效，我帮你盯着。', holdMs: 6000 },
  'advisor.cancelApply': { scene: 'idle', text: '志愿已撤销，可以重新选择更合适的导师或课题。', holdMs: 4500 },
  'advisor.publishTopic': { scene: 'confirm', text: '课题《{topic}》已发布到课题库，学生现在可以申领了。', holdMs: 5000 },

  // ===== 课题工作台 Workspace / WorkspaceDetail =====
  'workspace.review': { scene: 'confirm', text: '{student} 的毕设评阅已打分 {score} 分，评语已同步到学生工作台。', holdMs: 5000 },
  'workspace.guidance': { scene: 'planning', text: '指导记录已登记（{method}），学生的毕设轨迹又完整了一步。', holdMs: 5000 },
  'workspace.plagiarism': { scene: 'planning', text: '查重登记已提交，等导师审核通过后答辩资格就稳了，我帮你盯着。', holdMs: 5500 },

  // ===== 通用：个人档案 ProfilePanel =====
  'profile.save': { scene: 'confirm', text: '档案已更新，联系方式同步生效，其他页面的署名信息保持一致。', holdMs: 4500 },
  'profile.avatar': { scene: 'confirm', text: '新头像已就位，整个系统的署名都会换上它。', holdMs: 4000 },
  'profile.password': { scene: 'confirm', text: '密码修改成功，下次登录用新密码。账号安全这块我帮你把关。', holdMs: 5000 },

  // ===== 通用：公告列表 Announcements =====
  'announcements.readAll': { scene: 'confirm', text: '{n} 条公告已全部标记已读，重要通知的截止时间记得留意。', holdMs: 4500 },  // ===== 通用：登录衔接（登录成功 → 首页播报） =====
  'auth.welcome': { scene: 'navigating', text: '身份核验通过，欢迎回来 {name}！{role}端功能已就绪，先带你看看今天的重点。', holdMs: 8000 },

  // ===== 教师：授课课程 TeachCourses =====
  'teach.gotoGrade': { scene: 'navigating', text: '正在带你去《{course}》的成绩录入台，这个班的学生名单马上加载。', holdMs: 5000 },
  'teach.gotoStudents': { scene: 'navigating', text: '正在打开《{course}》的学生名册，点学生姓名可以看个人档案。', holdMs: 5000 },

  // ===== 教师：学生名册 StudentList =====
  'students.selectCourse': { scene: 'thinking', text: '已调出《{course}》的学生名册，共 {n} 人，点学生姓名可以直接看个人档案。', holdMs: 5000 },

  // ===== 教师：退课申请 DropRequests =====
  'drop.approve': { scene: 'confirm', text: '已批准 {student} 的《{course}》退课申请，释放的名额会自动流转给候补队列。', holdMs: 5500 },
  'drop.reject': { scene: 'warning', text: '已驳回 {student} 的《{course}》退课申请，驳回原因会通过消息通知送达学生。', holdMs: 5500 },

  // ===== 教师：成绩录入 GradeMgr =====
  'grade.saved': { scene: 'confirm', text: '{student} 的《{course}》总评 {score} 分已保存，本班还剩 {left} 人未录入。', holdMs: 5500 },
  'grade.savedNoCount': { scene: 'confirm', text: '{student} 的《{course}》成绩已保存，继续录下一位吧，我帮你记着进度。', holdMs: 5000 },

  // ===== 教师：课题指导 Advise =====
  'advise.approve': { scene: 'confirm', text: '已收下 {student} 进入课题组，当前指导 {n}/{cap} 人，名额还剩 {left} 个。', holdMs: 6000 },
  'advise.reject': { scene: 'warning', text: '已婉拒 {student} 的毕设申请，学生会收到通知，可以另投其他导师。', holdMs: 5000 },
  'advise.proposalApprove': { scene: 'confirm', text: '已通过 {student} 的自选课题《{topic}》，课题写入双选进度，可以开始指导了。', holdMs: 5500 },
  'advise.proposalReject': { scene: 'warning', text: '已打回 {student} 的自选课题《{topic}》，修改意见已同步，等学生重新提交。', holdMs: 5500 },

  // ===== 管理员：选课轮次 Rounds =====
  'rounds.settle': { scene: 'confirm', text: '第 {round} 轮已结算，录取结果与学习轨迹已同步到学生端，未录取者积分已退还。', holdMs: 7000 },
  'rounds.open': { scene: 'navigating', text: '第 {round} 轮选课已开启，学生端「选课」按钮即刻生效，我会在学生端提醒他们抓紧。', holdMs: 6500 },
  'rounds.close': { scene: 'warning', text: '第 {round} 轮选课已关闭，学生暂时只能收藏意向。要再开放随时来这儿开。', holdMs: 6000 },
  'rounds.switch': { scene: 'navigating', text: '已切换到第 {round} 轮，积分池与竞争线按新轮次重新计算。', holdMs: 5500 },
  'rounds.scheduleSaved': { scene: 'confirm', text: '三轮时间窗已保存，自动排班将按新时间执行。', holdMs: 5000 },
  'rounds.staggerSaved': { scene: 'confirm', text: '错峰配置已保存，各年级按窗口分批进场，服务器压力和学生体验都照顾到了。', holdMs: 5500 },
  'rounds.capacityReleased': { scene: 'confirm', text: '容量已释放，空余名额即刻回到可选池，候补队列会自动递补。', holdMs: 5500 },
  'rounds.strategySaved': { scene: 'confirm', text: '录取策略已保存，下一次结算按新规则执行。', holdMs: 5000 },
  'rounds.gradReqsSaved': { scene: 'confirm', text: '毕业学分要求已更新，学生端毕业进度页即时按新口径计算。', holdMs: 5500 },

  // ===== 管理员：培养方案 TrainingPlans =====
  'training.batchEnsure': { scene: 'confirm', text: '批量排定完成：已按各专业年级的培养方案幂等补齐必修课，已在课表的不会重复插入。', holdMs: 7000 },
  'training.itemAdded': { scene: 'confirm', text: '《{course}》已加入 {major} 的培养方案，批量排定时会自动排进学生课表。', holdMs: 5500 },
  'training.itemRemoved': { scene: 'idle', text: '已从培养方案移除该课程，已排定的课表不受影响。', holdMs: 4500 },

  // ===== 管理员：学期设置 Semesters =====
  'semesters.advance': { scene: 'warning', text: '学期已推进，旧学期报名按学期归档、第 1 轮选课解锁，所有历史记录完整保留。', holdMs: 7000 },
  'semesters.save': { scene: 'confirm', text: '学期「{name}」已保存，起止时间与状态即时生效。', holdMs: 5000 },
  'semesters.delete': { scene: 'idle', text: '学期已删除。有历史数据的学期建议归档而不是删除，需要时我可以帮你核对。', holdMs: 5000 },

  // ===== 管理员：教室管理 Classrooms =====
  'classrooms.save': { scene: 'confirm', text: '教室 {room} 已保存：容量 {cap} 人、{building}，后续排课我会按新容量校验。', holdMs: 5500 },
  'classrooms.delete': { scene: 'warning', text: '教室 {room} 已删除，引用它的课程时间地点需要另行安排。', holdMs: 5500 },

  // ===== 管理员：课程总库 CourseMgr =====
  'courseMgr.save': { scene: 'confirm', text: '《{course}》已保存：容量、学分与上课时间即时生效，学生端目录同步更新。', holdMs: 5500 },
  'courseMgr.delete': { scene: 'warning', text: '《{course}》已从课程库删除，相关报名与候补状态建议顺手核对一遍。', holdMs: 6000 },
  'courseMgr.export': { scene: 'confirm', text: '已导出当前筛选的 {n} 门课程清单，含容量、学分与上课时间，可直接用于排课核对。', holdMs: 5500 },

  // ===== 管理员：用户管理 UserMgr =====
  'userMgr.save': { scene: 'confirm', text: '账号 {no} 已保存，角色与组织信息即时生效。', holdMs: 5000 },
  'userMgr.batchReset': { scene: 'warning', text: '已为 {n} 个账号重置初始密码，请通知学生首次登录后立即修改，避免账号风险。', holdMs: 7000 },
  'userMgr.reset': { scene: 'warning', text: '账号 {no} 的密码已重置为初始密码，记得提醒本人尽快修改。', holdMs: 6000 },
  'userMgr.delete': { scene: 'warning', text: '账号 {no} 已删除。该账号的历史选课与成绩记录仍保留在系统里。', holdMs: 6000 },
  'userMgr.export': { scene: 'confirm', text: '用户名单已导出 Excel，含账号、角色与组织信息，注意妥善保管。', holdMs: 5500 },

  // ===== 管理员：公告管理 Announce =====
  'announce.save': { scene: 'confirm', text: '公告「{title}」已发布，学生端即时可见，已读统计随时可以回来查。', holdMs: 5500 },
  'announce.delete': { scene: 'idle', text: '公告「{title}」已删除，学生端同步下架。', holdMs: 4500 },

  // ===== 管理员：AI 通道 AiChannels =====
  'aiChannels.testOk': { scene: 'confirm', text: '通道「{name}」测试通过，模型 {model} 响应 {ms}ms，可以放心切为主力通道。', holdMs: 6000 },
  'aiChannels.testFail': { scene: 'warning', text: '通道「{name}」调用失败（{ms}ms）：{error}。可以先切备用通道，不影响学生使用。', holdMs: 8000 },
  'aiChannels.save': { scene: 'confirm', text: '通道配置已保存，AI 助手下次对话即用新配置。', holdMs: 5000 },
  'aiChannels.sync': { scene: 'confirm', text: '通道配置已同步，模型清单更新完毕。', holdMs: 5000 },

  // ===== 管理员：补考管理 MakeupMgr =====
  'makeup.generate': { scene: 'confirm', text: '补考册已生成并导出名单，排考前建议先核对弃考标记。', holdMs: 6500 },
  'makeup.scheduleSaved': { scene: 'confirm', text: '排考已保存，考试时间地点会同步到学生成绩页，学生那边我也会提醒。', holdMs: 6000 },
  'makeup.configSaved': { scene: 'confirm', text: '补考参数已保存，下次生成补考册按新规则执行。', holdMs: 5000 },
  'makeup.abandoned': { scene: 'idle', text: '已标记弃考，该生移出本次补考名单，后续按重修通道处理。', holdMs: 5000 },

  // ===== 管理员：重修管理 RetakeMgr =====
  'retake.grouped': { scene: 'confirm', text: '《{course}》重修组班完成，跟班名单与上课安排已同步，学生端可见。', holdMs: 6500 },
  'retake.formSaved': { scene: 'confirm', text: '重修形式已保存：学生按新形式修读，报名汇总同步更新。', holdMs: 5500 },
  'retake.scheduleSaved': { scene: 'confirm', text: '重修排课已保存，时间地点写入学生课表。', holdMs: 5500 },
  'retake.closed': { scene: 'warning', text: '该重修班已停开，班内学生需要重新安排形式或跟班。', holdMs: 6000 },

  // ===== 管理员：统计报表 Stats =====
  'stats.bigScreen': { scene: 'navigating', text: '统计大屏已展开，全校选课态势一屏尽览，退出按 Esc 即可。', holdMs: 5500 },

  // ===== 管理员：毕业审核 GraduationAudit =====
  'gradAudit.approve': { scene: 'confirm', text: '{student} 的毕业申请已批准，学位授予流程启动，学生端即时可见。', holdMs: 6500 },
  'gradAudit.reject': { scene: 'warning', text: '{student} 的毕业申请已驳回，缺口明细已写入审核意见，学生可补修后再申请。', holdMs: 6500 },

  // ===== 管理员：导师管理 AdviseMgr =====
  'adviseMgr.capSaved': { scene: 'confirm', text: '双选容量已更新：{teacher} 老师上限 {cap} 人，学生端即时生效。', holdMs: 5500 },
  'adviseMgr.cfgSaved': { scene: 'confirm', text: '双选配置已保存，课题库与志愿规则按新配置执行。', holdMs: 5000 },

  // ===== 管理员：毕业管理 GraduateMgr =====
  'graduateMgr.assign': { scene: 'confirm', text: '已把 {student} 的毕设《{topic}》指派给 {reviewer} 评阅，双方工作台都会收到提醒。', holdMs: 6000 },

  // ===== 管理员：操作日志 Logs =====
  'logs.export': { scene: 'confirm', text: '已导出 {n} 条操作日志，含操作人、类型与结果，可直接用于审计留档。', holdMs: 5500 },
}