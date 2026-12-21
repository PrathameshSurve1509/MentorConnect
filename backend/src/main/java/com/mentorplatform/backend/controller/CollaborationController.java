package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.CollaborationMessage;
import com.mentorplatform.backend.service.SessionRoomService;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Base64;
import java.util.Set;

@Controller
public class CollaborationController {

    private final SimpMessagingTemplate messagingTemplate;

    private final SessionRoomService sessionRoomService;

    private static final int MAX_PAYLOAD_LENGTH = 48_000;

    private static final Set<String> ALLOWED_TYPES =
            Set.of(
                    "SYNC_REQUEST",
                    "SYNC_RESPONSE",
                    "UPDATE",
                    "AWARENESS"
            );

    // ================= CONSTRUCTOR =================

    public CollaborationController(
            SimpMessagingTemplate messagingTemplate,
            SessionRoomService sessionRoomService
    ) {

        this.messagingTemplate = messagingTemplate;

        this.sessionRoomService = sessionRoomService;
    }

    // ================= COLLABORATIVE CODING =================

    @MessageMapping("/session/{sessionId}/code")
    public void handleCodeMessage(

            @DestinationVariable Long sessionId,

            @Payload CollaborationMessage message,

            Principal principal

    ) {

        // ================= AUTHENTICATION =================

        if (principal == null) {

            throw new AccessDeniedException(
                    "Authentication required."
            );
        }

        Long userId;

        try {

            userId = Long.valueOf(
                    principal.getName()
            );

        } catch (NumberFormatException exception) {

            throw new AccessDeniedException(
                    "Invalid authenticated user."
            );
        }

        // ================= ROOM ACCESS =================

        if (!sessionRoomService.canAccessRoom(
                sessionId,
                userId
        )) {

            throw new AccessDeniedException(
                    "You cannot access this session room."
            );
        }

        // ================= MESSAGE VALIDATION =================

        if (message == null ||
                message.type() == null ||
                message.payload() == null) {

            throw new IllegalArgumentException(
                    "Invalid collaboration message."
            );
        }

        if (!ALLOWED_TYPES.contains(message.type())) {

            throw new IllegalArgumentException(
                    "Unsupported collaboration message type."
            );
        }

        if (message.payload().isBlank() ||
                message.payload().length() > MAX_PAYLOAD_LENGTH) {

            throw new IllegalArgumentException(
                    "Invalid collaboration payload size."
            );
        }

        try {

            Base64.getDecoder().decode(
                    message.payload()
            );

        } catch (IllegalArgumentException exception) {

            throw new IllegalArgumentException(
                    "Invalid Base64 collaboration payload."
            );
        }

        // ================= SECURE MESSAGE =================

        CollaborationMessage outgoingMessage =
                new CollaborationMessage(

                        message.type(),

                        message.payload(),

                        userId

                );

        // ================= BROADCAST TO SESSION =================

        messagingTemplate.convertAndSend(

                "/topic/session/" +
                        sessionId +
                        "/code",

                outgoingMessage

        );
    }
}