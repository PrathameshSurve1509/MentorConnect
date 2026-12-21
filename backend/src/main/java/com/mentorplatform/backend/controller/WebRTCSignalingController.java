package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.WebRTCSignal;
import com.mentorplatform.backend.service.SessionRoomService;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;
import java.util.Set;
import java.util.HashMap;

@Controller
public class WebRTCSignalingController {

    private final SimpMessagingTemplate messagingTemplate;

    private final SessionRoomService sessionRoomService;

    private static final Set<String> ALLOWED_SIGNAL_TYPES =
            Set.of(
                    "READY",
                    "OFFER",
                    "ANSWER",
                    "ICE_CANDIDATE",
                    "HANGUP",
                    "MEDIA_STATUS"
            );

    private static final int MAX_SDP_LENGTH = 48000;

    private static final int MAX_CANDIDATE_LENGTH = 4096;

    public WebRTCSignalingController(
            SimpMessagingTemplate messagingTemplate,
            SessionRoomService sessionRoomService
    ) {
        this.messagingTemplate = messagingTemplate;
        this.sessionRoomService = sessionRoomService;
    }

    // ================= HANDLE WEBRTC SIGNAL =================

    @MessageMapping("/session/{sessionId}/signal")
    public void handleSignal(

            @DestinationVariable Long sessionId,

            @Payload WebRTCSignal signal,

            Principal principal

    ) {

        // ================= AUTHENTICATION =================

        if (principal == null) {

            throw new AccessDeniedException(
                    "Authentication required."
            );

        }

        Long userId;

        try {

            userId = Long.valueOf(principal.getName());

        } catch (NumberFormatException exception) {

            throw new AccessDeniedException(
                    "Invalid authenticated user."
            );

        }

        // ================= SESSION ACCESS =================

        if (!sessionRoomService.canAccessRoom(
                sessionId, userId
        )) {

            throw new AccessDeniedException(
                    "You cannot access this session."
            );

        }

        // ================= VALIDATE SIGNAL =================

        if (signal == null ||
                signal.type() == null ||
                !ALLOWED_SIGNAL_TYPES.contains(signal.type())) {

            throw new IllegalArgumentException(
                    "Invalid WebRTC signal type."
            );

        }

        Map<String, Object> payload =
                validatePayload(signal);

        // ================= SECURE OUTGOING SIGNAL =================

        WebRTCSignal outgoingSignal =
                new WebRTCSignal(

                        signal.type(),

                        payload,

                        userId

                );

        // ================= BROADCAST SIGNAL =================

        messagingTemplate.convertAndSend(

                "/topic/session/" + sessionId + "/signal",

                outgoingSignal

        );

    }

    // ================= VALIDATE PAYLOAD =================

    private Map<String, Object> validatePayload(
            WebRTCSignal signal
    ) {

        Map<String, Object> payload = signal.payload();

        switch (signal.type()) {

            // ================= READY AND HANGUP =================

            case "READY":
            case "HANGUP":

                return Map.of();

            // ================= OFFER AND ANSWER =================

            case "OFFER":
            case "ANSWER":

                if (payload == null) {

                    throw new IllegalArgumentException(
                            "Missing SDP payload."
                    );

                }

                Object sdp = payload.get("sdp");

                if (!(sdp instanceof String sdpValue)
                        || sdpValue.isBlank()
                        || sdpValue.length() > MAX_SDP_LENGTH) {

                    throw new IllegalArgumentException(
                            "Invalid SDP payload."
                    );

                }

                String expectedType =
                        signal.type().equals("OFFER")
                                ? "offer"
                                : "answer";

                if (!expectedType.equals(payload.get("type"))) {

                    throw new IllegalArgumentException(
                            "Invalid SDP description type."
                    );

                }

                return Map.of(
                        "type", expectedType,
                        "sdp", sdpValue
                );

            // ================= ICE CANDIDATE =================

            case "ICE_CANDIDATE":

                if (payload == null) {

                    throw new IllegalArgumentException(
                            "Missing ICE candidate."
                    );

                }

                Object candidate = payload.get("candidate");

                if (!(candidate instanceof String candidateValue)
                        || candidateValue.isBlank()
                        || candidateValue.length() > MAX_CANDIDATE_LENGTH) {

                    throw new IllegalArgumentException(
                            "Invalid ICE candidate."
                    );

                }

                Object sdpMid = payload.get("sdpMid");

                Object sdpMLineIndex =
                        payload.get("sdpMLineIndex");

                Object usernameFragment =
                        payload.get("usernameFragment");

                if (sdpMid != null &&
                        (!(sdpMid instanceof String mid)
                                || mid.length() > 256)) {

                    throw new IllegalArgumentException(
                            "Invalid SDP media ID."
                    );

                }

                if (sdpMLineIndex != null &&
                        (!(sdpMLineIndex instanceof Integer index)
                                || index < 0
                                || index > 65535)) {

                    throw new IllegalArgumentException(
                            "Invalid SDP media line index."
                    );

                }

                if (sdpMid == null && sdpMLineIndex == null) {

                    throw new IllegalArgumentException(
                            "Missing ICE media identifier."
                    );

                }

                if (usernameFragment != null &&
                        (!(usernameFragment instanceof String fragment)
                                || fragment.length() > 256)) {

                    throw new IllegalArgumentException(
                            "Invalid ICE username fragment."
                    );

                }

                Map<String, Object> candidatePayload =
                        new HashMap<>();

                candidatePayload.put(
                        "candidate", candidateValue
                );

                candidatePayload.put(
                        "sdpMid", sdpMid
                );

                candidatePayload.put(
                        "sdpMLineIndex", sdpMLineIndex
                );

                candidatePayload.put(
                        "usernameFragment", usernameFragment
                );

                return candidatePayload;

            // ================= MEDIA STATUS =================

            case "MEDIA_STATUS":

                if (payload == null) {

                    throw new IllegalArgumentException(
                            "Missing media status payload."
                    );

                }

                Object cameraEnabled =
                        payload.get("cameraEnabled");

                Object microphoneEnabled =
                        payload.get("microphoneEnabled");

                if (!(cameraEnabled instanceof Boolean)
                        || !(microphoneEnabled instanceof Boolean)) {

                    throw new IllegalArgumentException(
                            "Invalid media status payload."
                    );

                }

                return Map.of(

                        "cameraEnabled", cameraEnabled,

                        "microphoneEnabled", microphoneEnabled

                );

            // ================= INVALID SIGNAL =================

            default:

                throw new IllegalArgumentException(
                        "Unsupported WebRTC signal."
                );

        }

    }

}