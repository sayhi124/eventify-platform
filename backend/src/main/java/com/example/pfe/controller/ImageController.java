package com.example.pfe.controller;

import com.example.pfe.entity.Image;
import com.example.pfe.entity.User;
import com.example.pfe.repository.UserRepo;
import com.example.pfe.service.ImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
public class ImageController {
  @Autowired
    private ImageService imageService;
  @Autowired
  private UserRepo userRepository;



    @PostMapping("/uploadProfileImage/{userId}")
    public ResponseEntity<User> uploadProfileImage(
            @PathVariable long userId,
            @RequestParam("image") MultipartFile file) throws IOException {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Delete old image if exists
        if (user.getProfileImage() != null) {
            imageService.deleteImage(user.getProfileImage().getId());
        }

        Image image = imageService.saveImage(file);
        user.setProfileImage(image);
        return ResponseEntity.ok(userRepository.save(user));
    }

    @GetMapping("/GetProfileImage/{userId}")
    public ResponseEntity<byte[]> getProfileImage(@PathVariable long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getProfileImage() == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(user.getProfileImage().getType()))
                .body(user.getProfileImage().getData());
    }

    @DeleteMapping("/deleteProfileImage/{userId}")
    public ResponseEntity<Void> deleteProfileImage(@PathVariable long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getProfileImage() != null) {
            imageService.deleteImage(user.getProfileImage().getId());
            user.setProfileImage(null);
            userRepository.save(user);
        }

        return ResponseEntity.noContent().build();
    }

    @PutMapping("/updateProfileImage/{userId}")
    public ResponseEntity<User> updateProfileImage(
            @PathVariable long userId,
            @RequestParam("image") MultipartFile file) throws IOException {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getProfileImage() == null) {
            return uploadProfileImage(userId, file);
        }

        Image updatedImage = imageService.updateImage(
                user.getProfileImage().getId(),
                file
        );
        user.setProfileImage(updatedImage);
        return ResponseEntity.ok(userRepository.save(user));
    }

    @PostMapping("/uploadEvent/{eventId}")
    public ResponseEntity<Image> uploadEventImage(@PathVariable int eventId,
                                                  @RequestParam("image") MultipartFile file) throws IOException {
        Image saved = imageService.saveEventImage(file, eventId);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/by-event/{eventId}")
    public ResponseEntity<List<Image>> getImagesByEvent(@PathVariable int eventId) {
        return ResponseEntity.ok(imageService.getImagesByEventId(eventId));
    }

    @GetMapping("/getEventImage/{id}")
    public ResponseEntity<byte[]> getEventImage(@PathVariable Long id) {
        Image image = imageService.getEventImage(id);
        if (image == null) return ResponseEntity.notFound().build();

        return ResponseEntity.ok()
                .contentType(MediaType.valueOf(image.getType()))
                .body(image.getData());
    }

    @DeleteMapping("/DeleteEventImage/{id}")
    public ResponseEntity<Void> deleteEventImage(@PathVariable Long id) {
        imageService.deleteEventImage(id);
        return ResponseEntity.noContent().build();
    }
}