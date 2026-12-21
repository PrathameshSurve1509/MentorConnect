package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.SessionRoomResponse;
import com.mentorplatform.backend.service.SessionRoomService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sessions")
public class SessionRoomController {

    private final SessionRoomService sessionRoomService;

    public SessionRoomController(
            SessionRoomService sessionRoomService) {

        this.sessionRoomService = sessionRoomService;
    }

    // ================= JOIN PRIVATE ROOM =================

    @PostMapping("/{sessionId}/join")
    public ResponseEntity<SessionRoomResponse> joinSession(
            @PathVariable Long sessionId,
            Authentication authentication) {

        Long userId = Long.valueOf(
                authentication.getName()
        );

        SessionRoomResponse response =
                sessionRoomService.joinSession(
                        sessionId,
                        userId
                );

        return ResponseEntity.ok(response);
    }

    // ================= GET ROOM DETAILS =================

    @GetMapping("/{sessionId}/room")
    public ResponseEntity<SessionRoomResponse> getRoomDetails(
            @PathVariable Long sessionId,
            Authentication authentication) {

        Long userId = Long.valueOf(
                authentication.getName()
        );

        SessionRoomResponse response =
                sessionRoomService.joinSession(
                        sessionId,
                        userId
                );

        return ResponseEntity.ok(response);
    }
}