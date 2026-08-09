package com.example.pfe.service;

import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface PostService {
    Post createPostWithImages(Post post, Long userId, int eventId, MultipartFile[] files);
    Post updatePost(Long postId, Post updatedPost);
    void deletePost(Long postId);
    Post getPostById(Long postId);
    List<Post> getAllPosts();



    void addLike(Long postId, Long userId);
    void removeLike(Long postId, Long userId);
    int getLikeCount(Long postId);
    List<User> getLikes(Long postId);

    List<Post> getPostsByEventId(Long eventId);
}
