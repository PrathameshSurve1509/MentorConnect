package com.mentorplatform.backend.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class SecurityTestController {

    @GetMapping("/mentor/test")
    public Map<String, String> mentorTest(
            Authentication authentication) {

        return Map.of(
                "message", "Mentor access granted",
                "userId", authentication.getName()
        );
    }

    @GetMapping("/student/test")
    public Map<String, String> studentTest(
            Authentication authentication) {

        return Map.of(
                "message", "Student access granted",
                "userId", authentication.getName()
        );
    }

    @GetMapping("/protected/test")
    public Map<String, String> protectedTest(
            Authentication authentication) {

        return Map.of(
                "message", "Authenticated access granted",
                "userId", authentication.getName()
        );
    }
}