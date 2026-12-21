package com.mentorplatform.backend.dto;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.Instant;

@Getter
@AllArgsConstructor
public class ChatMessageResponse {

    private Long id;

    private Long sessionId;

    private Long senderId;

    private String senderName;

    private String senderRole;

    private String message;

    private Instant createdAt;

}