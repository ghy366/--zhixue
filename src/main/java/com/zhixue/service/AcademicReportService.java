package com.zhixue.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.zhixue.entity.AiAcademicReport;
import com.zhixue.entity.Course;
import com.zhixue.entity.Enrollment;
import com.zhixue.entity.User;
import com.zhixue.repository.AiAcademicReportRepository;
import com.zhixue.repository.EnrollmentRepository;
import com.zhixue.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * AI 学业报告：把已有的毕业审核、GPA/排名、选课与积分数据聚合成一份结构化快照，
 * 交给大模型写成中文诊断报告；模型不可用时用同一份快照生成规则版报告，保证演示始终可用。
 *
 * 口径约定：所有数字来自既有服务（GraduationService / GradeService / EnrollmentService），
 * 本服务只做聚合与叙述，不重新定义毕业或 GPA 规则。
 */
@Service
public class AcademicReportService {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Autowired private UserRepository userRepo;
    @Autowired private EnrollmentRepository enrollmentRepo;
    @Autowired private GraduationService graduationService;
    @Autowired private GradeService gradeService;
    @Autowired private EnrollmentService enrollmentService;
    @Autowired private CourseService courseService;
    @Autowired private AiService aiService;
    @Autowired private AiAcademicReportRepository reportRepo;

    private static final ObjectMapper OM = new ObjectMapper();

    /** 生成并保存一份报告 */
    public Map<String, Object> generate(Long studentId, String channel, String model) {
        User student = userRepo.findById(studentId).orElse(null);
        if (student == null) throw new IllegalStateException("用户不存在，请重新登录");
        if (!"student".equals(student.getRole())) throw new IllegalStateException("仅学生可生成学业报告");

        Map<String, Object> snap = snapshot(studentId, student);
        String json = toJson(snap);
        List<Map<String, Object>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", SYSTEM_PROMPT));
        messages.add(Map.of("role", "user", "content", "以下是我的学业数据快照（JSON），请据此生成报告：\n" + json));

        String source = "ai";
        String warning = null;
        Map<String, Object> narrative;
        try {
            String reply = aiService.chat(messages, channel == null ? "" : channel, model == null ? "" : model);
            narrative = parseAiResponse(reply);
            if (narrative == null) {
                narrative = fallbackReport(snap);
                source = "template";
                warning = "AI 返回内容无法解析，已使用学业数据生成规则版报告";
            }
        } catch (Exception e) {
            narrative = fallbackReport(snap);
            source = "template";
            warning = "AI 服务暂时不可用（" + shortMsg(e.getMessage()) + "），已使用学业数据生成规则版报告";
        }

        String label = str(snap.get("semesterLabel"));
        String title = (label.isBlank() ? "当前学期" : label) + " · 学业诊断报告";
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("title", title);
        payload.put("generatedAt", LocalDateTime.now().format(TIME_FMT));
        payload.put("modelLabel", aiService.selectionInfo(
                channel == null ? "" : channel, model == null ? "" : model).get("label"));
        payload.put("source", source);
        payload.put("warning", warning);
        payload.putAll(narrative);
        payload.put("snapshot", snap);

        AiAcademicReport row = new AiAcademicReport();
        row.setStudentId(studentId);
        row.setTitle(title);
        row.setModelLabel(String.valueOf(payload.get("modelLabel")));
        row.setSource(source);
        row.setContent(toJson(payload));
        row.setCreatedAt(LocalDateTime.now());
        reportRepo.save(row);

        Map<String, Object> result = new LinkedHashMap<>(payload);
        result.put("reportId", row.getId());
        return result;
    }

    /** 最新一份（无历史时返回 data=null，由前端展示引导态） */
    public Map<String, Object> latest(Long studentId) {
        return reportRepo.findFirstByStudentIdOrderByIdDesc(studentId)
                .map(this::view).orElse(null);
    }

