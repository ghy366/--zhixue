package com.zhixue.repository;

import com.zhixue.entity.AiAcademicReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiAcademicReportRepository extends JpaRepository<AiAcademicReport, Long> {
    List<AiAcademicReport> findByStudentIdOrderByIdDesc(Long studentId);
    Optional<AiAcademicReport> findFirstByStudentIdOrderByIdDesc(Long studentId);
}
