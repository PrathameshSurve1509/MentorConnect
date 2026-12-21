package com.mentorplatform.backend.dto;

public record CollaborationMessage(

        String type,

        String payload,

        Long senderId

) {
}