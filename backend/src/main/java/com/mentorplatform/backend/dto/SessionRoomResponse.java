package com.mentorplatform.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;

@Getter
@AllArgsConstructor
public class SessionRoomResponse {

    private Long sessionId;

    private String roomId;

    private String topic;

    private Long mentorId;

    private String mentorName;

    private Long studentId;

    private String studentName;

    private Instant startTime;

    private Instant endTime;

    private String status;

    private String currentUserRole;

    private String roomUrl;
}