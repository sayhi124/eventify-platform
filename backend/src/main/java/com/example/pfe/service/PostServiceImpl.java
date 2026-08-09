package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Image;
import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import com.example.pfe.repository.EventRepo;
import com.example.pfe.repository.ImageRepository;
import com.example.pfe.repository.PostRepository;
import com.example.pfe.repository.UserRepo;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Service
@Transactional
public class PostServiceImpl implements PostService {

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private UserRepo userRepository;

    @Autowired
    private EventRepo eventRepository;

    @Autowired
    private ImageRepository imageRepository;
    @Autowired
    private  ImageService imageService;


    @Transactional
    public Post createPostWithImages(Post post, Long userId, int eventId, MultipartFile[] files) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + userId));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found with id: " + eventId));

        post.setUser(user);
        post.setEvenement(event);
        post.setCreated(new Date());

        Post savedPost = postRepository.save(post);

        if (files != null && files.length > 0) {
            imageService.uploadImagesToPost(savedPost.getId(), files);
        }

        return savedPost;
    }

    @Override
    @Transactional
    public Post updatePost(Long postId, Post updatedPost) {
        Post existingPost = postRepository.findById(postId)
                .orElseThrow(() -> new EntityNotFoundException("Post not found with id: " + postId));

        existingPost.setTitle(updatedPost.getTitle());
        existingPost.setBody(updatedPost.getBody());
        // Don't update user/event here for security reasons.

        return postRepository.save(existingPost);
    }

    @Override
    @Transactional
    public void deletePost(Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new EntityNotFoundException("Post not found with id: " + postId));

        imageService.deleteImagesByPostId(postId); // Precaution
        postRepository.delete(post);
    }

    @Override
    public Post getPostById(Long postId) {
        return postRepository.findById(postId)
                .orElseThrow(() -> new EntityNotFoundException("Post not found with id: " + postId));
    }

    @Override
    public List<Post> getAllPosts() {
        return postRepository.findAll();
    }




    @Transactional
    public void addLike(Long postId, Long userId) {
        if (postRepository.isLikedByUser(postId, userId)) {
            throw new IllegalStateException("User already liked this post");
        }
        postRepository.addLike(postId, userId);
    }

    @Transactional
    public void removeLike(Long postId, Long userId) {
        if (!postRepository.isLikedByUser(postId, userId)) {
            throw new IllegalStateException("User hasn't liked this post");
        }
        postRepository.removeLike(postId, userId);
    }

    @Transactional
    public int getLikeCount(Long postId) {
        return postRepository.getLikeCount(postId);
    }

    @Transactional
    public List<User> getLikes(Long postId) {
        return postRepository.getLikes(postId);
    }

    @Override
    public List<Post> getPostsByEventId(Long eventId) {
        return postRepository.findByEvenementId(eventId);
    }
}