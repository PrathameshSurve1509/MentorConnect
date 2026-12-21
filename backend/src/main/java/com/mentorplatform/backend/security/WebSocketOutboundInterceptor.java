package com.mentorplatform.backend.security;

import com.mentorplatform.backend.service.SessionRoomService;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class WebSocketOutboundInterceptor
        implements ChannelInterceptor {

    private final JwtService jwtService;

    private final SessionRoomService sessionRoomService;

    private final WebSocketSessionRegistry sessionRegistry;

    // ================= ALLOWED DESTINATIONS =================

    private static final Pattern ROOM_PATTERN =
            Pattern.compile(
                "^/topic/session/([1-9][0-9]*)/(chat|code|signal|presence)$"
            );

    // ================= CONSTRUCTOR =================

    public WebSocketOutboundInterceptor(
            JwtService jwtService,
            SessionRoomService sessionRoomService,
            WebSocketSessionRegistry sessionRegistry) {

        this.jwtService = jwtService;
        this.sessionRoomService = sessionRoomService;
        this.sessionRegistry = sessionRegistry;
    }

    // ================= OUTBOUND SECURITY =================

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel) {

        SimpMessageHeaderAccessor accessor =
                SimpMessageHeaderAccessor.wrap(message);

        // Allow connection management messages.

        if (accessor.getMessageType()
                != SimpMessageType.MESSAGE) {

            return message;
        }

        // Validate destination.

        String destination = accessor.getDestination();

        if (destination == null) {
            return null;
        }

        Matcher matcher =
                ROOM_PATTERN.matcher(destination);

        if (!matcher.matches()) {
            return null;
        }

        // Identify the receiving WebSocket connection.

        String webSocketSessionId =
                accessor.getSessionId();

        if (webSocketSessionId == null) {
            return null;
        }

        // Retrieve authenticated connection information.

        WebSocketSessionRegistry.SessionInfo sessionInfo =
                sessionRegistry.getSession(
                        webSocketSessionId
                );

        if (sessionInfo == null) {
            return null;
        }

        try {

            String token = sessionInfo.token();

            // Validate JWT.

            if (!jwtService.isTokenValid(token)) {

                sessionRegistry.remove(
                        webSocketSessionId
                );

                return null;
            }

            Long userId = sessionInfo.userId();

            Long tokenUserId =
                    jwtService.extractUserId(token);

            // Verify authenticated identity.

            if (!userId.equals(tokenUserId)) {
                return null;
            }

            // Extract mentoring session ID.

            Long sessionId =
                    Long.valueOf(matcher.group(1));

            // Verify recipient's private room access.

            if (!sessionRoomService.canAccessRoom(
                    sessionId,
                    userId
            )) {

                return null;
            }

            // Allow authorized message delivery.

            return message;

        } catch (RuntimeException exception) {

            return null;
        }
    }
}