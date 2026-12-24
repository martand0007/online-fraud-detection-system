
package com.fraud.controller;

import com.fraud.entity.FraudAnalysis;
import com.fraud.service.FraudAnalysisHistoryService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/fraud/history")
@CrossOrigin(origins = {
        "http://localhost:5173",
        "https://localhost:5173",
        "http://192.168.1.47:5173",
        "https://192.168.1.47:5173"
})
public class FraudHistoryController {

    private final FraudAnalysisHistoryService historyService;

    public FraudHistoryController(
            FraudAnalysisHistoryService historyService) {
        this.historyService = historyService;
    }

    // Get all analysis records
    @GetMapping
    public List<FraudAnalysis> getAllHistory() {
        return historyService.getAll();
    }

    // Get a specific analysis by ID
    @GetMapping("/{id}")
    public FraudAnalysis getHistoryById(@PathVariable Long id) {
        try {
            return historyService.getById(id);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    e.getMessage()
            );
        }
    }

    // Delete all analysis records
    @DeleteMapping
    public Map<String, String> deleteAllHistory() {
        historyService.deleteAll();

        return Map.of(
                "message",
                "All fraud analysis history deleted successfully"
        );
    }
}
