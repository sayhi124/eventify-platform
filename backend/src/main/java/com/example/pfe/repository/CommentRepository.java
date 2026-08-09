package com.example.pfe.repository;

import com.example.pfe.entity.Comment;
import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment,Long> {
    List<Comment> findByPost(Post post);

    // CommentRepo.java
    @Modifying
    @Query("DELETE FROM Comment c WHERE c.user = :user")
    void deleteAllByUser(@Param("user") User user);
}
