package com.example.pfe.controller;

import com.example.pfe.entity.Organizer;
import com.example.pfe.service.OrganizerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/organizers")
public class OrganizerController {
    @Autowired
    private OrganizerService organizerService;



    @PostMapping("/register-principal")
    public ResponseEntity<Organizer> registerPrincipal(
            @RequestParam String email,
            @RequestParam String password,
            @RequestParam String name,
            @RequestParam String organizationName,
            @RequestParam String phoneNumber) {
        return ResponseEntity.ok(
                organizerService.registerPrincipalOrganizer(email, password, name, organizationName, phoneNumber)
        );
    }

    // Register co-organizer (pending approval)
    @PostMapping("/register-co-organizer")
    public ResponseEntity<Organizer> registerCoOrganizer(
            @RequestParam String email,
            @RequestParam String password,
            @RequestParam String name,
            @RequestParam String organizationName,
            @RequestParam String phoneNumber) {
        return ResponseEntity.ok(
                organizerService.registerCoOrganizer(email, password, name, organizationName, phoneNumber)
        );
    }

    // Get pending organizers for a specific organization
    @GetMapping("/pending/{organizationName}")
    public ResponseEntity<List<Organizer>> getPendingOrganizers(
            @PathVariable String organizationName) {
        return ResponseEntity.ok(
                organizerService.getPendingOrganizersForOrganization(organizationName)
        );
    }

    // Approve organizer
    @PostMapping("/approve")
    public ResponseEntity<Organizer> approveOrganizer(
            @RequestParam Long principalOrganizerId,
            @RequestParam Long organizerIdToApprove) {
        return ResponseEntity.ok(
                organizerService.approveOrganizer(principalOrganizerId, organizerIdToApprove)
        );
    }

    // Reject organizer
    @DeleteMapping("/reject")
    public ResponseEntity<Void> rejectOrganizer(
            @RequestParam Long principalOrganizerId,
            @RequestParam Long organizerIdToReject) {
        organizerService.rejectOrganizer(principalOrganizerId, organizerIdToReject);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/by-user/{userId}")
    public Organizer getOrganizerByUserId(@PathVariable int userId) {
        return organizerService.getOrganizerByUserId(userId);
    }

    @GetMapping("/non-primary/{organizationName}")
    public List<Organizer> getNonPrimaryOrganizers(@PathVariable String organizationName) {
        return organizerService.getNonPrimaryOrganizers(organizationName);
    }
}