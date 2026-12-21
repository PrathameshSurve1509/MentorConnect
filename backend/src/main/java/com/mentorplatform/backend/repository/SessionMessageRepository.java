package com.mentorplatform.backend.repository;

import com.mentorplatform.backend.model.SessionMessage;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;

import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SessionMessageRepository
        extends JpaRepository<SessionMessage, Long> {

    // ================= CHAT HISTORY =================

    List<SessionMessage>
    findBySessionIdOrderByCreatedAtAscIdAsc(
            Long sessionId
    );

    // ================= RECENT MESSAGES =================

    List<SessionMessage>
    findBySessionIdOrderByCreatedAtDescIdDesc(
            Long sessionId,
            Pageable pageable
    );

    // ================= COUNT MESSAGES =================

    long countBySessionId(
            Long sessionId
    );

}