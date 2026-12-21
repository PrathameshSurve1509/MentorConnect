package com.mentorplatform.backend.service;

import com.mentorplatform.backend.dto.CreateSessionRequest;
import com.mentorplatform.backend.dto.UpdateSessionRequest;
import com.mentorplatform.backend.dto.SessionResponse;

import com.mentorplatform.backend.model.ConnectionStatus;
import com.mentorplatform.backend.model.MentoringSession;
import com.mentorplatform.backend.model.SessionStatus;
import com.mentorplatform.backend.model.Role;
import com.mentorplatform.backend.model.User;

import com.mentorplatform.backend.repository.ConnectionRequestRepository;
import com.mentorplatform.backend.repository.MentoringSessionRepository;
import com.mentorplatform.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class SessionService {

    private final MentoringSessionRepository sessionRepository;

    private final UserRepository userRepository;

    private final ConnectionRequestRepository connectionRepository;

    public SessionService(
            MentoringSessionRepository sessionRepository,
            UserRepository userRepository,
            ConnectionRequestRepository connectionRepository) {

        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;

    }

    // ================= BOOK SESSION =================

    public SessionResponse bookSession(
            Long studentId,
            CreateSessionRequest request) {

        if (request == null || request.getMentorId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mentor is required"
            );

        }

        if (request.getTopic() == null
                || request.getTopic().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session topic is required"
            );

        }

        User student = getVerifiedUser(
                studentId,
                Role.STUDENT
        );

        User mentor = getVerifiedUser(
                request.getMentorId(),
                Role.MENTOR
        );

        validateSessionTime(
                request.getStartTime(),
                request.getEndTime()
        );

        // Lock participants before checking conflicts

        lockParticipants(
                student.getId(),
                mentor.getId()
        );

        verifyConnection(
                student.getId(),
                mentor.getId()
        );

        // Revalidate after acquiring locks

        validateSessionTime(
                request.getStartTime(),
                request.getEndTime()
        );

        checkSessionConflict(
                student.getId(),
                mentor.getId(),
                request.getStartTime(),
                request.getEndTime(),
                null
        );

        MentoringSession session = new MentoringSession();

        session.setStudent(student);
        session.setMentor(mentor);

        session.setTopic(
                request.getTopic().trim()
        );

        session.setDescription(
                request.getDescription() == null
                        ? null
                        : request.getDescription().trim()
        );

        session.setStartTime(request.getStartTime());
        session.setEndTime(request.getEndTime());

        session.setStatus(SessionStatus.PENDING);

        return mapToResponse(
                sessionRepository.saveAndFlush(session)
        );

    }

    // ================= AUTOMATIC SESSION LIFECYCLE =================

    public int synchronizeExpiredSessions() {

        Instant now = Instant.now();

        LocalDateTime updatedAt =
                LocalDateTime.ofInstant(
                        now,
                        ZoneId.systemDefault()
                );

        int completedSessions =
                sessionRepository.completeExpiredSessions(
                        SessionStatus.APPROVED,
                        SessionStatus.COMPLETED,
                        now,
                        updatedAt
                );

        int cancelledSessions =
                sessionRepository.cancelExpiredPendingSessions(
                        SessionStatus.PENDING,
                        SessionStatus.CANCELLED,
                        now,
                        updatedAt
                );

        return completedSessions + cancelledSessions;

    }

    // ================= STUDENT SESSIONS =================

    public List<SessionResponse> getStudentSessions(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByStudentIdOrderByStartTimeDesc(studentId)
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= MENTOR SESSIONS =================

    public List<SessionResponse> getMentorSessions(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByMentorIdOrderByStartTimeDesc(mentorId)
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= PENDING SESSION REQUESTS =================

    public List<SessionResponse> getPendingSessions(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByMentorIdAndStatusOrderByStartTimeAsc(
                        mentorId,
                        SessionStatus.PENDING
                )
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= MENTOR UPDATE SESSION =================

    public SessionResponse updateMentorSession(
            Long mentorId,
            Long sessionId,
            UpdateSessionRequest request) {

        getVerifiedUser(mentorId, Role.MENTOR);

        if (request == null || request.getStatus() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session status is required"
            );

        }

        MentoringSession session =
                getSessionForUpdate(sessionId);

        // Verify session ownership

        if (!session.getMentor().getId().equals(mentorId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot modify this session"
            );

        }

        SessionStatus currentStatus = session.getStatus();

        SessionStatus newStatus = request.getStatus();

        Instant now = Instant.now();

        // ================= IDEMPOTENT COMPLETION =================

        if (currentStatus == SessionStatus.COMPLETED
                && newStatus == SessionStatus.COMPLETED) {

            return mapToResponse(session);

        }

        // ================= EXPIRED PENDING SESSION =================

        if (currentStatus == SessionStatus.PENDING
                && !now.isBefore(session.getStartTime())
                && newStatus != SessionStatus.CANCELLED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This pending session has expired"
            );

        }

        // ================= STATUS TRANSITIONS =================

        switch (newStatus) {

            case APPROVED -> {

                if (currentStatus != SessionStatus.PENDING) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Only pending sessions can be approved"
                    );

                }

                lockParticipants(
                        session.getStudent().getId(),
                        session.getMentor().getId()
                );

                verifyConnection(
                        session.getStudent().getId(),
                        session.getMentor().getId()
                );

                validateSessionTime(
                        session.getStartTime(),
                        session.getEndTime()
                );

                checkSessionConflict(
                        session.getStudent().getId(),
                        session.getMentor().getId(),
                        session.getStartTime(),
                        session.getEndTime(),
                        session.getId()
                );

            }

            case REJECTED -> {

                if (currentStatus != SessionStatus.PENDING) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Only pending sessions can be rejected"
                    );

                }

            }

            case CANCELLED -> {

                validateCancellation(session);

            }

            case COMPLETED -> {

                if (currentStatus != SessionStatus.APPROVED) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Only approved sessions can be completed"
                    );

                }

                if (Instant.now().isBefore(session.getEndTime())) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Session has not ended yet"
                    );

                }

            }

            default -> {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid session status update"
                );

            }

        }

        session.setStatus(newStatus);

        return mapToResponse(
                sessionRepository.saveAndFlush(session)
        );

    }

    // ================= STUDENT CANCEL SESSION =================

    public SessionResponse cancelStudentSession(
            Long studentId,
            Long sessionId) {

        getVerifiedUser(studentId, Role.STUDENT);

        MentoringSession session =
                getSessionForUpdate(sessionId);

        if (!session.getStudent().getId().equals(studentId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot cancel this session"
            );

        }

        if (session.getStatus() == SessionStatus.CANCELLED) {

            return mapToResponse(session);

        }

        validateCancellation(session);

        session.setStatus(SessionStatus.CANCELLED);

        return mapToResponse(
                sessionRepository.saveAndFlush(session)
        );

    }

    // ================= STUDENT UPCOMING SESSIONS =================

    public List<SessionResponse> getStudentUpcomingSessions(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByStudentIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(
                        studentId,
                        SessionStatus.APPROVED,
                        Instant.now()
                )
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= MENTOR UPCOMING SESSIONS =================

    public List<SessionResponse> getMentorUpcomingSessions(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByMentorIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(
                        mentorId,
                        SessionStatus.APPROVED,
                        Instant.now()
                )
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= STUDENT COMPLETED SESSIONS =================

    public List<SessionResponse> getStudentCompletedSessions(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByStudentIdAndStatusOrderByStartTimeAsc(
                        studentId,
                        SessionStatus.COMPLETED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= MENTOR COMPLETED SESSIONS =================

    public List<SessionResponse> getMentorCompletedSessions(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        synchronizeExpiredSessions();

        return sessionRepository
                .findByMentorIdAndStatusOrderByStartTimeAsc(
                        mentorId,
                        SessionStatus.COMPLETED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();

    }

    // ================= STUDENT DASHBOARD STATISTICS =================

    public Map<String, Long> getStudentSessionStats(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        synchronizeExpiredSessions();

        long upcomingSessions =
                sessionRepository
                        .countByStudentIdAndStatusAndStartTimeAfter(
                                studentId,
                                SessionStatus.APPROVED,
                                Instant.now()
                        );

        long completedSessions =
                sessionRepository.countByStudentIdAndStatus(
                        studentId,
                        SessionStatus.COMPLETED
                );

        long pendingSessions =
                sessionRepository.countByStudentIdAndStatus(
                        studentId,
                        SessionStatus.PENDING
                );

        return Map.of(
                "upcomingSessions", upcomingSessions,
                "completedSessions", completedSessions,
                "pendingSessions", pendingSessions
        );

    }

    // ================= MENTOR DASHBOARD STATISTICS =================

    public Map<String, Long> getMentorSessionStats(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        synchronizeExpiredSessions();

        long upcomingSessions =
                sessionRepository
                        .countByMentorIdAndStatusAndStartTimeAfter(
                                mentorId,
                                SessionStatus.APPROVED,
                                Instant.now()
                        );

        long completedSessions =
                sessionRepository.countByMentorIdAndStatus(
                        mentorId,
                        SessionStatus.COMPLETED
                );

        long pendingSessions =
                sessionRepository.countByMentorIdAndStatus(
                        mentorId,
                        SessionStatus.PENDING
                );

        return Map.of(
                "upcomingSessions", upcomingSessions,
                "completedSessions", completedSessions,
                "pendingSessions", pendingSessions
        );

    }

    // ================= VERIFY USER =================

    private User getVerifiedUser(
            Long userId,
            Role requiredRole) {

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User ID is required"
            );

        }

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        if (user.getRole() != requiredRole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid user role"
            );

        }

        return user;

    }

    // ================= VERIFY CONNECTION =================

    private void verifyConnection(
            Long studentId,
            Long mentorId) {

        boolean connected = connectionRepository
                .findByStudentIdAndMentorId(
                        studentId,
                        mentorId
                )
                .map(connection ->
                        connection.getStatus()
                                == ConnectionStatus.ACCEPTED
                )
                .orElse(false);

        if (!connected) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You must be connected before booking a session"
            );

        }

    }

    // ================= VALIDATE SESSION TIME =================

    private void validateSessionTime(
            Instant startTime,
            Instant endTime) {

        if (startTime == null || endTime == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start time and end time are required"
            );

        }

        if (!startTime.isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session start time must be in the future"
            );

        }

        if (!endTime.isAfter(startTime)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End time must be after start time"
            );

        }

    }

    // ================= LOCK PARTICIPANTS =================

    private void lockParticipants(
            Long studentId,
            Long mentorId) {

        // Always lock users in ascending ID order
        // to reduce deadlock risk.

        Long firstId = Math.min(studentId, mentorId);

        Long secondId = Math.max(studentId, mentorId);

        userRepository.findByIdForUpdate(firstId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Session participant not found"
                        )
                );

        userRepository.findByIdForUpdate(secondId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Session participant not found"
                        )
                );

    }

    // ================= CHECK SESSION CONFLICT =================

    private void checkSessionConflict(
            Long studentId,
            Long mentorId,
            Instant startTime,
            Instant endTime,
            Long sessionId) {

        boolean mentorConflict;

        boolean studentConflict;

        if (sessionId == null) {

            mentorConflict = sessionRepository
                    .existsByMentorIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
                            mentorId,
                            SessionStatus.APPROVED,
                            endTime,
                            startTime
                    );

            studentConflict = sessionRepository
                    .existsByStudentIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
                            studentId,
                            SessionStatus.APPROVED,
                            endTime,
                            startTime
                    );

        } else {

            mentorConflict = sessionRepository
                    .existsByMentorIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(
                            mentorId,
                            SessionStatus.APPROVED,
                            endTime,
                            startTime,
                            sessionId
                    );

            studentConflict = sessionRepository
                    .existsByStudentIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(
                            studentId,
                            SessionStatus.APPROVED,
                            endTime,
                            startTime,
                            sessionId
                    );

        }

        if (mentorConflict) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mentor already has a session during this time"
            );

        }

        if (studentConflict) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student already has a session during this time"
            );

        }

    }

    // ================= VALIDATE CANCELLATION =================

    private void validateCancellation(
            MentoringSession session) {

        SessionStatus status = session.getStatus();

        if (status != SessionStatus.PENDING
                && status != SessionStatus.APPROVED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This session cannot be cancelled"
            );

        }

        if (status == SessionStatus.APPROVED
                && !Instant.now().isBefore(session.getStartTime())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An approved session cannot be cancelled after it starts"
            );

        }

    }

    // ================= GET SESSION WITH LOCK =================

    private MentoringSession getSessionForUpdate(
            Long sessionId) {

        if (sessionId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session ID is required"
            );

        }

        return sessionRepository
                .findByIdForUpdate(sessionId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Session not found"
                        )
                );

    }

    // ================= MAP RESPONSE =================

    private SessionResponse mapToResponse(
            MentoringSession session) {

        return new SessionResponse(

                session.getId(),

                session.getStudent().getId(),
                session.getStudent().getName(),

                session.getMentor().getId(),
                session.getMentor().getName(),

                session.getTopic(),
                session.getDescription(),

                session.getStartTime(),
                session.getEndTime(),

                session.getStatus(),
                session.getMeetingLink(),

                session.getCreatedAt(),
                session.getUpdatedAt()

        );

    }

}