package com.zhixue.controller;

import com.zhixue.dto.ApiResponse;
import com.zhixue.entity.User;
import com.zhixue.repository.UserRepository;
import com.zhixue.service.AcademicReportService;
import com.zhixue.util.SessionStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * AI 学业报告（学生端）：聚合真实学业数据 → 大模型生成诊断 → 保存历史。
 * 数据口径来自既有服务，AI 不可用时由 AcademicReportService 自动降级为规则版报告。
 */
@RestController
@RequestMapping("/api/ai-report")
public class AiReportController {

    @Autowired private AcademicReportService reportService;
    @Autowired private UserRepository userRepo;

    /** 生成一份新报告；channel/model 可留空，走自动级联 */
    @PostMapping("/generate")
    public ApiResponse<Map<String, Object>> generate(@RequestBody(required = false) Map<String, Object> body,
                                                     @RequestHeader("Authorization") String token) {
        Long userId = userIdOf(token);
        User student = userId == null ? null : userRepo.findById(userId).orElse(null);
        if (student == null) return ApiResponse.fail("登录已过期，请重新登录");
        if (!"student".equals(student.getRole())) return ApiResponse.fail("仅学生可生成学业报告");
        try {
            String channel = body == null || body.get("channel") == null ? "" : String.valueOf(body.get("channel"));
            String model = body == null || body.get("model") == null ? "" : String.valueOf(body.get("model"));
            return ApiResponse.ok("学业报告已生成", reportService.generate(userId, channel, model));
        } catch (Exception e) {
            return ApiResponse.fail("报告生成失败：" + e.getMessage());
        }
    }

    /** 最新报告 */
    @GetMapping("/latest")
    public ApiResponse<Map<String, Object>> latest(@RequestHeader("Authorization") String token) {
        Long userId = userIdOf(token);
        if (userId == null) return ApiResponse.fail("登录已过期，请重新登录");
        return ApiResponse.ok(reportService.latest(userId));
    }

    /** 历史摘要列表 */
    @GetMapping("/history")
    public ApiResponse<List<Map<String, Object>>> history(@RequestHeader("Authorization") String token) {
        Long userId = userIdOf(token);
        if (userId == null) return ApiResponse.fail("登录已过期，请重新登录");
        return ApiResponse.ok(reportService.history(userId));
    }

    /** 回看指定报告（后端强制校验归属） */
    @GetMapping("/{id}")
    public ApiResponse<Map<String, Object>> detail(@PathVariable Long id,
                                                   @RequestHeader("Authorization") String token) {
        Long userId = userIdOf(token);
        if (userId == null) return ApiResponse.fail("登录已过期，请重新登录");
        Map<String, Object> r = reportService.detail(userId, id);
        return r == null ? ApiResponse.fail("报告不存在") : ApiResponse.ok(r);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<String> delete(@PathVariable Long id,
                                      @RequestHeader("Authorization") String token) {
        Long userId = userIdOf(token);
        if (userId == null) return ApiResponse.fail("登录已过期，请重新登录");
        return reportService.delete(userId, id)
                ? ApiResponse.ok("报告已删除", "ok")
                : ApiResponse.fail("报告不存在");
    }

    private Long userIdOf(String token) {
        if (token == null) return null;
        return SessionStore.getUserId(token.replace("Bearer ", "").trim());
    }
}
