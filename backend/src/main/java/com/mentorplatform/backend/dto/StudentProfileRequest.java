package com.mentorplatform.backend.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StudentProfileRequest {

    @NotBlank(message = "Bio is required")
    @Size(max = 2000)
    private String bio;

    @Size(max = 1000)
    private String skills;

    @NotBlank(message = "Education is required")
    @Size(max = 255)
    private String education;

    @NotBlank(message = "Learning goals are required")
    @Size(max = 2000)
    private String learningGoals;

    @NotBlank(message = "Experience level is required")
    @Pattern(
        regexp = "BEGINNER|INTERMEDIATE|ADVANCED",
        message = "Experience level must be BEGINNER, INTERMEDIATE or ADVANCED"
    )
    private String experienceLevel;
}