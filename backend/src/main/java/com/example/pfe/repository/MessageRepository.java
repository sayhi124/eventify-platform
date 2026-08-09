package com.example.pfe.repository;

import com.example.pfe.entity.Group;
import com.example.pfe.entity.Message;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByGroupOrderBySentDateAsc(Group group);

    void deleteBySender(User sender);

}