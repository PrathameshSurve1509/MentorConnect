package com.mentorplatform.backend.service;

import com.mentorplatform.backend.dto.ChatMessageRequest;
import com.mentorplatform.backend.dto.ChatMessageResponse;

import com.mentorplatform.backend.model.MentoringSession;
import com.mentorplatform.backend.model.SessionMessage;
import com.mentorplatform.backend.model.User;

import com.mentorplatform.backend.repository.MentoringSessionRepository;
import com.mentorplatform.backend.repository.SessionMessageRepository;
import com.mentorplatform.backend.repository.UserRepository;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class SessionChatService {

    private final SessionMessageRepository messageRepository;

    private final MentoringSessionRepository sessionRepository;

    private final UserRepository userRepository;

    private final SessionRoomService sessionRoomService;

    private static final int MAX_MESSAGE_LENGTH = 4000;

    private static final int HISTORY_LIMIT = 100;

    // ================= CONSTRUCTOR =================

    public SessionChatService(
            SessionMessageRepository messageRepository,
            MentoringSessionRepository sessionRepository,
            UserRepository userRepository,
            SessionRoomService sessionRoomService
    ) {

        this.messageRepository = messageRepository;

        this.sessionRepository = sessionRepository;

        this.userRepository = userRepository;

        this.sessionRoomService = sessionRoomService;

    }

    // ================= SEND MESSAGE =================

    @Transactional
    public ChatMessageResponse sendMessage(

            Long sessionId,

            Long userId,

            ChatMessageRequest request

    ) {

        // Validate session access

        validateRoomAccess(sessionId, userId);

        // Validate message

        if (request == null ||
                request.getMessage() == null ||
                request.getMessage().isBlank()) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Message cannot be empty."

            );

        }

        if (request.getMessage().length()
                > MAX_MESSAGE_LENGTH) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Message cannot exceed 4000 characters."

            );

        }

        String content = request.getMessage().strip();

        // Find session

        MentoringSession session =
                sessionRepository.findById(sessionId)

                        .orElseThrow(() ->
                                new ResponseStatusException(

                                        HttpStatus.NOT_FOUND,

                                        "Session not found."

                                )
                        );

        // Find authenticated sender

        User sender =
                userRepository.findById(userId)

                        .orElseThrow(() ->
                                new ResponseStatusException(

                                        HttpStatus.NOT_FOUND,

                                        "Sender not found."

                                )
                        );

        // Create message

        SessionMessage message =
                new SessionMessage();

        message.setSession(session);

        message.setSender(sender);

        message.setMessage(content);

        // Save message in PostgreSQL

        SessionMessage savedMessage =
                messageRepository.save(message);

        return convertToResponse(savedMessage);

    }

    // ================= GET CHAT HISTORY =================

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getChatHistory(

            Long sessionId,

            Long userId

    ) {

        // Validate session access

        validateRoomAccess(sessionId, userId);

        // Retrieve latest 100 messages

        List<SessionMessage> messages =
                new ArrayList<>(

                        messageRepository
                                .findBySessionIdOrderByCreatedAtDescIdDesc(

                                        sessionId,

                                        PageRequest.of(
                                                0,
                                                HISTORY_LIMIT
                                        )

                                )

                );

        // Display oldest to newest

        Collections.reverse(messages);

        return messages.stream()

                .map(this::convertToResponse)

                .toList();

    }

    // ================= VALIDATE ROOM ACCESS =================

    private void validateRoomAccess(

            Long sessionId,

            Long userId

    ) {

        if (sessionId == null ||
                userId == null ||
                !sessionRoomService.canAccessRoom(
                        sessionId,
                        userId
                )) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "You cannot access this session chat."

            );

        }

    }

    // ================= CONVERT ENTITY TO DTO =================

    private ChatMessageResponse convertToResponse(

            SessionMessage message

    ) {

        return new ChatMessageResponse(

                message.getId(),

                message.getSession().getId(),

                message.getSender().getId(),

                message.getSender().getName(),

                message.getSender().getRole().name(),

                message.getMessage(),

                message.getCreatedAt()

        );

    }

}