package com.mentorplatform.backend.model;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(
        name = "session_messages",
        indexes = {
                @Index(
                        name = "idx_session_messages_session_time",
                        columnList = "session_id, created_at"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class SessionMessage {

    // ================= MESSAGE ID =================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ================= SESSION =================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private MentoringSession session;

    // ================= SENDER =================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    // ================= MESSAGE CONTENT =================

    @Column(nullable = false, length = 4000)
    private String message;

    // ================= CREATED TIME =================

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private Instant createdAt;

    // ================= AUTOMATIC TIMESTAMP =================

    @PrePersist
    protected void onCreate() {

        createdAt = Instant.now();

    }
}