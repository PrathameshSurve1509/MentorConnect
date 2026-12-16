package com.mentorplatform.backend.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MentorProfileRequest {

    @NotBlank(message = "Bio is required")
    @Size(max = 2000)
    private String bio;

    @NotBlank(message = "Skills are required")
    @Size(max = 1000)
    private String skills;

    @NotNull(message = "Experience is required")
    @Min(value = 0)
    @Max(value = 70)
    private Integer experience;

    @NotBlank(message = "Designation is required")
    @Size(max = 255)
    private String designation;

    @Size(max = 255)
    private String company;

    @NotNull(message = "Availability is required")
    private Boolean available;
}