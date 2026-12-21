package com.mentorplatform.backend.dto;

import com.mentorplatform.backend.model.SessionStatus;

import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateSessionRequest {

    @NotNull(message = "Session status is required")
    private SessionStatus status;

}