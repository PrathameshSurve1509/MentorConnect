package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.ChatMessageResponse;

import com.mentorplatform.backend.service.SessionChatService;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
public class SessionChatHistoryController {

    private final SessionChatService sessionChatService;

    // ================= CONSTRUCTOR =================

    public SessionChatHistoryController(
            SessionChatService sessionChatService
    ) {

        this.sessionChatService = sessionChatService;

    }

    // ================= GET CHAT HISTORY =================

    @GetMapping("/{sessionId}/messages")
    public ResponseEntity<List<ChatMessageResponse>>
    getChatHistory(

            @PathVariable Long sessionId,

            Authentication authentication

    ) {

        // Validate authentication

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            throw new ResponseStatusException(

                    HttpStatus.UNAUTHORIZED,

                    "Authentication required."

            );

        }

        Long userId;

        try {

            userId = Long.valueOf(
                    authentication.getName()
            );

        } catch (NumberFormatException exception) {

            throw new ResponseStatusException(

                    HttpStatus.UNAUTHORIZED,

                    "Invalid authenticated user."

            );

        }

        // Retrieve authorized chat history

        List<ChatMessageResponse> messages =
                sessionChatService.getChatHistory(

                        sessionId,

                        userId

                );

        return ResponseEntity.ok(messages);

    }

}