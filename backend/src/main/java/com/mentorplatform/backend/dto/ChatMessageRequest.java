package com.mentorplatform.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class ChatMessageRequest {

    @NotBlank(message = "Message cannot be empty")
    @Size(
            max = 4000,
            message = "Message cannot exceed 4000 characters"
    )
    private String message;

}