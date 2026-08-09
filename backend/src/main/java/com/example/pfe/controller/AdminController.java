package com.example.pfe.controller;

import com.example.pfe.entity.Sponsor;
import com.example.pfe.entity.User;
import com.example.pfe.repository.SponsorRepo;
import com.example.pfe.service.SponsorService;
import com.example.pfe.service.SponsorServiceImpl;
import com.example.pfe.service.Userservice;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private SponsorService sponsorService;

    @Autowired
    Userservice userservice;

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingSponsors() {
        try {
            List<Sponsor> pendingSponsors = sponsorService.getUnverifiedSponsors();
            return ResponseEntity.ok(pendingSponsors);
        } catch (SponsorServiceImpl.NoPendingSponsorsException e) {
            return ResponseEntity.status(HttpStatus.NO_CONTENT).body(e.getMessage());
        } catch (SponsorServiceImpl.SponsorServiceException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }

    @PostMapping("/verify/{sponsorId}")
    public ResponseEntity<Sponsor> verifySponsor(@PathVariable Long sponsorId) {
        return ResponseEntity.ok(sponsorService.verifySponsor(sponsorId));
    }
    @DeleteMapping("/{sponsorId}/reject")
    public ResponseEntity<Void> rejectSponsor(
            @PathVariable Long sponsorId) {

        sponsorService.rejectAndRemoveSponsor(sponsorId);
        return ResponseEntity.noContent().build(); // HTTP 204 No Content
    }

    @GetMapping("/GetAllUsers")
    public List<User> getAllUsers() {
        return userservice.getAllUsers();
    }


    @DeleteMapping("delete-user/{id}")
    public ResponseEntity<String> deleteUser(@PathVariable Integer id) {
        try {
            userservice.deleteUserById(id);
            return ResponseEntity.ok("User deleted successfully (including sponsor/organizer if linked)");
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body("Error: " + e.getMessage());
        }
    }
}