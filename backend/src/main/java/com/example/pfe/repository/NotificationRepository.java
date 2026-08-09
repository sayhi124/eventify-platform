package com.example.pfe.repository;

import com.example.pfe.entity.Notification;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByUser(User user);
    void deleteAllByUser(User user);

}
