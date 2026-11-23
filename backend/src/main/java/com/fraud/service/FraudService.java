package com.fraud.service;

import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class FraudService {

    private final MlService ml;

    public FraudService(MlService ml) {
        this.ml = ml;
    }

    public Map<String, Object> analyzeText(String text) {

        Map<?, ?> mlResult = ml.message(text);

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("messageRisk", mlResult.get("messageRisk"));
        result.put("urlRisk", mlResult.get("urlRisk"));
        result.put("riskScore", mlResult.get("finalRisk"));
        result.put("classification", mlResult.get("classification"));
        result.put("urls", mlResult.get("detectedUrls"));
        result.put("reasons", reasons(text));

        return result;
    }

    private List<String> reasons(String text) {

        String s = text == null ? "" : text.toLowerCase();

        List<String> reasons = new ArrayList<>();

        // Credential / OTP related language
        if (s.contains("otp")
                || s.contains("one-time password")
                || s.contains("one time password")
                || s.contains("pin")
                || s.contains("cvv")
                || s.contains("password")) {

            reasons.add("Credential or OTP request detected");
        }

        // Urgency / account threat language
        if (s.contains("urgent")
                || s.contains("immediately")
                || s.contains("hurry")
                || s.contains("act now")
                || s.contains("blocked")
                || s.contains("suspended")) {

            reasons.add("Urgency or account-threat language detected");
        }

        // Prize / reward language
        if (s.contains("prize")
                || s.contains("winner")
                || s.contains("reward")
                || s.contains("lottery")
                || s.contains("claim")) {

            reasons.add("Prize/reward language detected");
        }

        // URL detection
        if (s.matches(".*https?://[^\\s<>\"']+.*")) {
            reasons.add("URL detected and analyzed separately");
        }

        // No explanation triggered
        if (reasons.isEmpty()) {
            reasons.add("No high-level keyword explanation triggered");
        }

        return reasons;
    }
}
