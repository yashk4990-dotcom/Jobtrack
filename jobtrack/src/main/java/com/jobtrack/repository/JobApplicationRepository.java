
package com.jobtrack.repository;

import com.jobtrack.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long> {

    // Fetch applications belonging to a particular user
    List<JobApplication> findByUserId(Long userId);

    // Find an application only if it belongs to that user
    Optional<JobApplication> findByIdAndUserId(
            Long id,
            Long userId
    );
}
