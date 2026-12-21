package com.mentorplatform.backend.dto;

import com.mentorplatform.backend.model.SessionStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.Instant;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class SessionResponse {

    private Long id;

    private Long studentId;

    private String studentName;

    private Long mentorId;

    private String mentorName;

    private String topic;

    private String description;

    private Instant startTime;

    private Instant endTime;

    private SessionStatus status;

    private String meetingLink;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

}