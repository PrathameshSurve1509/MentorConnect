package com.mentorplatform.backend.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class CreateSessionRequest {

    @NotNull(message = "Mentor ID is required")
    @Positive(message = "Mentor ID must be positive")
    private Long mentorId;

    @NotBlank(message = "Session topic is required")
    @Size(max = 255, message = "Topic cannot exceed 255 characters")
    private String topic;

    @Size(max = 2000, message = "Description cannot exceed 2000 characters")
    private String description;

    @NotNull(message = "Start time is required")
    @Future(message = "Start time must be in the future")
    private Instant startTime;

    @NotNull(message = "End time is required")
    @Future(message = "End time must be in the future")
    private Instant endTime;

}