package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.ChatMessageRequest;
import com.mentorplatform.backend.dto.ChatMessageResponse;

import com.mentorplatform.backend.service.SessionChatService;

import jakarta.validation.Valid;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class SessionChatController {

    private final SessionChatService sessionChatService;

    private final SimpMessagingTemplate messagingTemplate;

    // ================= CONSTRUCTOR =================

    public SessionChatController(

            SessionChatService sessionChatService,

            SimpMessagingTemplate messagingTemplate

    ) {

        this.sessionChatService = sessionChatService;

        this.messagingTemplate = messagingTemplate;

    }

    // ================= SEND CHAT MESSAGE =================

    @MessageMapping("/session/{sessionId}/chat")
    public void sendMessage(

            @DestinationVariable Long sessionId,

            @Valid @Payload ChatMessageRequest request,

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

        // ================= SAVE MESSAGE =================

        ChatMessageResponse savedMessage =
                sessionChatService.sendMessage(

                        sessionId,

                        userId,

                        request

                );

        // ================= BROADCAST MESSAGE =================

        messagingTemplate.convertAndSend(

                "/topic/session/" +
                        sessionId +
                        "/chat",

                savedMessage

        );

    }

}