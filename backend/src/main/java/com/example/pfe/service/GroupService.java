package com.example.pfe.service;

import com.example.pfe.entity.Group;

import java.util.List;

public interface GroupService {
    List<Group> getGroupsByUserId(Integer userId);
}
