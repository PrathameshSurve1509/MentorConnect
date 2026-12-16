package com.mentorplatform.backend.repository;

import com.mentorplatform.backend.model.MentorProfile;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface MentorProfileRepository
        extends JpaRepository<MentorProfile, Long> {

    Optional<MentorProfile> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    List<MentorProfile> findByAvailableTrue();

    List<MentorProfile> findBySkillsContainingIgnoreCase(
            String skill
    );
}