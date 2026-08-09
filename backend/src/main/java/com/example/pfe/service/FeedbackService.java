package com.example.pfe.service;

import com.example.pfe.entity.Feedback;

import java.util.List;

public interface FeedbackService {
    Feedback addFeedback(int rating, String message, Integer userId);
    List<Feedback> getAllFeedback();
    Feedback addFeedbackForEvent(int rating, String message, Integer userId, Integer eventId);
    List<Feedback> getFeedbackForEvent(Integer eventId);
    List<Feedback> getAppFeedbackByUserId(Integer userId);

}
