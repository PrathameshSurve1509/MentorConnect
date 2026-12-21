
package com.mentorplatform.backend.repository;

import com.mentorplatform.backend.model.MentoringSession;
import com.mentorplatform.backend.model.SessionStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MentoringSessionRepository
        extends JpaRepository<MentoringSession, Long> {

    // ================= ALL STUDENT SESSIONS =================

    List<MentoringSession>
        findByStudentIdOrderByStartTimeDesc(
            Long studentId
        );

    // ================= ALL MENTOR SESSIONS =================

    List<MentoringSession>
        findByMentorIdOrderByStartTimeDesc(
            Long mentorId
        );

    // ================= STUDENT SESSIONS BY STATUS =================

    List<MentoringSession>
        findByStudentIdAndStatusOrderByStartTimeAsc(
            Long studentId,
            SessionStatus status
        );

    // ================= MENTOR SESSIONS BY STATUS =================

    List<MentoringSession>
        findByMentorIdAndStatusOrderByStartTimeAsc(
            Long mentorId,
            SessionStatus status
        );

    // ================= UPCOMING STUDENT SESSIONS =================

    List<MentoringSession>
        findByStudentIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(
            Long studentId,
            SessionStatus status,
            Instant currentTime
        );

    // ================= UPCOMING MENTOR SESSIONS =================

    List<MentoringSession>
        findByMentorIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(
            Long mentorId,
            SessionStatus status,
            Instant currentTime
        );

    // ================= COUNT STUDENT SESSIONS =================

    long countByStudentIdAndStatus(
        Long studentId,
        SessionStatus status
    );

    // ================= COUNT MENTOR SESSIONS =================

    long countByMentorIdAndStatus(
        Long mentorId,
        SessionStatus status
    );

    // ================= COUNT UPCOMING STUDENT SESSIONS =================

    long countByStudentIdAndStatusAndStartTimeAfter(
        Long studentId,
        SessionStatus status,
        Instant currentTime
    );

    // ================= COUNT UPCOMING MENTOR SESSIONS =================

    long countByMentorIdAndStatusAndStartTimeAfter(
        Long mentorId,
        SessionStatus status,
        Instant currentTime
    );

    // ================= CHECK MENTOR SESSION CONFLICT =================

    boolean existsByMentorIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
        Long mentorId,
        SessionStatus status,
        Instant endTime,
        Instant startTime
    );

    // ================= CHECK STUDENT SESSION CONFLICT =================

    boolean existsByStudentIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThan(
        Long studentId,
        SessionStatus status,
        Instant endTime,
        Instant startTime
    );

    // ================= CHECK MENTOR CONFLICT DURING UPDATE =================

    boolean existsByMentorIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(
        Long mentorId,
        SessionStatus status,
        Instant endTime,
        Instant startTime,
        Long sessionId
    );

    // ================= CHECK STUDENT CONFLICT DURING UPDATE =================

    boolean existsByStudentIdAndStatusAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(
        Long studentId,
        SessionStatus status,
        Instant endTime,
        Instant startTime,
        Long sessionId
    );

    // ================= LOCK SESSION DURING UPDATE =================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s
        FROM MentoringSession s
        WHERE s.id = :id
        """)
    Optional<MentoringSession> findByIdForUpdate(
        @Param("id") Long id
    );

    // ================= AUTOMATIC SESSION COMPLETION =================

    @Modifying(
        clearAutomatically = true,
        flushAutomatically = true
    )
    @Query("""
        UPDATE MentoringSession s
        SET s.status = :completedStatus,
            s.updatedAt = :updatedAt
        WHERE s.status = :approvedStatus
        AND s.endTime <= :currentTime
        """)
    int completeExpiredSessions(
        @Param("approvedStatus")
        SessionStatus approvedStatus,

        @Param("completedStatus")
        SessionStatus completedStatus,

        @Param("currentTime")
        Instant currentTime,

        @Param("updatedAt")
        LocalDateTime updatedAt
    );

    // ================= AUTOMATIC PENDING SESSION CANCELLATION =================

    @Modifying(
        clearAutomatically = true,
        flushAutomatically = true
    )
    @Query("""
        UPDATE MentoringSession s
        SET s.status = :cancelledStatus,
            s.updatedAt = :updatedAt
        WHERE s.status = :pendingStatus
        AND s.startTime <= :currentTime
        """)
    int cancelExpiredPendingSessions(
        @Param("pendingStatus")
        SessionStatus pendingStatus,

        @Param("cancelledStatus")
        SessionStatus cancelledStatus,

        @Param("currentTime")
        Instant currentTime,

        @Param("updatedAt")
        LocalDateTime updatedAt
    );

}
