package com.example.pfe.repository;

import com.example.pfe.entity.Post;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostRepository  extends JpaRepository<Post,Long> {
    // Add like
    @Modifying
    @Query(value = "INSERT INTO post_likes (post_id, user_id) VALUES (:postId, :userId)",
            nativeQuery = true)
    void addLike(@Param("postId") Long postId, @Param("userId") Long userId);

    // Remove like
    @Modifying
    @Query(value = "DELETE FROM post_likes WHERE post_id = :postId AND user_id = :userId",
            nativeQuery = true)
    void removeLike(@Param("postId") Long postId, @Param("userId") Long userId);

    @Query("SELECT CASE WHEN COUNT(l) > 0 THEN true ELSE false END " +
            "FROM Post p JOIN p.likedByUsers l WHERE p.id = :postId AND l.id = :userId")
    boolean isLikedByUser(@Param("postId") Long postId, @Param("userId") Long userId);

    // Get like count
    @Query(value = "SELECT COUNT(*) FROM post_likes WHERE post_id = :postId",
            nativeQuery = true)
    int getLikeCount(@Param("postId") Long postId);

    // Get all users who liked post
    @Query(value = "SELECT u.* FROM users u JOIN post_likes pl ON u.id = pl.user_id WHERE pl.post_id = :postId",
            nativeQuery = true)
    List<User> getLikes(@Param("postId") Long postId);

    List<Post> findByEvenementId(Long eventId);
}
