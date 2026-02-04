package com.merchantstudio.api.controller;

import com.merchantstudio.api.service.GeminiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin(origins = "*") // Allow React to call
public class JobController {

    private final GeminiService geminiService;

    public JobController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/generate")
    public ResponseEntity<Map<String, String>> generate(@RequestBody Map<String, String> payload) {
        String prompt = payload.getOrDefault("prompt", "Describe a cool product.");
        String result = geminiService.generateContent(prompt);

        // In a real app, we would save to Supabase here using a Repository

        return ResponseEntity.ok(Map.of(
                "status", "success",
                "generated_content", result));
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Java Backend is Running");
    }
}
