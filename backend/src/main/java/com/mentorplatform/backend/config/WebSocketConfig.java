package com.mentorplatform.backend.config;

import com.mentorplatform.backend.security.WebSocketAuthInterceptor;
import com.mentorplatform.backend.security.WebSocketOutboundInterceptor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;

import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.util.Arrays;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    // ================= FRONTEND CONFIGURATION =================

    @Value("${app.cors.allowed-origins:http://localhost:3000}")
    private String allowedOrigins;

    // ================= SECURITY INTERCEPTORS =================

    private final WebSocketAuthInterceptor
            webSocketAuthInterceptor;

    private final WebSocketOutboundInterceptor
            webSocketOutboundInterceptor;

    public WebSocketConfig(
            WebSocketAuthInterceptor
                    webSocketAuthInterceptor,
            WebSocketOutboundInterceptor
                    webSocketOutboundInterceptor) {

        this.webSocketAuthInterceptor =
                webSocketAuthInterceptor;

        this.webSocketOutboundInterceptor =
                webSocketOutboundInterceptor;

    }

    // ================= MESSAGE BROKER =================

    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry) {

        registry.enableSimpleBroker(
                "/topic",
                "/queue"
        );

        registry.setApplicationDestinationPrefixes(
                "/app"
        );

        registry.setUserDestinationPrefix(
                "/user"
        );

    }

    // ================= WEBSOCKET ENDPOINT =================

    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry) {

        String[] origins =
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(origin -> !origin.isEmpty())
                        .distinct()
                        .toArray(String[]::new);

        // Prevent unrestricted WebSocket origins.

        if (
                origins.length == 0 ||
                Arrays.asList(origins).contains("*")
        ) {

            throw new IllegalStateException(
                    "Explicit WebSocket origins are required."
            );

        }

        registry.addEndpoint("/ws")
                .setAllowedOrigins(origins)
                .withSockJS();

    }

    // ================= INCOMING SECURITY =================

    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration) {

        registration.interceptors(
                webSocketAuthInterceptor
        );

    }

    // ================= OUTGOING SECURITY =================

    @Override
    public void configureClientOutboundChannel(
            ChannelRegistration registration) {

        registration.interceptors(
                webSocketOutboundInterceptor
        );

    }

}