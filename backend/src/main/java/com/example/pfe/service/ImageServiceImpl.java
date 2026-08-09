package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Image;
import com.example.pfe.entity.Post;
import com.example.pfe.repository.EventRepo;
import com.example.pfe.repository.ImageRepository;
import com.example.pfe.repository.PostRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ImageServiceImpl implements ImageService {

    private final ImageRepository imageRepository;
    @Autowired
    private EventRepo eventRepository;
    @Autowired
    private PostRepository postRepository;

    @Override
    public void uploadImagesToPost(Long postId, MultipartFile[] files) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new EntityNotFoundException("Post not found with ID: " + postId));

        for (MultipartFile file : files) {
            if (file.getContentType() == null || !file.getContentType().startsWith("image/")) {
                throw new IllegalArgumentException("Invalid image type for file: " + file.getOriginalFilename());
            }

            try {
                Image image = new Image();
                image.setName(file.getOriginalFilename());
                image.setType(file.getContentType());
                image.setData(file.getBytes());
                image.setPost(post);
                imageRepository.save(image);
            } catch (IOException e) {
                throw new RuntimeException("Failed to upload image: " + file.getOriginalFilename(), e);
            }
        }
    }

    @Override
    public void deleteImagesByPostId(Long postId) {
        List<Image> images = imageRepository.findByPostId(postId);
        imageRepository.deleteAll(images);
    }










    @Override
    public Image saveImage(MultipartFile file) throws IOException {
        Image image = new Image();
        image.setName(file.getOriginalFilename());
        image.setType(file.getContentType());
        image.setData(file.getBytes());
        return imageRepository.save(image);
    }

    @Override
    public Image getImage(Long id) {
        return imageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Image not found"));
    }

    @Override
    public void deleteImage(Long id) {
        imageRepository.deleteById(id);
    }

    @Override
    public Image updateImage(Long id, MultipartFile file) throws IOException {
        Image existingImage = getImage(id);
        existingImage.setName(file.getOriginalFilename());
        existingImage.setType(file.getContentType());
        existingImage.setData(file.getBytes());
        return imageRepository.save(existingImage);
    }








    @Override
    public Image saveEventImage(MultipartFile file, int eventId) throws IOException {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));

        Image image = new Image();
        image.setName(file.getOriginalFilename());
        image.setType(file.getContentType());
        image.setData(file.getBytes());
        image.setEvent(event);

        return imageRepository.save(image);
    }

    @Override
    public void deleteEventImage(Long imageId) {
        imageRepository.deleteById(imageId);
    }

    @Override
    public List<Image> getImagesByEventId(int eventId) {
        return imageRepository.findByEventId(eventId);
    }

    @Override
    public Image getEventImage(Long id) {
        return imageRepository.findById(id).orElse(null);
    }
}