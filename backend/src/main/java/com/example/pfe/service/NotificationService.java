package com.example.pfe.service;

import com.example.pfe.entity.Notification;
import com.example.pfe.entity.User;

import java.util.List;

public interface NotificationService {
    Notification sendNotificationToUser(User user, String contenu, String type);
    List<Notification> getNotificationsForUser(User user);
    void sendReminderNotifications();
}
