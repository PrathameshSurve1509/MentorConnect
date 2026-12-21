package com.mentorplatform.backend.dto;

import java.util.Map;

public record WebRTCSignal(

        String type,

        Map<String, Object> payload,

        Long senderId

) {
}