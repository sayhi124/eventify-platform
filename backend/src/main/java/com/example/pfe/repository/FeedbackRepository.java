package com.example.pfe.repository;

import com.example.pfe.entity.Feedback;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findByEventId(Integer eventId);
    List<Feedback> findByEventIsNull();
    List<Feedback> findByUserIdAndEventIsNull(Integer userId);

    // FeedbackRepo.java
    @Modifying
    @Query("DELETE FROM Feedback f WHERE f.user = :user")
    void deleteAllByUser(@Param("user") User user);


}