package com.mentorplatform.backend.dto;

import com.mentorplatform.backend.model.ConnectionStatus;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class ConnectionResponse {

    private Long id;

    // Student details

    private Long studentId;

    private String studentName;

    // Mentor details

    private Long mentorId;

    private String mentorName;

    // Connection details

    private String message;

    private ConnectionStatus status;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

}