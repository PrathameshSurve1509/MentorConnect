package com.mentorplatform.backend.security;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionRegistry {

    private final Map<String, SessionInfo> sessions =
            new ConcurrentHashMap<>();

    // ================= SESSION INFORMATION =================

    public record SessionInfo(
            Long userId,
            String token
    ) {
        @Override
        public String toString() {
            return "SessionInfo[userId=" + userId + "]";
        }
    }

    // ================= REGISTER SESSION =================

    public void register(
            String sessionId,
            Long userId,
            String token
    ) {

        if (sessionId == null ||
                userId == null ||
                token == null ||
                token.isBlank()) {

            throw new IllegalArgumentException(
                    "Invalid WebSocket session information."
            );
        }

        sessions.put(
                sessionId,
                new SessionInfo(userId, token)
        );
    }

    // ================= GET SESSION =================

    public SessionInfo getSession(String sessionId) {

        if (sessionId == null) {
            return null;
        }

        return sessions.get(sessionId);
    }

    // ================= REMOVE SESSION =================

    public void remove(String sessionId) {

        if (sessionId != null) {
            sessions.remove(sessionId);
        }
    }

    // ================= CHECK SESSION =================

    public boolean isRegistered(String sessionId) {

        return sessionId != null &&
                sessions.containsKey(sessionId);
    }

    // ================= DISCONNECT EVENT =================

    @EventListener
    public void handleDisconnect(
            SessionDisconnectEvent event
    ) {

        remove(event.getSessionId());
    }
}