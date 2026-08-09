package com.example.pfe.controller;

import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import com.example.pfe.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    @PostMapping(value = "/createPost/{userId}/{eventId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Post> createPost(
            @RequestPart("post") Post post,  // Ensure the part is named "post"
            @PathVariable Long userId,
            @PathVariable int eventId,
            @RequestPart(value = "images", required = false) MultipartFile[] images) {

        Post createdPost = postService.createPostWithImages(post, userId, eventId, images);

        return ResponseEntity.status(HttpStatus.CREATED).body(createdPost);
    }

    

    @PutMapping("/update/{postId}")
    public ResponseEntity<Post> updatePost(@PathVariable Long postId, @RequestBody Post post) {
        return ResponseEntity.ok(postService.updatePost(postId, post));
    }

    @DeleteMapping("/delete/{postId}")
    public ResponseEntity<Void> deletePost(@PathVariable Long postId) {
        postService.deletePost(postId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{postId}")
    public ResponseEntity<Post> getPost(@PathVariable Long postId) {
        return ResponseEntity.ok(postService.getPostById(postId));
    }

    @GetMapping
    public ResponseEntity<List<Post>> getAllPosts() {
        return ResponseEntity.ok(postService.getAllPosts());
    }


    @GetMapping("/by-event/{eventId}")
    public List<Post> getPostsByEvent(@PathVariable Long eventId) {
        return postService.getPostsByEventId(eventId);
    }



    @PostMapping("/{postId}/like/{userId}")
    public ResponseEntity<Void> addLike(
            @PathVariable Long postId,
            @PathVariable Long userId) {
        postService.addLike(postId, userId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{postId}/unlike/{userId}")
    public ResponseEntity<Void> removeLike(
            @PathVariable Long postId,
            @PathVariable Long userId) {
        postService.removeLike(postId, userId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/likes/{postId}")
    public ResponseEntity<Integer> getLikeCount(@PathVariable Long postId) {
        return ResponseEntity.ok(postService.getLikeCount(postId));
    }

    @GetMapping("/allLikes/{postId}")
    public ResponseEntity<List<User>> getLikes(@PathVariable Long postId) {
        return ResponseEntity.ok(postService.getLikes(postId));
    }
}
