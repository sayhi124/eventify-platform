package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Feedback;
import com.example.pfe.entity.User;
import com.example.pfe.repository.EventRepo;
import com.example.pfe.repository.FeedbackRepository;
import com.example.pfe.repository.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FeedbackServiceImpl implements FeedbackService {

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private UserRepo userRepository;
    @Autowired
    private EventRepo eventRepo;
    @Autowired
    private NotificationService notificationService;
    @Override
    public Feedback addFeedback(int rating, String message, Integer userId) {
        User user = userRepository.findById(Long.valueOf(userId))
                .orElseThrow(() -> new RuntimeException("User not found with ID: " + userId));

        Feedback feedback = new Feedback();
        feedback.setRating(rating);
        feedback.setMessage(message);
        feedback.setUser(user);

        Feedback savedFeedback = feedbackRepository.save(feedback);

        String notifMessage = "Thank you for your feedback! Your opinion helps us improve our services and create better experiences.";
        notificationService.sendNotificationToUser(user, notifMessage, "FEEDBACK");
        return savedFeedback;

    }

    @Override
    public List<Feedback> getAllFeedback() {
        return feedbackRepository.findByEventIsNull();
    }
    @Override
    public Feedback addFeedbackForEvent(int rating, String message, Integer userId, Integer eventId) {
        Feedback feedback = new Feedback();
        feedback.setRating(rating);
        feedback.setMessage(message);

        User user = userRepository.findById(Long.valueOf(userId))
                .orElseThrow(() -> new RuntimeException("User not found"));
        feedback.setUser(user);

        Event event = eventRepo.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        feedback.setEvent(event);

        return feedbackRepository.save(feedback);
    }

    @Override
    public List<Feedback> getFeedbackForEvent(Integer eventId) {
        return feedbackRepository.findByEventId(eventId);
    }
    @Override
    public List<Feedback> getAppFeedbackByUserId(Integer userId) {
        return feedbackRepository.findByUserIdAndEventIsNull(userId);
    }
}