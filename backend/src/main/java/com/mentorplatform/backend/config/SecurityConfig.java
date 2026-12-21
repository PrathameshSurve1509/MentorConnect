package com.mentorplatform.backend.config;

import com.mentorplatform.backend.security.JwtAuthenticationFilter;
import com.mentorplatform.backend.security.JwtService;
import com.mentorplatform.backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

    // ================= FRONTEND CONFIGURATION =================

    @Value("${app.cors.allowed-origins:http://localhost:3000}")
    private String allowedOrigins;

    // ================= SECURITY FILTER CHAIN =================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            UserRepository userRepository) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(
                        jwtService,
                        userRepository
                );

        http

            // ================= DISABLE DEFAULT AUTHENTICATION =================

            .csrf(AbstractHttpConfigurer::disable)

            .formLogin(AbstractHttpConfigurer::disable)

            .httpBasic(AbstractHttpConfigurer::disable)

            // ================= CORS CONFIGURATION =================

            .cors(cors -> cors
                .configurationSource(corsConfigurationSource())
            )

            // ================= STATELESS AUTHENTICATION =================

            .sessionManagement(session -> session
                .sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            // ================= EXCEPTION HANDLING =================

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint(
                    (request, response, authException) ->
                        response.setStatus(401)
                )

                .accessDeniedHandler(
                    (request, response, accessDeniedException) ->
                        response.setStatus(403)
                )

            )

            // ================= ENDPOINT AUTHORIZATION =================

            .authorizeHttpRequests(auth -> auth

                // Public endpoints

                .requestMatchers("/api/test", "/error")
                    .permitAll()

                // WebSocket handshake
                // JWT is validated during STOMP CONNECT.

                .requestMatchers("/ws", "/ws/**")
                    .permitAll()

                // Authentication endpoints

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // Mentor endpoints

                .requestMatchers("/api/mentor/**")
                    .hasRole("MENTOR")

                // Student endpoints

                .requestMatchers("/api/student/**")
                    .hasRole("STUDENT")

                // All remaining endpoints require authentication.

                .anyRequest()
                    .authenticated()

            )

            // ================= JWT AUTHENTICATION FILTER =================

            .addFilterBefore(
                jwtFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();

    }

    // ================= PASSWORD ENCODER =================

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();

    }

    // ================= CORS CONFIGURATION =================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config =
                new CorsConfiguration();

        List<String> origins =
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(origin -> !origin.isEmpty())
                        .distinct()
                        .toList();

        if (origins.isEmpty() || origins.contains("*")) {

            throw new IllegalStateException(
                    "Explicit frontend CORS origins are required."
            );

        }

        config.setAllowedOrigins(origins);

        config.setAllowedMethods(List.of(
                "GET",
                "POST",
                "PUT",
                "DELETE",
                "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
                "Authorization",
                "Content-Type",
                "Accept"
        ));

        config.setAllowCredentials(true);

        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                config
        );

        return source;

    }

}