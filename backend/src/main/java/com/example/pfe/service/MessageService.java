package com.example.pfe.service;

import com.example.pfe.entity.Message;

import java.util.List;

public interface MessageService {
    List<Message> getMessagesByGroup(Long groupId);
    Message sendMessage(Long groupId, Long senderId, String content);
    List<Message> getAllMessages();
    void deleteMessage(Long messageId);

}
