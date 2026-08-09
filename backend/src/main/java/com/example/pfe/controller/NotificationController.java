package com.example.pfe.controller;

import com.example.pfe.entity.Notification;
import com.example.pfe.entity.User;
import com.example.pfe.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    @Autowired
    private  NotificationService notificationService;

    @PostMapping("/send")
    public Notification sendNotification(@RequestBody Notification notification) {
        return notificationService.sendNotificationToUser(
                notification.getUser(),
                notification.getContenu(),
                notification.getType());
    }

    @GetMapping("/user/{userId}")
    public List<Notification> getNotifications(@PathVariable int userId) {
        User user = new User();
        user.setId(userId);
        return notificationService.getNotificationsForUser(user);
    }

    @PostMapping("/send-reminders")
    public void sendReminders() {
        notificationService.sendReminderNotifications();
    }
}
