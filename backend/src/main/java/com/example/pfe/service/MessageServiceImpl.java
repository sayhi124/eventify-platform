package com.example.pfe.service;

import com.example.pfe.entity.Group;
import com.example.pfe.entity.Message;
import com.example.pfe.entity.User;
import com.example.pfe.repository.GroupRepository;
import com.example.pfe.repository.MessageRepository;
import com.example.pfe.repository.UserRepo;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class MessageServiceImpl implements MessageService {

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private GroupRepository groupRepository;

    @Autowired
    private UserRepo userRepository;

    @Override
    @Transactional
    public List<Message> getMessagesByGroup(Long groupId) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new EntityNotFoundException("Group not found with id: " + groupId));
        return messageRepository.findByGroupOrderBySentDateAsc(group);
    }

    @Override
    @Transactional
    public Message sendMessage(Long groupId, Long senderId, String content) {
        if (content == null || content.trim().isEmpty()) {
            throw new IllegalArgumentException("Message content cannot be empty");
        }

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new EntityNotFoundException("Group not found with id: " + groupId));

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + senderId));

        if (!group.getMembers().contains(sender)) {
            throw new SecurityException("User is not a member of this group");
        }

        Message message = new Message();
        message.setContent(content);
        message.setSentDate(new Date());
        message.setSender(sender);
        message.setGroup(group);

        return messageRepository.save(message);
    }

    @Override
    public List<Message> getAllMessages() {
        return messageRepository.findAll();
    }

    @Override
    public void deleteMessage(Long messageId) {
        if (!messageRepository.existsById(messageId)) {
            throw new RuntimeException("Message not found with ID: " + messageId);
        }
        messageRepository.deleteById(messageId);
    }


}