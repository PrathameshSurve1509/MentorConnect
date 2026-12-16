package com.mentorplatform.backend.service;

import com.mentorplatform.backend.dto.*;
import com.mentorplatform.backend.model.*;
import com.mentorplatform.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class ProfileService {

    private final UserRepository userRepository;

    private final MentorProfileRepository mentorProfileRepository;

    private final StudentProfileRepository studentProfileRepository;

    public ProfileService(
            UserRepository userRepository,
            MentorProfileRepository mentorProfileRepository,
            StudentProfileRepository studentProfileRepository) {

        this.userRepository = userRepository;
        this.mentorProfileRepository = mentorProfileRepository;
        this.studentProfileRepository = studentProfileRepository;
    }

    // Verify User and Role

    private User getVerifiedUser(Long userId, Role requiredRole) {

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

    // Create or Update Mentor Profile

    public MentorProfileResponse saveMentorProfile(
            Long userId,
            MentorProfileRequest request) {

        User user = getVerifiedUser(userId, Role.MENTOR);

        MentorProfile profile = mentorProfileRepository
                .findByUserId(userId)
                .orElseGet(MentorProfile::new);

        profile.setUser(user);
        profile.setBio(request.getBio());
        profile.setSkills(request.getSkills());
        profile.setExperience(request.getExperience());
        profile.setDesignation(request.getDesignation());
        profile.setCompany(request.getCompany());
        profile.setAvailable(request.getAvailable());

        MentorProfile savedProfile =
                mentorProfileRepository.saveAndFlush(profile);

        return mapMentorResponse(savedProfile);
    }

    // Get Mentor Profile

    @Transactional(readOnly = true)
    public MentorProfileResponse getMentorProfile(Long userId) {

        getVerifiedUser(userId, Role.MENTOR);

        MentorProfile profile = mentorProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Mentor profile not found"
                ));

        return mapMentorResponse(profile);
    }

    // Create or Update Student Profile

    public StudentProfileResponse saveStudentProfile(
            Long userId,
            StudentProfileRequest request) {

        User user = getVerifiedUser(userId, Role.STUDENT);

        StudentProfile profile = studentProfileRepository
                .findByUserId(userId)
                .orElseGet(StudentProfile::new);

        profile.setUser(user);
        profile.setBio(request.getBio());
        profile.setSkills(request.getSkills());
        profile.setEducation(request.getEducation());
        profile.setLearningGoals(request.getLearningGoals());
        profile.setExperienceLevel(request.getExperienceLevel());

        StudentProfile savedProfile =
                studentProfileRepository.saveAndFlush(profile);

        return mapStudentResponse(savedProfile);
    }

    // Get Student Profile

    @Transactional(readOnly = true)
    public StudentProfileResponse getStudentProfile(Long userId) {

        getVerifiedUser(userId, Role.STUDENT);

        StudentProfile profile = studentProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Student profile not found"
                ));

        return mapStudentResponse(profile);
    }

    // Get All Available Mentors

    @Transactional(readOnly = true)
    public List<MentorProfileResponse> getAvailableMentors() {

        return mentorProfileRepository
                .findByAvailableTrue()
                .stream()
                .map(this::mapMentorResponse)
                .toList();
    }

    // Search Available Mentors by Skill

    @Transactional(readOnly = true)
    public List<MentorProfileResponse> searchMentors(String skill) {

        if (skill == null || skill.isBlank()) {
            return getAvailableMentors();
        }

        return mentorProfileRepository
                .findBySkillsContainingIgnoreCase(skill.trim())
                .stream()
                .filter(MentorProfile::isAvailable)
                .map(this::mapMentorResponse)
                .toList();
    }

    // Convert Mentor Entity to Response DTO

    private MentorProfileResponse mapMentorResponse(
            MentorProfile profile) {

        return new MentorProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getName(),
                profile.getBio(),
                profile.getSkills(),
                profile.getExperience(),
                profile.getDesignation(),
                profile.getCompany(),
                profile.isAvailable(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }

    // Convert Student Entity to Response DTO

    private StudentProfileResponse mapStudentResponse(
            StudentProfile profile) {

        return new StudentProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getName(),
                profile.getBio(),
                profile.getSkills(),
                profile.getEducation(),
                profile.getLearningGoals(),
                profile.getExperienceLevel(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
}