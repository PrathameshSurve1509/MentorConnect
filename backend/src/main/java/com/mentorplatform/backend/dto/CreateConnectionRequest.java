package com.mentorplatform.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateConnectionRequest {

    @NotNull(message = "Mentor ID is required")
    @Positive(message = "Mentor ID must be positive")
    private Long mentorId;

    @Size(
        max = 1000,
        message = "Message cannot exceed 1000 characters"
    )
    private String message;

}