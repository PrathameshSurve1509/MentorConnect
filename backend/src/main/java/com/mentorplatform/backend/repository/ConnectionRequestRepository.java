package com.mentorplatform.backend.repository;

import com.mentorplatform.backend.model.ConnectionRequest;
import com.mentorplatform.backend.model.ConnectionStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConnectionRequestRepository
        extends JpaRepository<ConnectionRequest, Long> {

    // Check whether a connection request already exists

    boolean existsByStudentIdAndMentorId(
            Long studentId,
            Long mentorId
    );

    // Find a specific student-mentor connection

    Optional<ConnectionRequest> findByStudentIdAndMentorId(
            Long studentId,
            Long mentorId
    );

    // Get all requests sent by a student

    List<ConnectionRequest> findByStudentIdOrderByCreatedAtDesc(
            Long studentId
    );

    // Get all requests received by a mentor

    List<ConnectionRequest> findByMentorIdOrderByCreatedAtDesc(
            Long mentorId
    );

    // Get mentor requests by status

    List<ConnectionRequest>
        findByMentorIdAndStatusOrderByCreatedAtDesc(
            Long mentorId,
            ConnectionStatus status
    );

    // Get student connections by status

    List<ConnectionRequest>
        findByStudentIdAndStatusOrderByCreatedAtDesc(
            Long studentId,
            ConnectionStatus status
    );

    // Count mentor connections by status

    long countByMentorIdAndStatus(
            Long mentorId,
            ConnectionStatus status
    );

    // Count student connections by status

    long countByStudentIdAndStatus(
            Long studentId,
            ConnectionStatus status
    );

    // Lock connection request during accept/reject operation

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ConnectionRequest c WHERE c.id = :id")
    Optional<ConnectionRequest> findByIdForUpdate(
            @Param("id") Long id
    );

}