/** 时空导航员旁白字典：botNarration.ts 登记表 + axios 全局兜底文案 */
export const dict: Record<string, string> = {
  // ===== 全局兜底（api/index.ts） =====
  '这步没成功：{reason}。稍后再试一次，或让我帮你看看哪里卡住了。': 'That did not go through: {reason}. Try again shortly, or let me check what got stuck.',
  '这步没成功：{reason}。数据没有变动，稍后再试一次。': 'That did not go through: {reason}. Nothing was changed — try again shortly.',
  '这个操作被权限拦下了：{reason}。需要的话找管理员开通。': 'This action was blocked by permissions: {reason}. Ask an admin to grant access if needed.',
  '后端服务暂时连不上，刚才的操作没有生效。等它恢复我陪你重试。': 'The backend is unreachable right now, so that action did not take effect. I will retry with you once it is back.',
  '网络异常': 'Network error',

  // ===== 学生：选课意向 =====
  '《{course}》意向已调到 {points} 分，剩余 {remaining} 分可分配。开放前分数随时能改，我帮你记着。': 'Intent for "{course}" set to {points} pts; {remaining} pts left to allocate. You can adjust anytime before the round opens — I will keep track.',
  '已把《{course}》移出意向，分数退回池子。还有 {remaining} 分可以押给更想要的课。': 'Removed "{course}" from your intents; points returned. You still have {remaining} pts for courses you want more.',
  '意向单已清空，{pool} 分全部回到池子。想好了随时重新收藏，我都在。': 'Intent list cleared; all {pool} pts are back in your pool. Re-add anything whenever you are ready.',
  '已提交 {n} 门课程意向，共投入 {points} 分。选课一开放我提醒你一键转正式，竞争激烈的课记得留保底。': 'Submitted intents for {n} courses with {points} pts total. I will remind you to convert them once enrollment opens — keep a safe backup for hot courses.',

  // ===== 学生：课程目录 =====
  '《{course}》已收进意向单，先押 {points} 分占个位。开放后我提醒你一键转正式，现在分数随时能调。': '"{course}" added to intents with {points} pts to hold your spot. I will remind you to enroll when the round opens; points are adjustable anytime.',
  '已把《{course}》移出意向，{points} 分退回池子。还有 {remaining} 分可以押给更想要的课。': 'Removed "{course}" from intents; {points} pts returned. {remaining} pts remain for courses you want more.',
  '《{course}》意向已调到 {points} 分。参考录取线 {line} 分，这个投入目前{zone}，开放前还能改。': 'Intent for "{course}" set to {points} pts. Reference cutline is {line} pts — your bid is {zone}. Adjustable before the round opens.',
  '《{course}》意向已调到 {points} 分。这门课暂无人竞争，开放后大概率稳进，分数随时能改。': 'Intent for "{course}" set to {points} pts. No competition yet — you are very likely in once it opens. Points adjustable anytime.',
  '《{course}》报名成功，已投 {points} 分！当前竞争线 {line} 分，你的投入{zone}，结算前我会持续帮你盯排名。': 'Enrolled in "{course}" with {points} pts! Current cutline is {line} pts — your bid is {zone}. I will watch your ranking until settlement.',
  '《{course}》报名成功，已投 {points} 分！这门课还没形成竞争线，目前很稳，结算前我帮你盯着。': 'Enrolled in "{course}" with {points} pts! No cutline has formed yet — looking safe. I will keep watch until settlement.',
  '《{course}》报上了，但 {points} 分暂低于竞争线 {line} 分。还剩 {remaining} 分，建议加码或备一门保底，别把鸡蛋放一个篮子。': 'You bid {points} pts for "{course}", currently below the {line}-pt cutline. {remaining} pts left — consider raising your bid or keeping a backup course.',
  '《{course}》报名已撤销，{points} 分全额退回。池子还有 {remaining} 分，想清楚下一门投哪儿，我帮你看着竞争线。': 'Bid for "{course}" cancelled; {points} pts fully refunded. {remaining} pts in the pool — decide your next target and I will watch the cutlines.',
  '已退选《{course}》，名额马上释放给其他同学。空出来的位置要不要我推荐几门？': 'Dropped "{course}"; the seat goes to other students right away. Want me to suggest courses for the open slot?',
  '《{course}》满员了，已帮你排进候补队列。前面每退一人你就前进一位，递补一到我立刻提醒你确认。': '"{course}" is full — you are on the waitlist. Every drop moves you up one spot; I will ping you the moment a seat opens.',
  '《{to}》换课保底已挂起：递补成功才自动退《{from}》，选不上原课毫发无损，我盯着。': 'Swap hold set for "{to}": "{from}" is dropped only if the waitlist succeeds. Your current course stays untouched otherwise — I am on it.',
  '{pool} 分已经全部投出去了。想选《{course}》得先从别的课抽回一些分——我帮你看看哪门最稳、可以让一让。': 'All {pool} pts are committed. To bid for "{course}", free up points from another course — let me find the safest one to loosen.',
  '本学期 {max} 门的上限到了。贪多嚼不烂，真想换课的话先退一门，我帮你算算哪门替换最划算。': 'You hit the {max}-course limit this semester. To swap, drop one first — I can help figure out which replacement pays off.',
  '第 {round} 轮还没开放，先帮你存成意向了。开放一到我第一时间叫你，分数都给你留着。': 'Round {round} has not opened yet, so I saved it as an intent. I will call you the moment it opens — your points are reserved.',
  '{grade} 级的窗口 {time} 才开。趁这会儿把意向单排好序，到点直接冲。': 'The window for grade {grade} opens at {time}. Sort your intents now so you can move fast when it opens.',
  '选课通道开了！你在目录页的话现在点「选课」就能直接报名，热门课手慢无，我帮你盯着竞争线。': 'Enrollment is open! Hit "Enroll" in the catalog to bid directly. Hot courses go fast — I am watching the cutlines.',
  '高于线上，较稳': 'above the line, fairly safe',
  '压线，需留意': 'right on the line, keep an eye on it',
  '低于线上，偏险': 'below the line, risky',

  // ===== 学生：我的课程 =====
  '已为《{course}》发起退课申请，任课老师审批前课时仍占位，我会帮你盯着进度。': 'Drop request submitted for "{course}". The seat stays reserved until the teacher approves — I will track it for you.',
  '《{course}》已退选，投入的积分已返还。名额会流转给候补的同学，课表同步更新。': 'Dropped "{course}"; your points are refunded. The seat goes to the waitlist and your schedule is updated.',
  '批量退选完成，共处理 {n} 门课，积分已返还。课表和毕业进度我都帮你重新核对过了。': 'Batch drop complete: {n} courses processed, points refunded. Schedule and graduation progress re-checked.',
  '退课申请已撤回，《{course}》恢复正常选课状态，老师那边不会再看到这条申请。': 'Drop request withdrawn; "{course}" is back to normal enrollment. The teacher will no longer see the request.',
  '《{course}》报名已取消，{points} 分退回池子。想好了随时再投，我帮你看着竞争线。': 'Bid for "{course}" cancelled; {points} pts returned. Re-bid anytime — I am watching the cutlines.',
  '已退出《{course}》的候补队列。这门课就先放下了，想再排队随时回来。': 'Left the waitlist for "{course}". Let it go for now — you can queue again anytime.',

  // ===== 学生：候补队列 =====
  '候补转正！《{course}》名额已锁定并写入课表，恭喜！这门课接下来按时上就行。': 'Waitlist converted! Your seat in "{course}" is locked and on your schedule. Congrats — just show up on time.',
  '原子换课完成：《{to}》已录取，《{from}》同步退掉，课表无缝衔接，我帮你核对过了。': 'Atomic swap done: admitted to "{to}", dropped "{from}" at the same time. Seamless schedule — verified.',
  '已取消《{course}》的候补，位次让给后面的同学。想去别的课我帮你看看竞争线。': 'Cancelled the waitlist for "{course}"; your spot goes to the next student. I can check cutlines for other courses.',

  // ===== 学生：成绩档案（安慰系） =====
  '再战一次不丢人，《{course}》补考已报上（第 {attempt} 次）。这次我们换个打法：先攻上次失分的大题，我把复习重点帮你列出来。': 'No shame in another try — makeup registered for "{course}" (attempt {attempt}). New tactic this time: target the big questions you lost points on; I will list the review priorities.',
  '别灰心，《{course}》这次 {score} 分只是差了一口气。补考报名已办好，离及格线只差 {gap} 分，把薄弱章节过一遍，我陪你把它拿回来。': 'Chin up — {score} in "{course}" was so close. Makeup registered; only {gap} pts from passing. Review the weak chapters and we will take it back together.',
  '别灰心，一次考试说明不了什么。《{course}》补考报名已办好，这次从平时分开始稳稳积累，我陪你把它拿回来。': 'Chin up — one exam does not define you. Makeup registered for "{course}"; build up steadily from coursework this time. We will take it back together.',
  '《{course}》补考定在 {time}，{location}。时间够用，我到时候提前提醒你，别错过就行。': 'Makeup for "{course}" is scheduled at {time}, {location}. Enough time to prepare — I will remind you ahead so you do not miss it.',
  '重修不是重来，是把这门课真正学扎实的机会。{credit} 学分 · {fee} 元，想清楚了再确认，我都在。': 'Retaking is not starting over — it is a chance to truly master the course. {credit} credits · ¥{fee}. Confirm when you are sure; I am here either way.',
  '《{course}》重修已报上，这一步需要勇气，你做得很好。教务安排出来我第一时间告诉你，这次我们从头稳稳地过。': 'Retake registered for "{course}" — that took courage, well done. I will tell you as soon as the arrangement is out; this time we go steady from the start.',
  '没关系，先不急着决定。重修通道会一直开着，想好了随时回来，我帮你留着这门课的复习建议。': 'No rush to decide. The retake channel stays open — come back whenever you are ready; I will keep the review tips for this course.',
  '已进班！《{course}》跟班 {classNo} 已写入课表，跟着节奏走，这学期就是新的开始。': 'Class joined! Retake class {classNo} for "{course}" is on your schedule. Follow the pace — this semester is a fresh start.',
  '地点待定': 'location TBD',

  // ===== 学生：我的课表 =====
  '今天{day}有 {n} 节课，第一节 {time}《{course}》在 {room}。': 'Today ({day}) you have {n} classes; the first is {course} at {time} in {room}.',
  '今天没课，正好可以好好放松一下——去操场走走、听首歌，或者早点休息。': 'No classes today — take it easy: go for a walk, listen to some music, or get some rest.',
  '《{course}》{day} {time}，{room}。要找楼就点「地图定位」。': '{course} meets {day} {time} in {room}. Tap "Map" and I will show you the building.',
  '已在校园地图定位 {place}，蓝色光柱就是教学楼。': 'Located {place} on the campus map — the blue beacon marks the building.',
  '.ics 日历已导出，16 周课表都在里面，手机日历导入后考试周会提醒你。': '.ics calendar exported with all 16 weeks. Import it into your phone calendar and exam weeks will remind you.',
  '课表图片已保存，可以直接发班级群。': 'Schedule image saved — ready to share with your class.',
  '第 {week} 周共 {n} 节课，{busyDay}最满（{m} 节）。': 'Week {week}: {n} classes in total, {busyDay} is the busiest ({m}).',
  '已回到本周（第 {week} 周）。': 'Back to the current week (week {week}).',

  // ===== 学生：课程评价 =====
  '《{course}》的 {stars} 星评价已提交，你的反馈会帮到下一届选课的同学。': 'Your {stars}-star review of "{course}" is submitted — it will help next year\'s students choose.',
  '《{course}》的评价已更新为 {stars} 星，以你最新的感受为准。': 'Review of "{course}" updated to {stars} stars — your latest impression counts.',

  // ===== 学生：学业报告 =====
  '报告已生成：加权 GPA {gpa}，专业排名 {rank}/{total}（前 {pct}%），毕业进度 {percent}%（已修 {earned}/{required} 学分），还差 {gap} 学分，建议优先补齐必修缺口。': 'Report ready: weighted GPA {gpa}, major rank {rank}/{total} (top {pct}%), graduation {percent}% ({earned}/{required} credits), {gap} credits to go. Prioritize the required-course gaps.',
  '报告已生成：加权 GPA {gpa}，专业排名 {rank}/{total}（前 {pct}%），毕业进度 100%，学分要求已全部达标，保持节奏就好。': 'Report ready: weighted GPA {gpa}, major rank {rank}/{total} (top {pct}%), graduation 100%. All credit requirements met — keep it up.',
  '报告生成没成功，点一下「重新生成」我再试一次。': 'The report failed to generate. Hit "Regenerate" and I will try again.',
  '正在汇总你的成绩、学分与选课数据，生成学业诊断…': 'Gathering your grades, credits and enrollment data to build the academic diagnosis…',

  // ===== 学生：意见反馈 =====
  '反馈已投递给教务处，管理员一回复我就提醒你。': 'Feedback delivered to the academic office. I will ping you as soon as an admin replies.',
  '反馈处理状态已更新，回复内容已同步给学生端。': 'Feedback status updated; the reply is now visible to the student.',
  '这条反馈已删除。有新想法随时再提，我帮你送达。': 'Feedback deleted. Send new ideas anytime — I will deliver them.',

  // ===== 导师匹配 =====
  '已向 {teacher} 老师的《{topic}》投递申请，双选结果公布前还可以调整志愿。': 'Applied to "{topic}" by {teacher}. You can adjust preferences until the matching results are published.',
  '已提交为第 {n} 志愿，等待 {teacher} 老师审批。任一志愿被确认后其余自动失效，我帮你盯着。': 'Submitted as preference #{n}, awaiting {teacher}\'s approval. Once any preference is confirmed the rest expire — I am watching.',
  '志愿已撤销，可以重新选择更合适的导师或课题。': 'Preference withdrawn. You can pick a better-fitting advisor or topic now.',
  '课题《{topic}》已发布到课题库，学生现在可以申领了。': 'Topic "{topic}" published to the topic pool — students can apply now.',

  // ===== 课题工作台 =====
  '评阅评分已提交': 'Review score submitted',
  '{student} 的毕设评阅已打分 {score} 分，评语已同步到学生工作台。': 'Scored {student}\'s thesis review at {score}; comments synced to the student workspace.',
  '该学生': 'the student',
  '指导记录已登记（{method}），学生的毕设轨迹又完整了一步。': 'Guidance record logged ({method}) — the student\'s thesis trail is one step more complete.',
  '查重登记已提交，等导师审核通过后答辩资格就稳了，我帮你盯着。': 'Plagiarism check submitted. Defense eligibility is secured once the advisor approves — I am tracking it.',

  // ===== 个人档案 =====
  '档案已更新，联系方式同步生效，其他页面的署名信息保持一致。': 'Profile updated; contact info is live and your name stays consistent across pages.',
  '新头像已就位，整个系统的署名都会换上它。': 'New avatar in place — it shows up everywhere your name does.',
  '密码修改成功，下次登录用新密码。账号安全这块我帮你把关。': 'Password changed; use the new one next login. I have your account security covered.',

  // ===== 公告列表 =====
  '{n} 条公告已全部标记已读，重要通知的截止时间记得留意。': 'All {n} announcements marked read. Keep an eye on deadlines in important notices.',

  // ===== 登录衔接 =====
  '身份核验通过，欢迎回来 {name}！{role}端功能已就绪，先带你看看今天的重点。': 'Identity verified — welcome back, {name}! Your {role} workspace is ready; let me show you today\'s highlights.',  // ===== 教师端 =====
  '正在带你去《{course}》的成绩录入台，这个班的学生名单马上加载。': 'Taking you to the grade entry desk for "{course}" — the class roster loads right away.',
  '正在打开《{course}》的学生名册，点学生姓名可以看个人档案。': 'Opening the roster for "{course}". Click a student name to view their profile.',
  '已调出《{course}》的学生名册，共 {n} 人，点学生姓名可以直接看个人档案。': 'Roster for "{course}" loaded: {n} students. Click a name to open their profile.',
  '已批准 {student} 的《{course}》退课申请，释放的名额会自动流转给候补队列。': 'Approved {student}\'s drop request for "{course}". The freed seat flows to the waitlist automatically.',
  '已驳回 {student} 的《{course}》退课申请，驳回原因会通过消息通知送达学生。': 'Rejected {student}\'s drop request for "{course}". The reason is delivered via notification.',
  '{student} 的《{course}》总评 {score} 分已保存，本班还剩 {left} 人未录入。': 'Saved {student}\'s final score of {score} for "{course}". {left} students left to grade in this class.',
  '{student} 的《{course}》成绩已保存，继续录下一位吧，我帮你记着进度。': 'Saved {student}\'s grade for "{course}". On to the next one — I am keeping the progress.',
  '已收下 {student} 进入课题组，当前指导 {n}/{cap} 人，名额还剩 {left} 个。': 'Accepted {student} into your group. Now advising {n}/{cap}; {left} slots left.',
  '已婉拒 {student} 的毕设申请，学生会收到通知，可以另投其他导师。': 'Declined {student}\'s thesis application. They are notified and can apply to other advisors.',
  '已通过 {student} 的自选课题《{topic}》，课题写入双选进度，可以开始指导了。': 'Approved {student}\'s self-proposed topic "{topic}". It is in the matching pipeline — guidance can begin.',
  '已打回 {student} 的自选课题《{topic}》，修改意见已同步，等学生重新提交。': 'Returned {student}\'s topic "{topic}" with revision notes. Waiting for resubmission.',

  // ===== 管理员：选课轮次 =====
  '第 {round} 轮已结算，录取结果与学习轨迹已同步到学生端，未录取者积分已退还。': 'Round {round} settled. Results and learning trails synced to students; unadmitted bids refunded.',
  '第 {round} 轮选课已开启，学生端「选课」按钮即刻生效，我会在学生端提醒他们抓紧。': 'Round {round} is open — the Enroll button is live for students. I will nudge them on the student side.',
  '第 {round} 轮选课已关闭，学生暂时只能收藏意向。要再开放随时来这儿开。': 'Round {round} closed — students can only save intents for now. Reopen here anytime.',
  '已切换到第 {round} 轮，积分池与竞争线按新轮次重新计算。': 'Switched to round {round}; point pools and cutlines recalculate for the new round.',
  '三轮时间窗已保存，自动排班将按新时间执行。': 'Round time windows saved; auto-scheduling follows the new times.',
  '错峰配置已保存，各年级按窗口分批进场，服务器压力和学生体验都照顾到了。': 'Staggered windows saved — grades enter in batches, easing both server load and student experience.',
  '容量已释放，空余名额即刻回到可选池，候补队列会自动递补。': 'Capacity released; open seats return to the pool and the waitlist advances automatically.',
  '录取策略已保存，下一次结算按新规则执行。': 'Admission strategy saved; the next settlement follows the new rules.',
  '毕业学分要求已更新，学生端毕业进度页即时按新口径计算。': 'Graduation credit requirements updated; student progress pages recalculate immediately.',

  // ===== 管理员：培养方案 =====
  '批量排定完成：已按各专业年级的培养方案幂等补齐必修课，已在课表的不会重复插入。': 'Batch scheduling done: required courses filled idempotently per training plan; existing schedule entries untouched.',
  '《{course}》已加入 {major} 的培养方案，批量排定时会自动排进学生课表。': '"{course}" added to the {major} training plan; batch scheduling will place it on student schedules.',
  '已从培养方案移除该课程，已排定的课表不受影响。': 'Course removed from the training plan; already-scheduled entries are unaffected.',

  // ===== 管理员：学期设置 =====
  '学期已推进，旧学期报名按学期归档、第 1 轮选课解锁，所有历史记录完整保留。': 'Semester advanced: old enrollments archived, round 1 unlocked, all history preserved.',
  '学期「{name}」已保存，起止时间与状态即时生效。': 'Semester "{name}" saved; dates and status are live.',
  '学期已删除。有历史数据的学期建议归档而不是删除，需要时我可以帮你核对。': 'Semester deleted. For semesters with history, archiving is safer than deleting — I can help verify if needed.',

  // ===== 管理员：教室管理 =====
  '教室 {room} 已保存：容量 {cap} 人、{building}，后续排课我会按新容量校验。': 'Room {room} saved: capacity {cap}, {building}. Future scheduling validates against the new capacity.',
  '教室 {room} 已删除，引用它的课程时间地点需要另行安排。': 'Room {room} deleted; courses referencing it need new time/location arrangements.',

  // ===== 管理员：课程总库 =====
  '《{course}》已保存：容量、学分与上课时间即时生效，学生端目录同步更新。': '"{course}" saved: capacity, credits and schedule are live; the student catalog is updated.',
  '《{course}》已从课程库删除，相关报名与候补状态建议顺手核对一遍。': '"{course}" deleted from the catalog. Worth double-checking related enrollments and waitlists.',
  '已导出当前筛选的 {n} 门课程清单，含容量、学分与上课时间，可直接用于排课核对。': 'Exported {n} filtered courses with capacity, credits and times — ready for scheduling checks.',

  // ===== 管理员：用户管理 =====
  '账号 {no} 已保存，角色与组织信息即时生效。': 'Account {no} saved; role and organization are live.',
  '已为 {n} 个账号重置初始密码，请通知学生首次登录后立即修改，避免账号风险。': 'Reset initial passwords for {n} accounts. Tell students to change them at first login to avoid risk.',
  '账号 {no} 的密码已重置为初始密码，记得提醒本人尽快修改。': 'Password for {no} reset to the initial one — remind them to change it soon.',
  '账号 {no} 已删除。该账号的历史选课与成绩记录仍保留在系统里。': 'Account {no} deleted. Historical enrollments and grades remain in the system.',
  '用户名单已导出 Excel，含账号、角色与组织信息，注意妥善保管。': 'User list exported to Excel with accounts, roles and orgs — keep it secure.',

  // ===== 管理员：公告管理 =====
  '公告「{title}」已发布，学生端即时可见，已读统计随时可以回来查。': 'Announcement "{title}" published — instantly visible to students; read stats available anytime.',
  '公告「{title}」已删除，学生端同步下架。': 'Announcement "{title}" deleted and removed from the student side.',

  // ===== 管理员：AI 通道 =====
  '通道「{name}」测试通过，模型 {model} 响应 {ms}ms，可以放心切为主力通道。': 'Channel "{name}" passed: model {model} responded in {ms}ms. Safe to make it the primary channel.',
  '通道「{name}」调用失败（{ms}ms）：{error}。可以先切备用通道，不影响学生使用。': 'Channel "{name}" failed ({ms}ms): {error}. Switch to a backup channel — students are unaffected.',
  '通道配置已保存，AI 助手下次对话即用新配置。': 'Channel config saved; the AI assistant uses it from the next conversation.',
  '通道配置已同步，模型清单更新完毕。': 'Channel config synced; model list refreshed.',

  // ===== 管理员：补考管理 =====
  '补考册已生成并导出名单，排考前建议先核对弃考标记。': 'Makeup booklet generated and roster exported. Verify abandonment flags before scheduling.',
  '排考已保存，考试时间地点会同步到学生成绩页，学生那边我也会提醒。': 'Exam schedule saved; times and locations sync to student grade pages — I will remind them too.',
  '补考参数已保存，下次生成补考册按新规则执行。': 'Makeup parameters saved; the next booklet follows the new rules.',
  '已标记弃考，该生移出本次补考名单，后续按重修通道处理。': 'Marked as abandoned; the student leaves this makeup roster and moves to the retake track.',

  // ===== 管理员：重修管理 =====
  '《{course}》重修组班完成，跟班名单与上课安排已同步，学生端可见。': 'Retake class for "{course}" formed; roster and schedule synced and visible to students.',
  '重修形式已保存：学生按新形式修读，报名汇总同步更新。': 'Retake format saved; students follow the new format and the summary updates.',
  '重修排课已保存，时间地点写入学生课表。': 'Retake schedule saved; times and locations written to student schedules.',
  '该重修班已停开，班内学生需要重新安排形式或跟班。': 'This retake class is closed; its students need a new format or class assignment.',

  // ===== 管理员：统计报表 =====
  '统计大屏已展开，全校选课态势一屏尽览，退出按 Esc 即可。': 'Stats big screen expanded — the whole campus at a glance. Press Esc to exit.',

  // ===== 管理员：毕业审核 =====
  '{student} 的毕业申请已批准，学位授予流程启动，学生端即时可见。': 'Approved {student}\'s graduation application; the degree process starts and is visible to the student.',
  '{student} 的毕业申请已驳回，缺口明细已写入审核意见，学生可补修后再申请。': 'Rejected {student}\'s graduation application; gap details are in the review notes. They can reapply after making up credits.',

  // ===== 管理员：导师管理 =====
  '双选容量已更新：{teacher} 老师上限 {cap} 人，学生端即时生效。': 'Matching capacity updated: {teacher} now caps at {cap} students, live on the student side.',
  '双选配置已保存，课题库与志愿规则按新配置执行。': 'Matching config saved; topic pool and preference rules follow it.',

  // ===== 管理员：毕业管理 =====
  '已把 {student} 的毕设《{topic}》指派给 {reviewer} 评阅，双方工作台都会收到提醒。': 'Assigned {student}\'s thesis "{topic}" to {reviewer} for review; both workspaces are notified.',

  // ===== 管理员：操作日志 =====
  '已导出 {n} 条操作日志，含操作人、类型与结果，可直接用于审计留档。': 'Exported {n} operation logs with actor, type and result — ready for audit filing.',

  // ===== Chat 新话题 =====
  '新话题已就位，选课、学分、毕业进度的实时数据我都能查，直接问就行。': 'Fresh topic ready — I can query live data on enrollment, credits and graduation progress. Just ask.',
}