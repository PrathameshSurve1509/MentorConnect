package com.mentorplatform.backend.security;

import com.mentorplatform.backend.model.User;
import com.mentorplatform.backend.repository.UserRepository;
import com.mentorplatform.backend.service.SessionRoomService;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtService jwtService;

    private final UserRepository userRepository;

    private final SessionRoomService sessionRoomService;

    private final WebSocketSessionRegistry sessionRegistry;

    // ================= ALLOWED DESTINATIONS =================

    private static final Pattern SEND_PATTERN =
            Pattern.compile(
                    "^/app/session/([1-9][0-9]*)/(chat|code|signal|presence)$"
            );

    private static final Pattern SUBSCRIBE_PATTERN =
            Pattern.compile(
                    "^/topic/session/([1-9][0-9]*)/(chat|code|signal|presence)$"
            );

    // ================= CONSTRUCTOR =================

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            UserRepository userRepository,
            SessionRoomService sessionRoomService,
            WebSocketSessionRegistry sessionRegistry
    ) {

        this.jwtService = jwtService;

        this.userRepository = userRepository;

        this.sessionRoomService = sessionRoomService;

        this.sessionRegistry = sessionRegistry;
    }

    // ================= INTERCEPT MESSAGE =================

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();

        String webSocketSessionId =
                accessor.getSessionId();

        // ================= CONNECT =================

        if (StompCommand.CONNECT.equals(command) ||
                StompCommand.STOMP.equals(command)) {

            if (webSocketSessionId == null) {

                throw new AccessDeniedException(
                        "WebSocket session unavailable."
                );
            }

            if (sessionRegistry.isRegistered(
                    webSocketSessionId
            )) {

                throw new AccessDeniedException(
                        "WebSocket session already authenticated."
                );
            }

            String authHeader =
                    accessor.getFirstNativeHeader(
                            "Authorization"
                    );

            if (authHeader == null ||
                    !authHeader.startsWith("Bearer ")) {

                throw new AccessDeniedException(
                        "Missing authentication token."
                );
            }

            String token = authHeader.substring(7);

            if (!jwtService.isTokenValid(token)) {

                throw new AccessDeniedException(
                        "Invalid or expired JWT token."
                );
            }

            Long userId =
                    jwtService.extractUserId(token);

            User user = userRepository
                    .findById(userId)
                    .orElseThrow(() ->
                            new AccessDeniedException(
                                    "User not found."
                            )
                    );

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(

                            user.getId().toString(),

                            null,

                            List.of(
                                    new SimpleGrantedAuthority(
                                            "ROLE_" +
                                            user.getRole().name()
                                    )
                            )
                    );

            accessor.setUser(authentication);

            // REGISTER AUTHENTICATED CONNECTION

            sessionRegistry.register(
                    webSocketSessionId,
                    user.getId(),
                    token
            );

            return message;
        }

        // ================= SEND AND SUBSCRIBE =================

        if (StompCommand.SEND.equals(command) ||
                StompCommand.SUBSCRIBE.equals(command)) {

            if (accessor.getUser() == null) {

                throw new AccessDeniedException(
                        "Authentication required."
                );
            }

            WebSocketSessionRegistry.SessionInfo sessionInfo =
                    sessionRegistry.getSession(
                            webSocketSessionId
                    );

            if (sessionInfo == null) {

                throw new AccessDeniedException(
                        "WebSocket session is not authenticated."
                );
            }

            if (!jwtService.isTokenValid(
                    sessionInfo.token()
            )) {

                sessionRegistry.remove(
                        webSocketSessionId
                );

                throw new AccessDeniedException(
                        "Authentication token has expired."
                );
            }

            Long userId = sessionInfo.userId();

            Long tokenUserId =
                    jwtService.extractUserId(
                            sessionInfo.token()
                    );

            if (!userId.equals(tokenUserId) ||
                    !userId.toString().equals(
                            accessor.getUser().getName()
                    )) {

                throw new AccessDeniedException(
                        "Invalid authenticated user."
                );
            }

            String destination =
                    accessor.getDestination();

            if (destination == null) {

                throw new AccessDeniedException(
                        "Invalid WebSocket destination."
                );
            }

            Pattern allowedPattern =
                    StompCommand.SEND.equals(command)
                            ? SEND_PATTERN
                            : SUBSCRIBE_PATTERN;

            Matcher matcher =
                    allowedPattern.matcher(destination);

            if (!matcher.matches()) {

                throw new AccessDeniedException(
                        "WebSocket destination not allowed."
                );
            }

            Long sessionId;

            try {

                sessionId =
                        Long.valueOf(matcher.group(1));

            } catch (NumberFormatException exception) {

                throw new AccessDeniedException(
                        "Invalid session ID."
                );
            }

            // VERIFY PRIVATE SESSION ACCESS

            if (!sessionRoomService.canAccessRoom(
                    sessionId,
                    userId
            )) {

                throw new AccessDeniedException(
                        "You cannot access this session room."
                );
            }

            return message;
        }

        // ================= DISCONNECT =================

        if (StompCommand.DISCONNECT.equals(command)) {

            sessionRegistry.remove(
                    webSocketSessionId
            );

            return message;
        }

        // ================= OTHER ALLOWED COMMANDS =================

        if (command == null ||
                StompCommand.UNSUBSCRIBE.equals(command)) {

            return message;
        }

        throw new AccessDeniedException(
                "Unsupported WebSocket command."
        );
    }
}