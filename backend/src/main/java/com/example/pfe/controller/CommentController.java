package com.example.pfe.controller;

import com.example.pfe.entity.Comment;
import com.example.pfe.service.CommentServiceInter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/comments")
public class CommentController {

    @Autowired
    CommentServiceInter commentServiceInter;

    @PostMapping("/add/user/{userId}/post/{postId}")
    public Comment createComment(@PathVariable Long userId, @PathVariable Long postId, @RequestBody Comment comment)
    {
        return commentServiceInter.createComment(userId,postId,comment);
    }

    @GetMapping("/post/{postId}")
    public ResponseEntity<List<Comment>> getCommentsByPost(@PathVariable Long postId) {
        List<Comment> comments = commentServiceInter.getCommentsByPost(postId);
        return ResponseEntity.ok(comments);
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long commentId ){
        commentServiceInter.deleteComment(commentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/GetAll")
    public ResponseEntity<List<Comment>> getAllComments() {
        return ResponseEntity.ok(commentServiceInter.getAllComments());
    }

}

