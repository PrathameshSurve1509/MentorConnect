package com.mentorplatform.backend.service;

import com.mentorplatform.backend.dto.SessionRoomResponse;
import com.mentorplatform.backend.model.MentoringSession;
import com.mentorplatform.backend.model.SessionStatus;
import com.mentorplatform.backend.repository.MentoringSessionRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
@Transactional(readOnly = true)
public class SessionRoomService {

    private final MentoringSessionRepository sessionRepository;

    public SessionRoomService(
            MentoringSessionRepository sessionRepository) {

        this.sessionRepository = sessionRepository;
    }

    // ================= JOIN SESSION =================

    public SessionRoomResponse joinSession(
            Long sessionId,
            Long userId) {

        MentoringSession session =
                validateSessionAccess(sessionId, userId);

        String currentUserRole =
                session.getMentor().getId().equals(userId)
                        ? "MENTOR"
                        : "STUDENT";

        String roomId = "session-" + session.getId();

        return new SessionRoomResponse(

                session.getId(),

                roomId,

                session.getTopic(),

                session.getMentor().getId(),

                session.getMentor().getName(),

                session.getStudent().getId(),

                session.getStudent().getName(),

                session.getStartTime(),

                session.getEndTime(),

                session.getStatus().name(),

                currentUserRole,

                "/session/" + session.getId()
        );
    }

    // ================= VALIDATE ACCESS =================

    private MentoringSession validateSessionAccess(
            Long sessionId,
            Long userId) {

        MentoringSession session =
                sessionRepository.findById(sessionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Session not found."
                                )
                        );

        boolean isMentor =
                session.getMentor()
                        .getId()
                        .equals(userId);

        boolean isStudent =
                session.getStudent()
                        .getId()
                        .equals(userId);

        if (!isMentor && !isStudent) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not a participant of this session."
            );
        }

        if (session.getStatus() != SessionStatus.APPROVED) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This session is not approved or is no longer active."
            );
        }

        Instant now = Instant.now();

        if (now.isBefore(session.getStartTime())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "The session has not started yet."
            );
        }

        if (!now.isBefore(session.getEndTime())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "The session has already ended."
            );
        }

        return session;
    }

    // ================= WEBSOCKET ACCESS =================

    public boolean canAccessRoom(
            Long sessionId,
            Long userId) {

        try {

            validateSessionAccess(sessionId, userId);

            return true;

        } catch (ResponseStatusException exception) {

            return false;
        }
    }
}