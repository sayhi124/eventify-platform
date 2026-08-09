package com.example.pfe.service;

import com.example.pfe.entity.User;
import com.example.pfe.repository.SponsorRepo;
import com.example.pfe.repository.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;


public interface Userservice {
    User registerUser(String email, String password, String name);
    Optional<User> getUserByEmail(String email);
    User updateUser(Integer id, User newData);
    List<User> getAllUsers();
    void deleteUserById(Integer userId);



}
