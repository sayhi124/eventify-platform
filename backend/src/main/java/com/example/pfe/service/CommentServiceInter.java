package com.example.pfe.service;

import com.example.pfe.entity.Comment;

import java.util.List;

public interface CommentServiceInter {
    Comment createComment(Long userId, Long postId, Comment comment);

    List<Comment> getCommentsByPost(Long postId);
    void deleteComment(Long commentId);
    List<Comment> getAllComments();

}
