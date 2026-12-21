package com.mentorplatform.backend.model;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.time.Instant;

@Entity
@Table(name = "mentoring_sessions")
@Getter
@Setter
@NoArgsConstructor
public class MentoringSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Student who booked the session

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    // Mentor receiving the session request

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mentor_id", nullable = false)
    private User mentor;

    // Session topic

    @Column(nullable = false, length = 255)
    private String topic;

    // Session description

    @Column(length = 2000)
    private String description;

    // Scheduled start time

    @Column(nullable = false)
    private Instant startTime;

    // Scheduled end time

    @Column(nullable = false)
    private Instant endTime;

    // Session status

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SessionStatus status = SessionStatus.PENDING;

    // Meeting link for future integration

    @Column(length = 1000)
    private String meetingLink;

    // Creation timestamp

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Last updated timestamp

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {

        createdAt = LocalDateTime.now();
        updatedAt = createdAt;

    }

    @PreUpdate
    public void onUpdate() {

        updatedAt = LocalDateTime.now();

    }

}