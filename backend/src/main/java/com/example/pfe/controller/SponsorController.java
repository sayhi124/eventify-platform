package com.example.pfe.controller;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Sponsor;
import com.example.pfe.service.SponsorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/sponsors")
public class SponsorController {

    @Autowired
    private SponsorService sponsorService;

    @PostMapping("/register")
    public ResponseEntity<Sponsor> registerSponsor(
            @RequestParam String email,
            @RequestParam String password,
            @RequestParam String name,
            @RequestParam String companyName,
            @RequestParam String industry) {
        return ResponseEntity.ok(
                sponsorService.registerSponsor(email, password, name, companyName, industry)
        );
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<Sponsor> getSponsorByUserId(@PathVariable Integer userId) {
        return sponsorService.getSponsorByUserId(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }



    @GetMapping("/getAll")
    public List<Sponsor> getAllSponsors() {
        return sponsorService.getAllSponsors();
    }



    @PutMapping("/updateSponsor/{id}")
    public Sponsor updateSponsorInfo(@PathVariable Long id, @RequestBody Sponsor sponsor) {
        return sponsorService.updateSponsorInfo(id, sponsor);
    }

    @GetMapping("/{id}/SponsorEvents")
    public Set<Event> getSponsorEvents(@PathVariable Long id) {
        return sponsorService.getSponsorEvents(id);
    }


    // Upload or update sponsor logo
    @PostMapping("/{sponsorId}/logo")
    public ResponseEntity<String> uploadLogo(
            @PathVariable Long sponsorId,
            @RequestParam("file") MultipartFile file) {
        try {
            sponsorService.saveSponsorLogo(sponsorId, file);
            return ResponseEntity.ok("Logo uploaded successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to upload logo: " + e.getMessage());
        }
    }

    // Get sponsor logo image
    @GetMapping("/{sponsorId}/logo")
    public ResponseEntity<byte[]> getLogo(@PathVariable Long sponsorId) {
        return sponsorService.getSponsorLogo(sponsorId)
                .map(image -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + image.getName() + "\"")
                        .contentType(MediaType.parseMediaType(image.getType()))
                        .body(image.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    // Delete sponsor logo
    @DeleteMapping("/{sponsorId}/logo")
    public ResponseEntity<String> deleteLogo(@PathVariable Long sponsorId) {
        try {
            sponsorService.deleteSponsorLogo(sponsorId);
            return ResponseEntity.ok("Logo deleted successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to delete logo: " + e.getMessage());
        }
    }
}