package com.example.pfe.service;

import com.example.pfe.entity.*;
import com.example.pfe.repository.*;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class Userserviceimp implements Userservice{
    @Autowired
    private UserRepo userRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private SponsorRepo sponsorRepo;

    @Autowired
    private OrganizerRepo organizerRepo;

    @Autowired PostRepository postRepo;

    @Autowired CommentRepository commentRepo;

    @Autowired FeedbackRepository feedbackRepo;

    @Autowired NotificationRepository notificationRepo;

    @Autowired
    EventRepo eventRepo;
    @Autowired MessageRepository messageRepo;

    @Autowired GroupRepository groupRepo;
    @Autowired DemandeSponsoringRepository demandeSponsoringRepo;

    @Autowired
    ImageRepository imageRepo;
    @Override
    public User registerUser(String email, String password, String name) {
        if (userRepo.existsByEmail(email)) {
            throw new RuntimeException("Email already exists");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setCreationDate(new Date());
        user.setName(name);
        user.setRole(Role.USER);
        return userRepo.save(user);
    }
    @Override
    public Optional<User> getUserByEmail(String email) {
        return userRepo.findByEmail(email);
    }

    @Override
    @Transactional
    public User updateUser(Integer id, User newData) {
        return userRepo.findById(Long.valueOf(id))
                .map(user -> {
                    // Check if new email already exists (and isn't the same as current)
                    if (!user.getEmail().equals(newData.getEmail())) {
                        boolean emailExists = userRepo.existsByEmail(newData.getEmail());
                        if (emailExists) {
                            throw new RuntimeException("Email already in use: " + newData.getEmail());
                        }
                    }

                    user.setName(newData.getName());
                    user.setEmail(newData.getEmail());
                    return userRepo.save(user);
                })
                .orElseThrow(() -> new RuntimeException("User not found with id " + id));
    }
    @Override
    public List<User> getAllUsers() {
        return userRepo.findAll();
    }

    @Override
    @Transactional
    public void deleteUserById(Integer userId) {
        User user = userRepo.findById(Long.valueOf(userId))
                .orElseThrow(() -> new RuntimeException("User not found with ID: " + userId));

        // Step 1: Delete notifications
        notificationRepo.deleteAllByUser(user);

        // Step 2: Delete messages
        messageRepo.deleteBySender(user);

        // Step 3: Remove user from all post likes
        List<Post> allPosts = postRepo.findAll();
        for (Post post : allPosts) {
            if (post.getLikedByUsers().remove(user)) {
                postRepo.save(post); // Save BEFORE user deletion
            }
        }

        // Step 4: Delete comments
        commentRepo.deleteAllByUser(user);

        // Step 5: Delete feedback
        feedbackRepo.deleteAllByUser(user);

        // Step 6: Remove user from events
        if (user.getEvents() != null) {
            for (Event event : user.getEvents()) {
                if (event.getParticipants().remove(user)) {
                    eventRepo.save(event); // Save BEFORE user deletion
                }
            }
        }

        // Step 7: Remove user from groups
        if (user.getGroups() != null) {
            for (Group group : user.getGroups()) {
                if (group.getMembers().remove(user)) {
                    groupRepo.save(group); // Save BEFORE user deletion
                }
            }
        }

        // Step 8: Delete profile image
        if (user.getProfileImage() != null) {
            imageRepo.delete(user.getProfileImage());
        }

        // Step 9: Handle sponsor
        Sponsor sponsor = sponsorRepo.findByUser(user);
        if (sponsor != null) {
            List<DemandeSponsoring> demandes = demandeSponsoringRepo.findBySponsor(sponsor);
            demandeSponsoringRepo.deleteAll(demandes);

            for (Event event : sponsor.getEventsSponsoring()) {
                event.getSponsors().remove(sponsor);
                eventRepo.save(event); // Save BEFORE sponsor deletion
            }

            sponsorRepo.delete(sponsor);
        }

        // Step 10: Handle organizer
        Organizer organizer = organizerRepo.findByUser(user);
        if (organizer != null) {
            for (Event event : organizer.getEvents()) {
                List<DemandeSponsoring> demandes = demandeSponsoringRepo.findByEvenement(event);
                demandeSponsoringRepo.deleteAll(demandes);

                event.getOrganizers().remove(organizer);

                // Delete event if user is main organizer
                if (event.getOrganizer() != null && event.getOrganizer().equals(organizer)) {
                    eventRepo.delete(event);
                } else {
                    eventRepo.save(event); // Save BEFORE organizer deletion
                }
            }

            organizerRepo.delete(organizer);
        }

        // Final Step: Delete user LAST
        userRepo.delete(user);
    }



}
