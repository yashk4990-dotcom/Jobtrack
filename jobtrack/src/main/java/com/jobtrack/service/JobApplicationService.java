
package com.jobtrack.service;

import com.jobtrack.entity.JobApplication;
import com.jobtrack.entity.User;
import com.jobtrack.repository.JobApplicationRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class JobApplicationService {

    private final JobApplicationRepository jobRepository;
    private final UserService userService;

    public JobApplicationService(
            JobApplicationRepository jobRepository,
            UserService userService) {

        this.jobRepository = jobRepository;
        this.userService = userService;
    }

    public List<JobApplication> getApplications(String email) {
        User user = userService.findByEmail(email);
        return jobRepository.findByUserId(user.getId());
    }

    public JobApplication addApplication(
            JobApplication application, String email) {

        User user = userService.findByEmail(email);

        application.setId(null);
        application.setUser(user);

        return jobRepository.save(application);
    }

    public JobApplication updateApplication(
            Long id,
            JobApplication updatedApplication,
            String email) {

        User user = userService.findByEmail(email);

        JobApplication existing = jobRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Application not found"
                        )
                );

        existing.setCompanyName(updatedApplication.getCompanyName());
        existing.setJobRole(updatedApplication.getJobRole());
        existing.setStatus(updatedApplication.getStatus());
        existing.setAppliedDate(updatedApplication.getAppliedDate());

        existing.setInterviewDate(updatedApplication.getInterviewDate());
        existing.setFollowUpDate(updatedApplication.getFollowUpDate());
        existing.setApplicationDeadline(updatedApplication.getApplicationDeadline());
        existing.setAssignmentDate(updatedApplication.getAssignmentDate());
        existing.setOfferDeadline(updatedApplication.getOfferDeadline());

        existing.setLocation(updatedApplication.getLocation());
        existing.setJobType(updatedApplication.getJobType());
        existing.setNotes(updatedApplication.getNotes());

        return jobRepository.save(existing);
    }

    public void deleteApplication(Long id, String email) {

        User user = userService.findByEmail(email);

        JobApplication application = jobRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Application not found"
                        )
                );

        jobRepository.delete(application);
    }
}
