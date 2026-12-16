package com.mentorplatform.backend.dto;

import com.mentorplatform.backend.model.ConnectionStatus;

import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateConnectionRequest {

    @NotNull(message = "Connection status is required")
    private ConnectionStatus status;

}