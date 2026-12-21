package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.CreateSessionRequest;
import com.mentorplatform.backend.dto.UpdateSessionRequest;
import com.mentorplatform.backend.dto.SessionResponse;

import com.mentorplatform.backend.service.SessionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {

        this.sessionService = sessionService;

    }

    // ================= STUDENT APIs =================

    // Book a new session

    @PostMapping("/student/sessions")
    public ResponseEntity<SessionResponse> bookSession(
            @Valid @RequestBody CreateSessionRequest request,
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        SessionResponse response =
                sessionService.bookSession(studentId, request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);

    }

    // Get all student sessions

    @GetMapping("/student/sessions")
    public ResponseEntity<List<SessionResponse>> getStudentSessions(
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getStudentSessions(studentId)
        );

    }

    // Cancel a student session

    @PutMapping("/student/sessions/{sessionId}/cancel")
    public ResponseEntity<SessionResponse> cancelStudentSession(
            @PathVariable("sessionId") Long sessionId,
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.cancelStudentSession(
                        studentId,
                        sessionId
                )
        );

    }

    // Get upcoming student sessions

    @GetMapping("/student/sessions/upcoming")
    public ResponseEntity<List<SessionResponse>> getStudentUpcomingSessions(
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getStudentUpcomingSessions(
                        studentId
                )
        );

    }

    // Get completed student sessions

    @GetMapping("/student/sessions/completed")
    public ResponseEntity<List<SessionResponse>> getStudentCompletedSessions(
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getStudentCompletedSessions(
                        studentId
                )
        );

    }

    // Get student dashboard session statistics

    @GetMapping("/student/sessions/stats")
    public ResponseEntity<Map<String, Long>> getStudentSessionStats(
            Authentication authentication) {

        Long studentId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getStudentSessionStats(
                        studentId
                )
        );

    }

    // ================= MENTOR APIs =================

    // Get all mentor sessions

    @GetMapping("/mentor/sessions")
    public ResponseEntity<List<SessionResponse>> getMentorSessions(
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getMentorSessions(mentorId)
        );

    }

    // Get pending session requests

    @GetMapping("/mentor/sessions/pending")
    public ResponseEntity<List<SessionResponse>> getPendingSessions(
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getPendingSessions(mentorId)
        );

    }

    // Approve, reject, cancel or complete a session

    @PutMapping("/mentor/sessions/{sessionId}")
    public ResponseEntity<SessionResponse> updateMentorSession(
            @PathVariable("sessionId") Long sessionId,
            @Valid @RequestBody UpdateSessionRequest request,
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.updateMentorSession(
                        mentorId,
                        sessionId,
                        request
                )
        );

    }

    // Get upcoming mentor sessions

    @GetMapping("/mentor/sessions/upcoming")
    public ResponseEntity<List<SessionResponse>> getMentorUpcomingSessions(
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getMentorUpcomingSessions(
                        mentorId
                )
        );

    }

    // Get completed mentor sessions

    @GetMapping("/mentor/sessions/completed")
    public ResponseEntity<List<SessionResponse>> getMentorCompletedSessions(
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getMentorCompletedSessions(
                        mentorId
                )
        );

    }

    // Get mentor dashboard session statistics

    @GetMapping("/mentor/sessions/stats")
    public ResponseEntity<Map<String, Long>> getMentorSessionStats(
            Authentication authentication) {

        Long mentorId =
                Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                sessionService.getMentorSessionStats(
                        mentorId
                )
        );

    }

}