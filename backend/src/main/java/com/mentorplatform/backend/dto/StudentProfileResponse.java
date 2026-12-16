package com.mentorplatform.backend.dto;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class StudentProfileResponse {

    private Long id;

    private Long userId;

    private String name;

    private String bio;

    private String skills;

    private String education;

    private String learningGoals;

    private String experienceLevel;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}