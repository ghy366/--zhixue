package com.zhixue.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * AI 学业报告：一次生成对应一条记录，按学生归属保存，供历史回看。
 * content 存整份报告 JSON（结构化摘要 + 分段正文 + 数据快照），避免为展示层再建多张表。
 */
@Entity
@Table(name = "ai_academic_reports")
public class AiAcademicReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "title", length = 120)
    private String title;

    /** 实际生效的模型标签，auto 级联时记录"自动 · 智能级联" */
    @Column(name = "model_label", length = 160)
    private String modelLabel;

    /** ai = 大模型生成；template = AI 不可用时的规则兜底 */
    @Column(name = "source", length = 16)
    private String source;

    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public AiAcademicReport() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getModelLabel() { return modelLabel; }
    public void setModelLabel(String modelLabel) { this.modelLabel = modelLabel; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
