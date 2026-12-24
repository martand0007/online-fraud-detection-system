
package com.fraud.controller;

import com.fraud.dto.*;
import com.fraud.service.FraudService;
import com.fraud.service.FraudAnalysisHistoryService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/fraud")
@CrossOrigin(origins = {
        "http://localhost:5173",
        "https://localhost:5173",
        "http://192.168.1.47:5173",
        "https://192.168.1.47:5173"
})
public class FraudController {

    private final FraudService fraud;
    private final FraudAnalysisHistoryService historyService;

    public FraudController(
            FraudService fraud,
            FraudAnalysisHistoryService historyService) {
        this.fraud = fraud;
        this.historyService = historyService;
    }

    // SMS Analysis
    @PostMapping("/sms")
    public Map<String, Object> sms(@RequestBody SmsRequest req) {

        Map<String, Object> result =
                fraud.analyzeText(req.message());

        result.put("channel", "SMS");
        result.put("phoneNumber", req.phoneNumber());

        historyService.saveAnalysis(
                "SMS",
                req.message(),
                req.phoneNumber(),
                null,
                null,
                null,
                null,
                null,
                result
        );

        return result;
    }

    // Email Analysis
    @PostMapping("/email")
    public Map<String, Object> email(@RequestBody EmailRequest req) {

        String text =
                (req.subject() == null ? "" : req.subject())
                + "\n"
                + (req.body() == null ? "" : req.body());

        Map<String, Object> result =
                fraud.analyzeText(text);

        result.put("channel", "EMAIL");
        result.put("senderEmail", req.senderEmail());
        result.put("senderName", req.senderName());

        historyService.saveAnalysis(
                "EMAIL",
                text,
                null,
                req.senderEmail(),
                req.senderName(),
                req.subject(),
                null,
                null,
                result
        );

        return result;
    }

    // Call Analysis
    @PostMapping("/call")
    public Map<String, Object> call(@RequestBody CallRequest req) {

        Map<String, Object> result =
                fraud.analyzeText(req.transcript());

        result.put("channel", "CALL");
        result.put("phoneNumber", req.phoneNumber());
        result.put("durationSeconds", req.durationSeconds());
        result.put("direction", req.direction());

        historyService.saveAnalysis(
                "CALL",
                req.transcript(),
                req.phoneNumber(),
                null,
                null,
                null,
                req.durationSeconds(),
                req.direction(),
                result
        );

        return result;
    }

    // Live Call Transcript Analysis (does not save each chunk to History)
    @PostMapping("/call/live")
    public Map<String, Object> liveCall(@RequestBody CallRequest req) {

        if (req.transcript() == null || req.transcript().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transcript cannot be empty"
            );
        }

        Map<String, Object> result =
                fraud.analyzeText(req.transcript());

        result.put("channel", "CALL");
        result.put("live", true);

        return result;
    }

    // Common Event Ingestion API
    @PostMapping("/events")
    public Map<String, Object> ingestEvent(
            @Valid @RequestBody FraudEventRequest req) {

        String source = req.source().trim().toUpperCase();

        if (!source.equals("SMS")
                && !source.equals("EMAIL")
                && !source.equals("CALL")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Source must be SMS, EMAIL, or CALL"
            );
        }

        String content = req.content();

        if (source.equals("EMAIL")) {
            content = (req.subject() == null ? "" : req.subject())
                    + "\n"
                    + content;
        }

        Map<String, Object> result =
                fraud.analyzeText(content);

        result.put("channel", source);

        if (source.equals("SMS") || source.equals("CALL")) {
            result.put("phoneNumber", req.phoneNumber());
        }

        if (source.equals("EMAIL")) {
            result.put("senderEmail", req.senderEmail());
            result.put("senderName", req.senderName());
        }

        historyService.saveAnalysis(
                source,
                content,
                source.equals("SMS") || source.equals("CALL")
                        ? req.phoneNumber() : null,
                source.equals("EMAIL") ? req.senderEmail() : null,
                source.equals("EMAIL") ? req.senderName() : null,
                source.equals("EMAIL") ? req.subject() : null,
                source.equals("CALL") ? req.durationSeconds() : null,
                source.equals("CALL") ? req.direction() : null,
                result
        );

        return result;
    }

    // Backend Health Check
    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}


