
package com.jobtrack.controller;

import com.jobtrack.entity.JobApplication;
import com.jobtrack.service.JobApplicationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
public class JobApplicationRestController {

    private final JobApplicationService jobApplicationService;

    public JobApplicationRestController(
            JobApplicationService jobApplicationService) {

        this.jobApplicationService = jobApplicationService;
    }

    // GET: All applications of logged-in user
    @GetMapping
    public ResponseEntity<List<JobApplication>> getApplications(
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                jobApplicationService.getApplications(email)
        );
    }

    // POST: Add a new application
    @PostMapping
    public ResponseEntity<JobApplication> addApplication(
            @RequestBody JobApplication application,
            Authentication authentication) {

        String email = authentication.getName();

        JobApplication saved =
                jobApplicationService.addApplication(
                        application, email
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(saved);
    }

    // PUT: Update an application
    @PutMapping("/{id}")
    public ResponseEntity<?> updateApplication(
            @PathVariable Long id,
            @RequestBody JobApplication application,
            Authentication authentication) {

        try {
            String email = authentication.getName();

            return ResponseEntity.ok(
                    jobApplicationService.updateApplication(
                            id, application, email
                    )
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // DELETE: Delete an application
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteApplication(
            @PathVariable Long id,
            Authentication authentication) {

        try {
            String email = authentication.getName();

            jobApplicationService.deleteApplication(id, email);

            return ResponseEntity.ok(
                    Map.of("message", "Application deleted successfully")
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
