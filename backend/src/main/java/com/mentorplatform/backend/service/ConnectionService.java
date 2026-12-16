package com.mentorplatform.backend.service;

import com.mentorplatform.backend.dto.CreateConnectionRequest;
import com.mentorplatform.backend.dto.UpdateConnectionRequest;
import com.mentorplatform.backend.dto.ConnectionResponse;

import com.mentorplatform.backend.model.ConnectionRequest;
import com.mentorplatform.backend.model.ConnectionStatus;
import com.mentorplatform.backend.model.User;
import com.mentorplatform.backend.model.Role;
import com.mentorplatform.backend.model.MentorProfile;

import com.mentorplatform.backend.repository.ConnectionRequestRepository;
import com.mentorplatform.backend.repository.UserRepository;
import com.mentorplatform.backend.repository.MentorProfileRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;

@Service
@Transactional
public class ConnectionService {

    private final ConnectionRequestRepository connectionRepository;
    private final UserRepository userRepository;
    private final MentorProfileRepository mentorProfileRepository;

    public ConnectionService(
            ConnectionRequestRepository connectionRepository,
            UserRepository userRepository,
            MentorProfileRepository mentorProfileRepository) {

        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
        this.mentorProfileRepository = mentorProfileRepository;
    }

    // 1. Send connection request

    public ConnectionResponse sendRequest(
            Long studentId,
            CreateConnectionRequest request) {

        User student = getVerifiedUser(studentId, Role.STUDENT);

        User mentor = getVerifiedUser(
                request.getMentorId(),
                Role.MENTOR
        );

        // Prevent duplicate requests

        if (connectionRepository.existsByStudentIdAndMentorId(
                studentId, mentor.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Connection request already exists"
            );
        }

        // Check mentor profile

        MentorProfile mentorProfile = mentorProfileRepository
                .findByUserId(mentor.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Mentor profile not found"
                ));

        // Check mentor availability

        if (!mentorProfile.isAvailable()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mentor is currently unavailable"
            );
        }

        ConnectionRequest connection = new ConnectionRequest();

        connection.setStudent(student);
        connection.setMentor(mentor);
        connection.setStatus(ConnectionStatus.PENDING);

        connection.setMessage(
                request.getMessage() == null
                        ? null
                        : request.getMessage().trim()
        );

        try {

            ConnectionRequest savedConnection =
                    connectionRepository.saveAndFlush(connection);

            return mapToResponse(savedConnection);

        } catch (DataIntegrityViolationException e) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Connection request already exists"
            );
        }
    }

    // 2. Get all requests sent by student

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getStudentRequests(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        return connectionRepository
                .findByStudentIdOrderByCreatedAtDesc(studentId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 3. Get all requests received by mentor

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getMentorRequests(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        return connectionRepository
                .findByMentorIdOrderByCreatedAtDesc(mentorId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 4. Get pending mentor requests

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getPendingRequests(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        return connectionRepository
                .findByMentorIdAndStatusOrderByCreatedAtDesc(
                        mentorId,
                        ConnectionStatus.PENDING
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 5. Accept or reject connection request

    public ConnectionResponse updateRequest(
            Long mentorId,
            Long requestId,
            UpdateConnectionRequest request) {

        getVerifiedUser(mentorId, Role.MENTOR);

        ConnectionRequest connection = connectionRepository
                .findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Connection request not found"
                ));

        // Only receiving mentor can update request

        if (!connection.getMentor().getId().equals(mentorId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot update this connection request"
            );
        }

        // Only pending requests can be updated

        if (connection.getStatus() != ConnectionStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Connection request has already been processed"
            );
        }

        // Only ACCEPTED or REJECTED allowed

        if (request.getStatus() != ConnectionStatus.ACCEPTED
                && request.getStatus() != ConnectionStatus.REJECTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status must be ACCEPTED or REJECTED"
            );
        }

        connection.setStatus(request.getStatus());

        ConnectionRequest updatedConnection =
                connectionRepository.saveAndFlush(connection);

        return mapToResponse(updatedConnection);
    }

    // 6. Get student's connected mentors

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getConnectedMentors(
            Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        return connectionRepository
                .findByStudentIdAndStatusOrderByCreatedAtDesc(
                        studentId,
                        ConnectionStatus.ACCEPTED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 7. Get mentor's connected students

    @Transactional(readOnly = true)
    public List<ConnectionResponse> getConnectedStudents(
            Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        return connectionRepository
                .findByMentorIdAndStatusOrderByCreatedAtDesc(
                        mentorId,
                        ConnectionStatus.ACCEPTED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // 8. Count student's connected mentors

    @Transactional(readOnly = true)
    public long countConnectedMentors(Long studentId) {

        getVerifiedUser(studentId, Role.STUDENT);

        return connectionRepository.countByStudentIdAndStatus(
                studentId,
                ConnectionStatus.ACCEPTED
        );
    }

    // 9. Count mentor's connected students

    @Transactional(readOnly = true)
    public long countConnectedStudents(Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        return connectionRepository.countByMentorIdAndStatus(
                mentorId,
                ConnectionStatus.ACCEPTED
        );
    }

    // 10. Count pending requests

    @Transactional(readOnly = true)
    public long countPendingRequests(Long mentorId) {

        getVerifiedUser(mentorId, Role.MENTOR);

        return connectionRepository.countByMentorIdAndStatus(
                mentorId,
                ConnectionStatus.PENDING
        );
    }

    // Helper method: Verify user and role

    private User getVerifiedUser(
            Long userId,
            Role requiredRole) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (user.getRole() != requiredRole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied"
            );
        }

        return user;
    }

    // Helper method: Convert entity into DTO

    private ConnectionResponse mapToResponse(
            ConnectionRequest connection) {

        return new ConnectionResponse(

                connection.getId(),

                connection.getStudent().getId(),
                connection.getStudent().getName(),

                connection.getMentor().getId(),
                connection.getMentor().getName(),

                connection.getMessage(),
                connection.getStatus(),

                connection.getCreatedAt(),
                connection.getUpdatedAt()
        );
    }
}