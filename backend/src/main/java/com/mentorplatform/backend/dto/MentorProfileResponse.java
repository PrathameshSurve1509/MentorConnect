package com.mentorplatform.backend.dto;

import lombok.Getter;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class MentorProfileResponse {

    private Long id;

    private Long userId;

    private String name;

    private String bio;

    private String skills;

    private Integer experience;

    private String designation;

    private String company;

    private boolean available;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}