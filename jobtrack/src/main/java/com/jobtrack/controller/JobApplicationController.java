
package com.jobtrack.controller;

import com.jobtrack.entity.JobApplication;
import com.jobtrack.repository.JobApplicationRepository;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ModelAttribute;

@Controller
public class JobApplicationController {

    private final JobApplicationRepository repository;

    public JobApplicationController(JobApplicationRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/applications")
    public String showApplications(Model model) {
        model.addAttribute("applications", repository.findAll());
        return "applications";
    }

    @GetMapping("/applications/add")
    public String showAddForm(Model model) {
        model.addAttribute("jobApplication", new JobApplication());
        return "add-application";
    }

    @PostMapping("/applications/save")
    public String saveApplication(
            @ModelAttribute JobApplication jobApplication) {

        repository.save(jobApplication);
        return "redirect:/applications";
    }
}
