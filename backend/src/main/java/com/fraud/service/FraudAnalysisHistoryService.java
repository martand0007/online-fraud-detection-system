
package com.fraud.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fraud.entity.FraudAnalysis;
import com.fraud.repository.FraudAnalysisRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class FraudAnalysisHistoryService {

    private final FraudAnalysisRepository repository;
    private final ObjectMapper objectMapper;

    public FraudAnalysisHistoryService(
            FraudAnalysisRepository repository,
            ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public FraudAnalysis saveAnalysis(
            String channel,
            String inputText,
            String phoneNumber,
            String senderEmail,
            String senderName,
            String subject,
            Integer durationSeconds,
            String direction,
            Map<String, Object> result) {

        FraudAnalysis analysis = new FraudAnalysis();

        analysis.setChannel(channel);
        analysis.setInputText(inputText);
        analysis.setPhoneNumber(phoneNumber);
        analysis.setSenderEmail(senderEmail);
        analysis.setSenderName(senderName);
        analysis.setSubject(subject);
        analysis.setDurationSeconds(durationSeconds);
        analysis.setDirection(direction);

        analysis.setMessageRisk(toDouble(result.get("messageRisk")));
        analysis.setUrlRisk(toDouble(result.get("urlRisk")));
        analysis.setRiskScore(toDouble(result.get("riskScore")));

        Object classification = result.get("classification");
        analysis.setClassification(
                classification == null ? null : classification.toString()
        );

        analysis.setUrlsJson(toJson(result.get("urls")));
        analysis.setReasonsJson(toJson(result.get("reasons")));

        return repository.save(analysis);
    }

    public List<FraudAnalysis> getAll() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public FraudAnalysis getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Fraud analysis not found with ID: " + id
                        )
                );
    }

    @Transactional
    public void deleteAll() {
        repository.deleteAll();
    }

    private Double toDouble(Object value) {
        if (value instanceof Number number) {
            return number.doubleValue();
        }

        if (value != null) {
            try {
                return Double.parseDouble(value.toString());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }

        return null;
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    "Could not convert analysis data to JSON", e
            );
        }
    }
}
