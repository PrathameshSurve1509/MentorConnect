package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.CreateConnectionRequest;
import com.mentorplatform.backend.dto.UpdateConnectionRequest;
import com.mentorplatform.backend.dto.ConnectionResponse;
import com.mentorplatform.backend.service.ConnectionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ConnectionController {

    private final ConnectionService connectionService;

    public ConnectionController(
            ConnectionService connectionService) {

        this.connectionService = connectionService;
    }

    // ================= STUDENT APIs =================

    // 1. Send connection request

    @PostMapping("/student/connections")
    public ResponseEntity<ConnectionResponse> sendRequest(

            @Valid @RequestBody CreateConnectionRequest request,
            Authentication authentication) {

        Long studentId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(connectionService.sendRequest(
                        studentId,
                        request
                ));
    }

    // 2. Get all sent requests

    @GetMapping("/student/connections")
    public ResponseEntity<List<ConnectionResponse>>
            getStudentRequests(Authentication authentication) {

        Long studentId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.getStudentRequests(studentId)
        );
    }

    // 3. Get connected mentors

    @GetMapping("/student/connections/accepted")
    public ResponseEntity<List<ConnectionResponse>>
            getConnectedMentors(Authentication authentication) {

        Long studentId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.getConnectedMentors(studentId)
        );
    }

    // 4. Get student connection statistics

    @GetMapping("/student/connections/stats")
    public ResponseEntity<Map<String, Long>>
            getStudentStats(Authentication authentication) {

        Long studentId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of(
                        "connectedMentors",
                        connectionService.countConnectedMentors(
                                studentId
                        )
                )
        );
    }

    // ================= MENTOR APIs =================

    // 5. Get all received requests

    @GetMapping("/mentor/connections")
    public ResponseEntity<List<ConnectionResponse>>
            getMentorRequests(Authentication authentication) {

        Long mentorId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.getMentorRequests(mentorId)
        );
    }

    // 6. Get pending requests

    @GetMapping("/mentor/connections/pending")
    public ResponseEntity<List<ConnectionResponse>>
            getPendingRequests(Authentication authentication) {

        Long mentorId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.getPendingRequests(mentorId)
        );
    }

    // 7. Accept or reject request

    @PutMapping("/mentor/connections/{requestId}")
    public ResponseEntity<ConnectionResponse> updateRequest(

            @PathVariable("requestId") Long requestId,

            @Valid @RequestBody UpdateConnectionRequest request,

            Authentication authentication) {

        Long mentorId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.updateRequest(
                        mentorId,
                        requestId,
                        request
                )
        );
    }

    // 8. Get connected students

    @GetMapping("/mentor/connections/accepted")
    public ResponseEntity<List<ConnectionResponse>>
            getConnectedStudents(Authentication authentication) {

        Long mentorId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                connectionService.getConnectedStudents(mentorId)
        );
    }

    // 9. Get mentor connection statistics

    @GetMapping("/mentor/connections/stats")
    public ResponseEntity<Map<String, Long>>
            getMentorStats(Authentication authentication) {

        Long mentorId = Long.valueOf(
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of(
                        "connectedStudents",
                        connectionService.countConnectedStudents(
                                mentorId
                        ),

                        "pendingRequests",
                        connectionService.countPendingRequests(
                                mentorId
                        )
                )
        );
    }

}