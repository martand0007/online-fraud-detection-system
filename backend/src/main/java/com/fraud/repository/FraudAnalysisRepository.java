
package com.fraud.repository;

import com.fraud.entity.FraudAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FraudAnalysisRepository
        extends JpaRepository<FraudAnalysis, Long> {

    List<FraudAnalysis> findAllByOrderByCreatedAtDesc();
}
