package com.zhixue.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * AI 学业报告的纯逻辑测试：JSON 解析、风险规则、规则版降级报告。
 * 这些方法不依赖数据库与大模型，保证 AI 不可用时演示链路仍可验证。
 */
class AcademicReportLogicTest {

    @Test
    @DisplayName("AI 返回标准 JSON 时解析出摘要、分段与建议")
    void parsesStructuredJson() {
        String reply = """
                {"summary":"总体平稳，优先补齐必修缺口。",
                 "highlights":[{"title":"必修未通过","detail":"还有 2 门必修未通过","level":"high"}],
                 "sections":[{"heading":"一、学业表现","bullets":["GPA 3.1","排名前 30%"]},
                             {"heading":"二、毕业进度","bullets":["还差 8 学分"]},
                             {"heading":"三、选课与行动建议","bullets":["优先通识选修"]}],
                 "suggestions":["先补考低分课程","合理分配积分"]}
                """;
        Map<String, Object> r = AcademicReportService.parseAiResponse(reply);
        assertNotNull(r);
        assertEquals("总体平稳，优先补齐必修缺口。", r.get("summary"));
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> sections = (List<Map<String, Object>>) r.get("sections");
        assertEquals(3, sections.size());
        @SuppressWarnings("unchecked")
        List<String> bullets = (List<String>) sections.get(0).get("bullets");
        assertEquals(List.of("GPA 3.1", "排名前 30%"), bullets);
    }

    @Test
    @DisplayName("AI 输出代码块与前后解释文字时仍能提取 JSON")
    void toleratesCodeFence() {
        String reply = "好的，报告如下：\n```json\n{\"summary\":\"可以毕业\",\"highlights\":[],\"sections\":[],\"suggestions\":[\"保持节奏\"]}\n```\n以上。";
        Map<String, Object> r = AcademicReportService.parseAiResponse(reply);
        assertNotNull(r);
        assertEquals("可以毕业", r.get("summary"));
    }

    @Test
    @DisplayName("AI 返回非 JSON 时解析失败，触发规则版兜底")
    void rejectsNonJson() {
        assertNull(AcademicReportService.parseAiResponse("抱歉，我暂时无法生成报告。"));
        assertNull(AcademicReportService.parseAiResponse(null));
    }

    @Test
    @DisplayName("风险规则按必修缺口、挂科与学分缺口给出高优先级提示")
    void buildsRisksFromSnapshot() {
        List<Map<String, Object>> risks = AcademicReportService.buildRisks(
                12, 2.5, 80, 3, List.of("高等数学", "大学英语"), 2, 4, 9, false, 30);
        assertFalse(risks.isEmpty());
        assertEquals("high", risks.get(0).get("level"));
        assertTrue(risks.stream().anyMatch(r -> "high".equals(r.get("level"))
                && String.valueOf(r.get("title")).contains("总评未达 60")));
        assertTrue(risks.stream().anyMatch(r -> String.valueOf(r.get("title")).contains("公共选修")));
        assertTrue(risks.stream().anyMatch(r -> String.valueOf(r.get("title")).contains("积分")));
    }

    @Test
    @DisplayName("已达标学生只返回毕业成功提示")
    void graduatedRiskIsOk() {
        List<Map<String, Object>> risks = AcademicReportService.buildRisks(
                0, 3.6, 10, 0, List.of(), 0, 0, 5, true, 20);
        assertEquals(1, risks.size());
        assertEquals("ok", risks.get(0).get("level"));
    }

    @Test
    @DisplayName("规则版报告复用快照数字且三段结构完整")
    void fallbackUsesSnapshotNumbers() {
        Map<String, Object> snap = new LinkedHashMap<>();
        snap.put("semesterLabel", "第 7 学期");
        snap.put("gpa", Map.of("value", 3.25, "courseCount", 24, "totalCredit", 70));
        snap.put("ranking", Map.of("rank", 6, "total", 40, "percentile", 15));
        snap.put("graduation", Map.of("earned", 96, "required", 120, "gap", 24,
                "percent", 80, "graduated", false,
                "categories", List.of(Map.of("key", "必修", "earned", 60, "required", 80,
                        "gap", 20, "done", false))));
        snap.put("risks", AcademicReportService.buildRisks(24, 3.25, 15, 1,
                List.of("数据结构"), 2, 4, 6, false, 30));
        snap.put("failedCourses", List.of(Map.of("name", "线性代数", "score", 55.0)));
        snap.put("currentCourses", List.of(Map.of("name", "机器学习", "credit", 3)));
        snap.put("recommendCourses", List.of(Map.of("name", "心理学导论", "credit", 3)));
        snap.put("points", Map.of("remaining", 30, "total", 50));
        snap.put("missingRequired", List.of("数据结构"));

        Map<String, Object> r = AcademicReportService.fallbackReport(snap);
        assertTrue(String.valueOf(r.get("summary")).contains("96/120"));
        assertEquals(3, ((List<?>) r.get("sections")).size());
        assertFalse(((List<?>) r.get("suggestions")).isEmpty());
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> highlights = (List<Map<String, Object>>) r.get("highlights");
        assertTrue(highlights.stream().anyMatch(h -> String.valueOf(h.get("title")).contains("24 学分")));
    }
}
