package com.example.pfe.service;

import com.example.pfe.entity.*;
import com.example.pfe.repository.ImageRepository;
import com.example.pfe.repository.NotificationRepository;
import com.example.pfe.repository.SponsorRepo;
import com.example.pfe.repository.UserRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Service
public class SponsorServiceImpl implements SponsorService {
    @Autowired
    private UserRepo userRepository;

    @Autowired
    private SponsorRepo sponsorRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private NotificationRepository notificationRepository;
    @Autowired
    ImageRepository imageRepository;

    @Transactional
    @Override
    public Sponsor registerSponsor(String email, String password, String name,
                                   String companyName, String industry) {
        // Check email exists first
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already exists");
        }

        // Create and save user
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setName(name);
        user.setCreationDate(new Date());
        user.setRole(Role.SPONSOR_PENDING);

        User savedUser = userRepository.saveAndFlush(user);  // Forces immediate save

        // Create and save sponsor
        Sponsor sponsor = new Sponsor();
        sponsor.setUser(savedUser);
        sponsor.setCompanyName(companyName);
        sponsor.setIndustry(industry);
        sponsor.setVerified(false);

        return sponsorRepository.save(sponsor);
    }

    @Override
    @Transactional
    public Sponsor verifySponsor(Long sponsorId) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));

        User user = sponsor.getUser();
        user.setRole(Role.SPONSOR);

        userRepository.save(user);

        sponsor.setVerified(true);
        sponsorRepository.save(sponsor);
        Notification notification = new Notification();
        notification.setContenu("🎉 Congratulations! Your sponsorship request has been approved! 🏅 " +
                "You’re now a valued partner — promote your brand, support events, and grow with our amazing community! 🚀");
        notification.setDate(new Date());
        notification.setType("Sponsor Acceptance");
        notification.setUser(user);
        notificationRepository.save(notification);
        return sponsorRepository.save(sponsor);
    }

    @Override
    public List<Sponsor> getUnverifiedSponsors() {
        try {
            // Using the @Query annotated method
            List<Sponsor> pendingSponsors = sponsorRepository.findUnverifiedSponsors();

            // Or using the derived query method:
            // List<Sponsor> pendingSponsors = sponsorRepository.findByVerifiedFalse();

            if (pendingSponsors.isEmpty()) {
                throw new NoPendingSponsorsException("No pending sponsors found");
            }

            return pendingSponsors;
        } catch (Exception e) {
            throw new SponsorServiceException("Error retrieving pending sponsors: " + e.getMessage());
        }
    }

    public static class NoPendingSponsorsException extends RuntimeException {
        public NoPendingSponsorsException(String message) {
            super(message);
        }
    }

    public static class SponsorServiceException extends RuntimeException {
        public SponsorServiceException(String message) {
            super(message);
        }
    }

    @Transactional
    @Override
    public void rejectAndRemoveSponsor(Long sponsorId) {
        // 1. Find the sponsor (with user fetched in same transaction)
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found with ID: " + sponsorId));

        // 2. Get the associated user
        User user = sponsor.getUser();

        // 3. Update user role (no need to clear any bidirectional relationship)
        user.setRole(Role.USER);
        userRepository.save(user); // Save role change

        // 4. Delete the sponsor record
        sponsorRepository.delete(sponsor);
        Notification notification = new Notification();
        notification.setContenu("❌ Your sponsorship request has been rejected. But don’t worry! 🌟 " +
                "You're now registered as a regular user — explore events, connect with others, and enjoy the community! 🎉");
        notification.setDate(new Date());
        notification.setType("Sponsor Rejection");
        notification.setUser(user);

        // 6. Save notification
        notificationRepository.save(notification);
    }

    @Override
    public Optional<Sponsor> getSponsorByUserId(Integer userId) {
        return sponsorRepository.findByUserId(userId);
    }


    @Override
    public List<Sponsor> getAllSponsors() {
        return sponsorRepository.findAll();
    }


    @Override
    public Sponsor updateSponsorInfo(Long sponsorId, Sponsor updatedSponsor) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));

        sponsor.setCompanyName(updatedSponsor.getCompanyName());
        sponsor.setIndustry(updatedSponsor.getIndustry());
        sponsor.setWebsite(updatedSponsor.getWebsite());
        sponsor.setContactPhone(updatedSponsor.getContactPhone());
        sponsor.setVerified(updatedSponsor.isVerified());

        return sponsorRepository.save(sponsor);
    }

    @Override
    public Set<Event> getSponsorEvents(Long sponsorId) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));
        return sponsor.getEventsSponsoring();
    }

    @Transactional
    @Override
    public Image saveSponsorLogo(Long sponsorId, MultipartFile file) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));

        try {
            Image logo = sponsor.getLogo();

            if (logo == null) {
                logo = new Image();
            }

            logo.setName(file.getOriginalFilename());
            logo.setType(file.getContentType());
            logo.setData(file.getBytes());

            // Save or update the image entity
            Image savedImage = imageRepository.save(logo);

            // Link logo to sponsor if new
            sponsor.setLogo(savedImage);
            sponsorRepository.save(sponsor);

            return savedImage;

        } catch (IOException e) {
            throw new RuntimeException("Failed to store logo image", e);
        }
    }

    @Override
    public Optional<Image> getSponsorLogo(Long sponsorId) {
        return sponsorRepository.findById(sponsorId)
                .map(Sponsor::getLogo);
    }

    @Transactional
    @Override
    public void deleteSponsorLogo(Long sponsorId) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));

        Image logo = sponsor.getLogo();

        if (logo != null) {
            sponsor.setLogo(null);
            sponsorRepository.save(sponsor);
            imageRepository.delete(logo);
        }
    }
}