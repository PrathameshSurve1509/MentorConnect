package com.mentorplatform.backend.controller;

import com.mentorplatform.backend.dto.*;
import com.mentorplatform.backend.service.ProfileService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    // Create or Update Mentor Profile

    @PutMapping("/mentor/profile")
    public ResponseEntity<MentorProfileResponse> saveMentorProfile(
            @Valid @RequestBody MentorProfileRequest request,
            Authentication authentication) {

        Long userId = Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                profileService.saveMentorProfile(userId, request)
        );
    }

    // Get Mentor Profile

    @GetMapping("/mentor/profile")
    public ResponseEntity<MentorProfileResponse> getMentorProfile(
            Authentication authentication) {

        Long userId = Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                profileService.getMentorProfile(userId)
        );
    }

    // Create or Update Student Profile

    @PutMapping("/student/profile")
    public ResponseEntity<StudentProfileResponse> saveStudentProfile(
            @Valid @RequestBody StudentProfileRequest request,
            Authentication authentication) {

        Long userId = Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                profileService.saveStudentProfile(userId, request)
        );
    }

    // Get Student Profile

    @GetMapping("/student/profile")
    public ResponseEntity<StudentProfileResponse> getStudentProfile(
            Authentication authentication) {

        Long userId = Long.valueOf(authentication.getName());

        return ResponseEntity.ok(
                profileService.getStudentProfile(userId)
        );
    }

    // Get All Available Mentors

    @GetMapping("/student/mentors")
    public ResponseEntity<List<MentorProfileResponse>> getAvailableMentors() {

        return ResponseEntity.ok(
                profileService.getAvailableMentors()
        );
    }

    // Search Mentors by Skill

    @GetMapping("/student/mentors/search")
    public ResponseEntity<List<MentorProfileResponse>> searchMentors(
            @RequestParam(name = "skill", defaultValue = "") String skill) {

        return ResponseEntity.ok(
                profileService.searchMentors(skill)
        );
    }
}