    /** 历史列表：只回摘要字段，不把整份正文塞进列表 */
    public List<Map<String, Object>> history(Long studentId) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (AiAcademicReport r : reportRepo.findByStudentIdOrderByIdDesc(studentId)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("reportId", r.getId());
            m.put("title", r.getTitle());
            m.put("source", r.getSource());
            m.put("createdAt", r.getCreatedAt() == null ? "" : r.getCreatedAt().format(TIME_FMT));
            out.add(m);
        }
        return out;
    }

    /** 按 id 回看，强制校验归属，避免改成同学 id 就能看别人的报告 */
    public Map<String, Object> detail(Long studentId, Long reportId) {
        AiAcademicReport r = reportRepo.findById(reportId).orElse(null);
        if (r == null || !studentId.equals(r.getStudentId())) return null;
        return view(r);
    }

    public boolean delete(Long studentId, Long reportId) {
        AiAcademicReport r = reportRepo.findById(reportId).orElse(null);
        if (r == null || !studentId.equals(r.getStudentId())) return false;
        reportRepo.delete(r);
        return true;
    }

    private Map<String, Object> view(AiAcademicReport r) {
        Map<String, Object> m;
        try {
            JsonNode node = OM.readTree(r.getContent() == null ? "{}" : r.getContent());
            m = OM.convertValue(node, LinkedHashMap.class);
        } catch (Exception e) {
            m = new LinkedHashMap<>();
        }
        m.put("reportId", r.getId());
        m.put("createdAt", r.getCreatedAt() == null ? "" : r.getCreatedAt().format(TIME_FMT));
        return m;
    }

    // ============ 数据快照：复用现有服务，避免重复实现业务口径 ============

    public Map<String, Object> snapshot(Long studentId, User student) {
        Map<String, Object> sum = graduationService.summary(studentId);
        Map<String, Object> gpaInfo = gradeService.gpaOfStudent(studentId);
        Map<String, Object> ranking = gradeService.majorRanking(student);

        int curSem = intVal(sum.get("currentSemesterNo"));
        String semLabel = str(sum.get("currentSemesterLabel"));
        Map<String, Object> total = map(sum.get("total"));
        List<Map<String, Object>> cats = maps(sum.get("categories"));

        int publicElecGap = 0, majorElecGap = 0;
        for (Map<String, Object> c : cats) {
            if ("公共选修".equals(str(c.get("key")))) publicElecGap = intVal(c.get("gap"));
            if ("专业选修".equals(str(c.get("key")))) majorElecGap = intVal(c.get("gap"));
        }

        // 本学期在修课程：同课程名只算一次，与「我的课程」展示口径一致
        List<Map<String, Object>> currentCourses = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Enrollment e : enrollmentRepo.findByStudentId(studentId)) {
            if (curSem > 0 && !Objects.equals(e.getSemesterNo(), curSem)) continue;
            String status = str(e.getStatus());
            if (!"approved".equals(status) && !"pending".equals(status)) continue;
            Course c = courseService.findById(e.getCourseId());
            if (c == null || c.getName() == null || !seen.add(c.getName())) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", c.getName());
            item.put("category", str(c.getCategory()));
            item.put("credit", intVal(c.getCredit()));
            item.put("time", str(c.getTime()));
            item.put("status", status);
            currentCourses.add(item);
        }
        currentCourses.sort(Comparator.comparing(m -> str(m.get("name"))));

        // 成绩明细精简到报告需要的字段：避免把整份流水塞进提示词
        List<Map<String, Object>> detail = maps(gpaInfo.get("detail"));
        List<Map<String, Object>> failed = new ArrayList<>();
        List<Map<String, Object>> strongest = new ArrayList<>();
        for (Map<String, Object> d : detail) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", str(d.get("courseName")));
            item.put("score", d.get("totalScore"));
            item.put("credit", intVal(d.get("credit")));
            item.put("passed", Boolean.TRUE.equals(d.get("passed")));
            if (!Boolean.TRUE.equals(d.get("passed"))) failed.add(item);
            else strongest.add(item);
        }
        strongest.sort((a, b) -> Double.compare(num(b.get("score")), num(a.get("score"))));
        failed.sort(Comparator.comparing(m -> num(m.get("score"))));
        List<Map<String, Object>> top = new ArrayList<>(strongest.subList(0, Math.min(4, strongest.size())));
        List<Map<String, Object>> weak = new ArrayList<>(failed.subList(0, Math.min(6, failed.size())));

        List<String> missingRequired = strings(sum.get("missingRequired"));
        int round = enrollmentService.getSystemConfig().getCurrentRound() == null
                ? 1 : enrollmentService.getSystemConfig().getCurrentRound();
        int usedPoints, remainingPoints;
        try {
            usedPoints = enrollmentService.getUsedPoints(studentId, round);
            remainingPoints = enrollmentService.getRemainingPoints(studentId, round);
        } catch (Exception e) {
            usedPoints = 0;
            remainingPoints = EnrollmentService.POINTS_PER_ROUND;
        }

        List<Map<String, Object>> recommend = new ArrayList<>();
        for (Map<String, Object> c : maps(sum.get("recommend"))) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", str(c.get("name")));
            item.put("credit", intVal(c.get("credit")));
            recommend.add(item);
            if (recommend.size() >= 4) break;
        }

        List<Map<String, Object>> semesters = new ArrayList<>();
        for (Map<String, Object> s : maps(sum.get("semesters"))) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("no", intVal(s.get("semesterNo")));
            item.put("passed", intVal(s.get("passed")));
            item.put("total", intVal(s.get("total")));
            item.put("credits", intVal(s.get("credits")));
            item.put("earned", intVal(s.get("earned")));
            semesters.add(item);
        }

        double gpa = num(gpaInfo.get("gpa"));
        Integer rankPct = ranking.get("percentile") == null ? null : (int) num(ranking.get("percentile"));
        int gapCredits = intVal(total.get("gap"));
        boolean graduated = Boolean.TRUE.equals(sum.get("graduated"));

        Map<String, Object> snap = new LinkedHashMap<>();
        snap.put("student", Map.of(
                "name", str(student.getName()), "no", str(student.getNo()),
                "college", str(student.getCollege()), "major", str(student.getMajor()),
                "grade", student.getGrade() == null ? 0 : student.getGrade()));
        snap.put("semesterNo", curSem);
        snap.put("semesterLabel", semLabel);
        snap.put("schooling", str(sum.get("requirementLabel")));
        snap.put("gpa", Map.of("value", gpa, "courseCount", intVal(gpaInfo.get("courseCount")),
                "totalCredit", intVal(gpaInfo.get("totalCredit"))));
        snap.put("ranking", Map.of("rank", ranking.get("rank") == null ? 0 : ranking.get("rank"),
                "total", intVal(ranking.get("total")), "percentile", rankPct == null ? 0 : rankPct));
        Map<String, Object> grad = new LinkedHashMap<>();
        grad.put("earned", intVal(total.get("earned")));
        grad.put("required", intVal(total.get("required")));
        grad.put("gap", gapCredits);
        grad.put("percent", intVal(total.get("percent")));
        grad.put("graduated", graduated);
        grad.put("categories", cats);
        snap.put("graduation", grad);
        snap.put("missingRequired", missingRequired);
        snap.put("failedCourses", weak);
        snap.put("failedCount", failed.size());
        snap.put("topCourses", top);
        snap.put("currentCourses", currentCourses);
        snap.put("semesters", semesters);
        snap.put("points", Map.of("round", round, "total", EnrollmentService.POINTS_PER_ROUND,
                "used", usedPoints, "remaining", remainingPoints));
        snap.put("recommendCourses", recommend);
        snap.put("risks", buildRisks(gapCredits, gpa, rankPct, failed.size(), missingRequired,
                publicElecGap, majorElecGap, currentCourses.size(), graduated, remainingPoints));
        return snap;
    }

    // ============ 可独立单测的纯逻辑 ============

    /** 本地可解释的风险提示：不交给大模型臆断，保证数字与页面口径一致 */
    static List<Map<String, Object>> buildRisks(int gapCredits, double gpa, Integer rankPct, int failedCount,
                                                List<String> missingRequired, int publicElecGap,
                                                int majorElecGap, int courseCount,
                                                boolean graduated, int remainingPoints) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (graduated) {
            out.add(risk("ok", "毕业要求已达标", "三类学分与培养方案必修均已满足，可按流程提交毕业申请。"));
            return out;
        }
        int missing = missingRequired == null ? 0 : missingRequired.size();
        if (missing > 0) {
            out.add(risk("high", "必修仍有 " + missing + " 门未通过",
                    "培养方案中的必修课必须逐门通过，当前缺口：" + String.join("、", missingRequired.subList(0, Math.min(3, missing))) + "。"));
        }
        if (failedCount > 0) {
            out.add(risk(failedCount >= 3 ? "high" : "medium", "有 " + failedCount + " 门课程总评未达 60",
                    "挂科会计入 GPA 分母，需通过补考或重修取得有效通过记录。"));
        }
        if (gapCredits > 0) {
            out.add(risk("medium", "毕业学分还差 " + gapCredits + " 学分", "按必修、公共选修、专业选修分类补齐，不能用一类超额抵扣另一类缺口。"));
        }
        if (gpa > 0 && gpa < 2.8) {
            out.add(risk("medium", "GPA " + gpa + " 低于 2.8", "优先提升低分课程，避免影响评奖与推免资格。"));
        }
        if (rankPct != null && rankPct >= 75) {
            out.add(risk("medium", "专业排名相对靠后", "与同专业同学的差距主要来自已修课程绩点，建议先处理低分课。"));
        }
        if (publicElecGap > 0) out.add(risk("low", "公共选修还差 " + publicElecGap + " 学分", "通识选修是自主选课空间，可优先在高学分课程中补齐。"));
        if (majorElecGap > 0) out.add(risk("low", "专业选修还差 " + majorElecGap + " 学分", "按培养方案排定的专业选修逐门修读即可。"));
        if (courseCount > 7) out.add(risk("low", "本学期在修 " + courseCount + " 门课程", "课程较多，注意上课时间与考核周冲突，预留复习时间。"));
        if (remainingPoints > 0) out.add(risk("low", "本轮还有 " + remainingPoints + " 积分可用", "投分只影响录取优先级，结合录取概率模拟合理分配。"));
        if (out.isEmpty()) out.add(risk("ok", "各项指标正常", "保持当前选课与修读节奏，按培养方案推进即可。"));
        return out;
    }

    /** 从大模型回复里抽出 JSON；容忍 ```json 代码块与前后解释文字，失败返回 null */
    static Map<String, Object> parseAiResponse(String reply) {
        if (reply == null || reply.isBlank()) return null;
        String s = reply.trim();
        int start = s.indexOf('{');
        int end = s.lastIndexOf('}');
        if (start < 0 || end <= start) return null;
        try {
            JsonNode root = OM.readTree(s.substring(start, end + 1));
            if (!root.isObject()) return null;
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("summary", text(root.path("summary"), ""));
            out.put("highlights", nodes(root.path("highlights"), 6));
            out.put("sections", nodes(root.path("sections"), 5));
            out.put("suggestions", stringsNode(root.path("suggestions"), 6));
            return out;
        } catch (Exception e) {
            return null;
        }
    }

    /** 规则版报告：同一份快照，AI 不可用时也能完整展示 */
    static Map<String, Object> fallbackReport(Map<String, Object> snap) {
        Map<String, Object> gpa = map(snap.get("gpa"));
        Map<String, Object> rank = map(snap.get("ranking"));
        Map<String, Object> grad = map(snap.get("graduation"));
        List<Map<String, Object>> risks = maps(snap.get("risks"));
        List<Map<String, Object>> failed = maps(snap.get("failedCourses"));
        List<Map<String, Object>> current = maps(snap.get("currentCourses"));
        List<Map<String, Object>> recommend = maps(snap.get("recommendCourses"));
        Map<String, Object> points = map(snap.get("points"));
        String label = str(snap.get("semesterLabel"));

        StringBuilder sb = new StringBuilder();
        sb.append("截至").append(label.isBlank() ? "当前阶段" : label).append("，")
                .append("你已修读 ").append(intVal(gpa.get("courseCount"))).append(" 门课程，")
                .append("GPA ").append(num(gpa.get("value"))).append("。")
                .append("毕业进度 ").append(intVal(grad.get("percent"))).append("%（")
                .append(intVal(grad.get("earned"))).append("/").append(intVal(grad.get("required"))).append(" 学分）。");
        if (Boolean.TRUE.equals(grad.get("graduated"))) sb.append("毕业要求已全部达标。");
        else sb.append("当前还有 ").append(intVal(grad.get("gap"))).append(" 学分缺口，需按分类继续补齐。");

        List<Map<String, Object>> highlights = new ArrayList<>();
        for (Map<String, Object> r : risks) {
            Map<String, Object> h = new LinkedHashMap<>();
            h.put("title", str(r.get("title")));
            h.put("detail", str(r.get("detail")));
            h.put("level", str(r.get("level")));
            highlights.add(h);
            if (highlights.size() >= 5) break;
        }

        List<Map<String, Object>> sections = new ArrayList<>();
        Map<String, Object> s1 = new LinkedHashMap<>();
        s1.put("heading", "一、学业表现");
        List<String> b1 = new ArrayList<>();
        b1.add("GPA " + num(gpa.get("value")) + "，累计修读 " + intVal(gpa.get("totalCredit")) + " 学分。");
        int total = intVal(rank.get("total"));
        b1.add(total > 0 ? "专业排名 " + intVal(rank.get("rank")) + "/" + total + "（前 " + intVal(rank.get("percentile")) + "%）。"
                : "专业排名暂无数据。");
        b1.add(failed.isEmpty() ? "当前没有低于 60 分的有效成绩记录。" : "低分课程：" + names(failed, 4) + "。");
        s1.put("bullets", b1);
        sections.add(s1);

        Map<String, Object> s2 = new LinkedHashMap<>();
        s2.put("heading", "二、毕业进度");
        List<String> b2 = new ArrayList<>();
        b2.add("毕业总进度 " + intVal(grad.get("percent")) + "%：已获 " + intVal(grad.get("earned"))
                + " / 要求 " + intVal(grad.get("required")) + " 学分。");
        for (Map<String, Object> c : maps(grad.get("categories"))) {
            b2.add(str(c.get("key")) + "：" + str(c.get("earned")) + "/" + str(c.get("required"))
                    + " 学分" + (Boolean.TRUE.equals(c.get("done")) ? "（已达标）" : "（差 " + c.get("gap") + " 学分）") + "。");
        }
        List<String> missing = strings(snap.get("missingRequired"));
        if (!missing.isEmpty()) b2.add("必修未通过：" + String.join("、", missing.subList(0, Math.min(5, missing.size()))) + "。");
        s2.put("bullets", b2);
        sections.add(s2);

        Map<String, Object> s3 = new LinkedHashMap<>();
        s3.put("heading", "三、选课与行动建议");
        List<String> b3 = new ArrayList<>();
        b3.add("本学期在修 " + current.size() + " 门课程：" + names(current, 5) + "。");
        b3.add("本轮积分剩余 " + intVal(points.get("remaining")) + " / " + intVal(points.get("total")) + "，投分前可用录取概率模拟做比较。");
        if (!recommend.isEmpty()) b3.add("通识选修可优先关注：" + names(recommend, 3) + "。");
        if (!failed.isEmpty()) b3.add("低分课程优先安排补考或跟班重修，取得有效通过记录后再计毕业学分。");
        s3.put("bullets", b3);
        sections.add(s3);

        List<String> suggestions = new ArrayList<>();
        for (Map<String, Object> r : risks) {
            String detail = str(r.get("detail"));
            if (!detail.isBlank()) suggestions.add(detail);
            if (suggestions.size() >= 5) break;
        }
        if (suggestions.isEmpty()) suggestions.add("保持当前节奏，按培养方案逐学期推进。");

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("summary", sb.toString());
        out.put("highlights", highlights);
        out.put("sections", sections);
        out.put("suggestions", suggestions);
        return out;
    }

    // ============ 小工具 ============

    private static final String SYSTEM_PROMPT = """
            你是高校教务处的学业分析师。请基于给定的学业数据快照，用中文写一份结构化学业诊断报告。
            硬性要求：
            1. 只使用数据中的事实与数字，不要编造课程、分数、政策或不存在的要求；数据缺失就写"暂无数据"。
            2. 严格输出一个 JSON 对象，不要 markdown 代码块，不要任何 JSON 之外的文字。
            3. JSON 结构固定：
               {"summary":"120字以内的总体评价",
                "highlights":[{"title":"重点提示","detail":"具体说明","level":"high|medium|low|ok"}],
                "sections":[{"heading":"一、学业表现","bullets":["...","..."]},
                            {"heading":"二、毕业进度","bullets":["...","..."]},
                            {"heading":"三、选课与行动建议","bullets":["...","..."]}],
                "suggestions":["可执行建议1","可执行建议2","可执行建议3"]}
            4. highlights 最多 5 条，只引用快照 risks 中的事实；sections 固定 3 段，每段 2~4 条，每条不超过 60 字；
               suggestions 3~5 条，具体可执行，语气鼓励、不带歧视或攻击性。
            """;

    private static Map<String, Object> risk(String level, String title, String detail) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("level", level);
        m.put("title", title);
        m.put("detail", detail);
        return m;
    }

    private static List<Map<String, Object>> nodes(JsonNode node, int limit) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (node == null || !node.isArray()) return out;
        for (JsonNode n : node) {
            if (!n.isObject()) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            n.fields().forEachRemaining(e -> m.put(e.getKey(), e.getValue().isValueNode() ? e.getValue().asText() : e.getValue().toString()));
            if (m.containsKey("bullets")) m.put("bullets", stringsNode(n.path("bullets"), 6));
            out.add(m);
            if (out.size() >= limit) break;
        }
        return out;
    }

    private static List<String> stringsNode(JsonNode node, int limit) {
        List<String> out = new ArrayList<>();
        if (node == null || !node.isArray()) return out;
        for (JsonNode n : node) {
            String s = n.asText("").trim();
            if (!s.isBlank()) out.add(s);
            if (out.size() >= limit) break;
        }
        return out;
    }

    private static String text(JsonNode node, String dft) {
        return node == null || node.isMissingNode() ? dft : node.asText(dft);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object o) {
        return o instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> maps(Object o) {
        if (!(o instanceof List<?> list)) return List.of();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object x : list) if (x instanceof Map<?, ?>) out.add((Map<String, Object>) x);
        return out;
    }

    private static List<String> strings(Object o) {
        List<String> out = new ArrayList<>();
        if (o instanceof List<?> list) for (Object x : list) if (x != null) out.add(String.valueOf(x));
        return out;
    }

    private static String names(List<Map<String, Object>> list, int limit) {
        List<String> out = new ArrayList<>();
        for (Map<String, Object> m : list) {
            String n = str(m.get("name"));
            if (!n.isBlank()) out.add(n);
            if (out.size() >= limit) break;
        }
        return String.join("、", out);
    }

    private static int intVal(Object o) {
        if (o == null) return 0;
        if (o instanceof Number n) return n.intValue();
        try { return Integer.parseInt(String.valueOf(o)); } catch (Exception e) { return 0; }
    }

    private static double num(Object o) {
        if (o == null) return 0;
        if (o instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(String.valueOf(o)); } catch (Exception e) { return 0; }
    }

    private static String str(Object o) { return o == null ? "" : String.valueOf(o); }

    private static String shortMsg(String msg) {
        String s = msg == null ? "未知错误" : msg;
        return s.length() > 60 ? s.substring(0, 60) + "…" : s;
    }

    private String toJson(Object o) {
        try { return OM.writeValueAsString(o); } catch (Exception e) { return "{}"; }
    }
}
