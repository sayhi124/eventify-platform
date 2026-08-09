package com.example.pfe.controller;

import com.example.pfe.entity.Feedback;
import com.example.pfe.service.FeedbackService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    @Autowired
    private FeedbackService feedbackService;

    @PostMapping("/add/user/{userId}")
    public Feedback addFeedback(@PathVariable Integer userId, @RequestBody Feedback feedback) {
        return feedbackService.addFeedback(feedback.getRating(), feedback.getMessage(), userId);
    }

    @GetMapping("/all")
    public List<Feedback> getAllFeedback() {
        return feedbackService.getAllFeedback();
    }

    @PostMapping("/event")
    public Feedback addEventFeedback(@RequestParam int rating,
                                     @RequestParam String message,
                                     @RequestParam Integer userId,
                                     @RequestParam Integer eventId) {
        return feedbackService.addFeedbackForEvent(rating, message, userId, eventId);
    }

    @GetMapping("/event/{eventId}")
    public List<Feedback> getEventFeedback(@PathVariable Integer eventId) {
        return feedbackService.getFeedbackForEvent(eventId);
    }

    @GetMapping("/user/{userId}/app")
    public List<Feedback> getAppFeedbackForUser(@PathVariable Integer userId) {
        return feedbackService.getAppFeedbackByUserId(userId);
    }
}
