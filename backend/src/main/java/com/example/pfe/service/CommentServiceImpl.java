package com.example.pfe.service;

import com.example.pfe.entity.Comment;
import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import com.example.pfe.repository.CommentRepository;
import com.example.pfe.repository.PostRepository;
import com.example.pfe.repository.UserRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class CommentServiceImpl implements  CommentServiceInter{

    @Autowired
    PostRepository postRepository;
    @Autowired
    CommentRepository commentRepository;
    @Autowired
    UserRepo userRepository;
    @Override
    public Comment createComment(Long userId, Long postId, Comment comment) {
        Optional<User> user= userRepository.findById(userId);
        if(user.isPresent())
        {
            Optional<Post> post=postRepository.findById(postId);

            if(post.isPresent()){
                Post p=post.get();

                comment.setPost(p);
                comment.setUser(user.get());
                comment.setCreated(new Date());
                return commentRepository.save(comment);
            }else{
                throw new IllegalArgumentException("post not found");
            }


        }else{
            throw new IllegalArgumentException("post not found");
        }

    }
    @Override
    public List<Comment> getCommentsByPost(Long postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        return commentRepository.findByPost(post);
    }

    @Override
    @Transactional
    public void deleteComment(Long commentId) {

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        // Direct deletion (no separate method calls)
        commentRepository.delete(comment);
    }

    @Override
    public List<Comment> getAllComments() {
        return commentRepository.findAll();
    }

}
